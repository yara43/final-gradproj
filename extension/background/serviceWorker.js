import {inspectFrame} from './loginFrameInspector.js';
import { analyzePageSecurity } from '../engine/riskScoring.js';
import { finalizeSecurityTimeline } from '../engine/timeline.js';
import { DEFAULT_SETTINGS } from '../config/rules.js';
import { globalEventStore } from '../events/eventStore.js';
import { createNetworkSecurityEvent } from '../events/networkEvents.js';
import { createPageBrandingEvent } from '../events/pageEvents.js';
import { createFormSecurityEvent } from '../events/formEvents.js';
import { parseHttpUrl } from '../engine/formDestinations.js';
import { createTabnabbingTracker } from './tabnabbingTracker.js';
import { createNavigationSecurityEvent } from '../events/navigationEvents.js';
import { createDownloadSecurityEvent } from '../events/downloadEvents.js';
import { correlateSecurityEvents } from '../events/eventCorrelator.js';

import { KNOWN_BRANDS } from '../engine/brandIdentity.js';

// Only pass registry names to the scoring engine.
function providerContext(host, credits) {
  if (!Array.isArray(credits) || !credits.length) return;
  const owns = brand => brand.canonicalDomains.some(d => host === d || host.endsWith('.' + d));
  const owner = KNOWN_BRANDS.find(owns);
  if (!owner) return;
  const normalize = s => s.normalize('NFKC').toLowerCase().replace(/[أإآ]/g, 'ا').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  for (const credit of credits.slice(0, 3)) {
    if (typeof credit !== 'string' || credit.length > 180 ||
        !/^(?:powere?d by|developed by|تطوير بواسطة|مدعوم من)\s/i.test(credit)) continue;
    const text = normalize(credit);
    const provider = KNOWN_BRANDS.find(b => !owns(b) && [b.name, ...b.aliases].some(alias =>
      alias.length >= 4 && text.endsWith(' ' + normalize(alias))));
    if (provider) return {
      provider: provider.name, severity: 'INFO',
      title: 'Brand mismatch check — different software provider',
      description: host + ' matches ' + owner.name + '. The page credits ' + provider.name +
        ' as a provider. This alone does not establish impersonation or change the score.'
    };
  }
}

// In-memory cache with MV3 chrome.storage.session integration
const focusKey = id => "loginFocus_" + id;
const tabScanResults = new Map();
const tabRedirectHistory = new Map();
const tabDownloadContexts = new Map();
const tabDomMetadata = new Map();
// Associate observations with a document and its current set of sensitive forms.
// No field names, values or request bodies are used for this check.
const hasSensitiveForm = meta => meta?.suspiciousForms?.some(form =>
  form.hasSensitiveField ?? (form.hasPasswordField || form.hasCreditCardField || form.has2FAField));
const observationScopes = new WeakMap();
const isCurrentObservation = (event, context) =>
  event.type === 'CROSS_ORIGIN_REQUEST_OBSERVED' &&
  event.documentId === context.documentId && observationScopes.get(event) === context.scope;

const tabDocuments = new Map();
const tabnabbing = createTabnabbingTracker(chrome.storage.session);
const activationScans = new Map();
const activeTabsByWindow = new Map();
const tabWindows = new Map();
const dismissedWarnings = new Set(); // Temporarily bypassed domains in current session

/**
 * Initialize Default Storage Configuration on Install
 */
chrome.runtime.onInstalled.addListener(async () => {
  const existing = await chrome.storage.local.get(['settings', 'history']);
  if (!existing.settings) {
    await chrome.storage.local.set({
      settings: DEFAULT_SETTINGS,
      history: []
    });
  }
});

/**
 * Helper to retrieve current settings
 */
async function getSettings() {
  const data = await chrome.storage.local.get('settings');
  return { ...DEFAULT_SETTINGS, ...(data.settings || {}) };
}

/**
 * Session storage helpers to survive MV3 Service Worker dormancy
 */
async function getSessionData(key) {
  try {
    if (chrome.storage && chrome.storage.session) {
      const data = await chrome.storage.session.get(key);
      return data[key];
    }
  } catch {
    // storage.session unavailable, fall back to memory
  }
  return null;
}

async function setSessionData(key, value) {
  try {
    if (chrome.storage && chrome.storage.session) {
      await chrome.storage.session.set({ [key]: value });
    }
  } catch {
    // ignore
  }
}

/**
 * Update Extension Badge based on 5-Tier Security Verdict
 * SAFE (0-19), LOW_RISK (20-39), SUSPICIOUS (40-59), HIGH_RISK (60-79), DANGEROUS (80-100)
 */
async function updateBadge(tabId, verdict, score) {
  if (!tabId || tabId < 0) return;

  let badgeText = '';
  let badgeColor = '#10B981'; // Green

  if (verdict === 'DANGEROUS') {
    badgeText = '!';
    badgeColor = '#DC2626'; // Deep Red
  } else if (verdict === 'HIGH_RISK') {
    badgeText = `${score}`;
    badgeColor = '#EF4444'; // Red
  } else if (verdict === 'SUSPICIOUS') {
    badgeText = `${score}`;
    badgeColor = '#F59E0B'; // Amber
  } else if (verdict === 'LOW_RISK') {
    badgeText = '';
    badgeColor = '#3B82F6'; // Blue
  } else {
    // SAFE: Quiet by default
    badgeText = '';
    badgeColor = '#10B981'; // Green
  }

  try {
    await Promise.all([
      chrome.action.setBadgeText({ tabId, text: badgeText }),
      chrome.action.setBadgeBackgroundColor({ tabId, color: badgeColor })
    ]);
  } catch (error) {
    // A tab may disappear while Chrome is applying the badge.
    if (!/No tab with id/i.test(error?.message ?? '')) {
      console.warn('Badge update failed', error);
    }
  }
}

/**
 * Main Analysis Coordinator for a given Tab URL
 */
// A private address is not a trust anchor. Permit only an explicit, short-lived
// return from our own warning to one document. Never change the page score.
const portalReturns = new Map();
function privateLoginUrl(raw) {
  const u = parseHttpUrl(raw);
  if (!u || u.protocol !== 'https:' || u.username || u.password || u.search || u.hash) return null;
  if (!/^\d+\.\d+\.\d+\.\d+$/.test(u.hostname)) return null;
  const ip = u.hostname.split('.').map(Number);
  if (ip.length !== 4 || ip.some(x => !Number.isInteger(x)) ||
      !(ip[0] === 10 || (ip[0] === 192 && ip[1] === 168) ||
        (ip[0] === 172 && ip[1] >= 16 && ip[1] <= 31))) return null;
  return u.origin + u.pathname;
}

function portalCandidate(analysis) {
  const url = privateLoginUrl(analysis.url);
  const f = analysis.features?.form;
  if (!url || !f?.hasPasswordInput || f.hasCreditCardInput || f.hasSsnInput ||
      f.has2FAInput || f.hasHiddenCredentialFields || analysis.tabnabbingReason ||
      analysis.features?.reputation?.isBlocklisted || analysis.score !== 95 ||
      analysis.signals.length !== 3 ||
      !['SIGNAL_IP_HOST','SIGNAL_PASSWORD_INPUT_PRESENT','SIGNAL_COMPOUND_IP_LOGIN']
        .every(id => analysis.signals.some(sig => sig.id === id))) return null;
  const forms = f.suspiciousForms?.filter(x => x.hasSensitiveField || x.hasPasswordField);
  if (forms?.length !== 1) return null;
  const form = forms[0];
  return form.hasPasswordField && form.hasHttpDestination && form.method === 'POST' &&
    form.action === new URL(url).origin && !form.isCrossOrigin && !form.isInsecureHttp ? url : null;
}

// Trust is scoped to the exact main document, never inferred from page branding.
const portalTLS = new Map();
function observePortalTLS(d) {
  if (d.tabId < 0 || d.frameId !== 0 || d.type !== 'main_frame') return;
  portalTLS.delete(d.tabId);
  const tls = d.securityInfo;
  const pin = tls?.certificates?.[0]?.fingerprint?.sha256?.replaceAll(':','').toLowerCase();
  if (!d.documentId || !privateLoginUrl(d.url) || d.statusCode !== 200 ||
      d.fromCache || tls?.state !== 'secure' || !/^[a-f0-9]{64}$/.test(pin)) return;
  portalTLS.set(d.tabId, {doc:d.documentId, url:privateLoginUrl(d.url), pin});
}
// Chrome logs an error even if registration is caught. Only an explicitly
// configured lab build may request this flag-gated API. Without TLS evidence
// managedPortal returns false and the normal warning remains in effect.
if (typeof __PG_EXPERIMENTAL_TLS__ !== 'undefined' && __PG_EXPERIMENTAL_TLS__ === true) {
  try {
    chrome.webRequest?.onHeadersReceived?.addListener(observePortalTLS,
      {urls:['https://*/*'],types:['main_frame']}, ['securityInfo']);
  } catch { /* No verified TLS evidence. */ }
}

async function managedPortal(tabId, portal, navigation, cached) {
  const proof = portalTLS.get(tabId);
  if (!proof || proof.url !== portal || proof.doc !== navigation?.documentId ||
      proof.doc !== cached?.documentId || privateLoginUrl(cached.url) !== portal ||
      privateLoginUrl(navigation.url) !== portal) return false;
  try {
    const {ApprovedPortal, PortalCertificateSHA256} =
      await chrome.storage.managed.get(['ApprovedPortal','PortalCertificateSHA256']);
    return ApprovedPortal === portal && proof.pin === PortalCertificateSHA256 &&
      portalTLS.get(tabId) === proof && tabDocuments.get(tabId) === navigation &&
      tabDomMetadata.get(tabId) === cached;
  } catch { return false; }
}

async function performTabScan(tabId, url, formMetadata = null, socialMeta = null) {
  if (!url || url.startsWith('chrome://') || url.startsWith('chrome-extension://') || url.startsWith('about:') || url.startsWith('edge://')) {
    return null;
  }

  const navigation = tabDocuments.get(tabId);
  const settings = await getSettings();
  const redirectData = tabRedirectHistory.get(tabId) || {
    initialUrl: url,
    finalUrl: url,
    hops: [{ url, timestamp: Date.now() }],
    hopCount: 1
  };

  const downloadContext = tabDownloadContexts.get(tabId) || null;

  const cached = tabDomMetadata.get(tabId);
  if (!formMetadata && cached?.url === url) {
    formMetadata = cached.formMetadata;
    socialMeta = cached.socialMeta;
  }

  const tabEvents = globalEventStore.getTabEvents(tabId);
  if (formMetadata && cached?.url === url) {
    const observedDestinations = tabEvents.filter(event =>
      isCurrentObservation(event, cached)
    ).map(event => event.destinationUrl);
    formMetadata = { ...formMetadata, observedDestinations };
  }

  const context = settings.protectionEnabled && settings.enableDomAnalysis && formMetadata?.hasPasswordInput
    ? providerContext(new URL(url).hostname, socialMeta?.providerCredits) : undefined;
  if (socialMeta) socialMeta = {...socialMeta, providerCredits: undefined, creditedProvider: context?.provider};
  const analysis = analyzePageSecurity(url, formMetadata, redirectData, settings, socialMeta, downloadContext);
  if (context && !analysis.signals.some(s => s.type.startsWith('BRAND_'))) analysis.providerContext = context;
  if (privateLoginUrl(url)) {
    const ip = analysis.signals.find(sig => sig.id === 'SIGNAL_IP_HOST');
    if (ip) {
      const previous = ip.description;
      ip.description = 'Private network address. Wi-Fi portals can use IP addresses, but this does not verify the network owner. Stop if Chrome reports Not secure.';
      analysis.reasons = analysis.reasons.map(reason => reason === previous ? ip.description : reason);
    }
  }
  const requestSignal = analysis.signals.find(s=>s.id==='SIGNAL_POTENTIAL_JS_CREDENTIAL_SUBMISSION');
  const attempt = cached?.attempt;
  if (requestSignal && attempt && cached.url === url && tabEvents.some(event =>
      isCurrentObservation(event, cached) &&
      event.timestamp>=attempt.at && event.timestamp<=attempt.at+3000 &&
      event.destinationUrl!==attempt.origin && requestSignal.evidence.destinations.includes(event.destinationUrl))) {
    requestSignal.title='External request shortly after a sensitive form submission attempt';
    requestSignal.description='Within 3 seconds, a request went to a different origin from the form target. It may be unrelated. Request contents were not inspected.';
  }
  const brandEvent = formMetadata && createPageBrandingEvent({
    tabId, url, title: formMetadata.pageTitle, formMetadata,
    headings: socialMeta?.visibleHeadingsSample, loginProviders: settings.loginProviders
  });
  if (brandEvent && cached?.url === url && !cached.brandEvent) {
    cached.brandEvent = brandEvent;
    globalEventStore.recordEvent(brandEvent);
  }
  // Keep the event in the activity history, but do not impose a second
  // count-only penalty when the current HTTPS route was already assessed.
  const countRedirects = analysis.signals.some(
    signal => signal.id === 'SIGNAL_LONG_REDIRECT_CHAIN'
  );
  const correlated = correlateSecurityEvents({
    tabId, url, domain: analysis.domain,
    events: [
      ...tabEvents.filter(event => (countRedirects || event.type !== 'REDIRECT_HOP_OBSERVED') && ![
        'CREDENTIAL_SUBMISSION_PATTERN', 'BRAND_IDENTITY_DETECTED', 'DOMAIN_MISMATCH_DETECTED', 'FREE_HOSTING_DETECTED'
      ].includes(event.type)),
      ...(brandEvent ? [brandEvent] : []),
      ...(settings.enableDomAnalysis &&
    cached?.url === url &&
    (!navigation || cached.documentId === navigation.documentId)
  ? (cached.formEvents ?? [])
  : [])
    ],
    loginProviders: settings.loginProviders,
    ...analysis.features?.reputation
  });

  const correlationRaisedScore = settings.protectionEnabled && correlated.score > analysis.score;
  if (correlationRaisedScore) {
    analysis.score = correlated.score;
    analysis.verdict = correlated.verdict;
    analysis.severity = correlated.severity;
  }

  const sessionDismissed = await getSessionData('dismissed_domains') || [];
  const isDismissed = dismissedWarnings.has(analysis.domain) || sessionDismissed.includes(analysis.domain.toLowerCase());
  if (tabDocuments.get(tabId) !== navigation) return null;
  const hasUrlPhishingEvidence = analysis.features?.reputation?.isBlocklisted ||
    analysis.signals.some(({ id }) => id === 'SIGNAL_KNOWN_MALICIOUS_REPUTATION' ||
      id === 'SIGNAL_USERINFO_SPOOF' || id.startsWith('SIGNAL_HOMOGLYPH_') ||
      id.startsWith('SIGNAL_TYPOSQUAT_D1_'));
  let timelineTabChange;
  if (settings.protectionEnabled && !isDismissed) {
    const change = await tabnabbing.read(tabId).catch(() => null);
    if (tabDocuments.get(tabId) !== navigation) return null;
    if (change?.url === url && (hasUrlPhishingEvidence || change.observedAway || change.clientRedirect)) {
      const message = `While you were away, this tab switched from ${change.from} to ${change.to}.`;
      analysis.tabnabbingReason = hasUrlPhishingEvidence
        ? `${message} The new address shows signs of phishing.`
        : `${message} Verify the new address before entering sensitive information.`;
      analysis.tabnabbingConfirmedRisk = Boolean(hasUrlPhishingEvidence);
      timelineTabChange = {
        timestamp: change.observedAt ?? Date.now(),
        description: analysis.tabnabbingReason,
        phishingEvidence: analysis.tabnabbingConfirmedRisk
      };
    }
  }

  const portal = portalCandidate(analysis);
  const managed = Boolean(portal && !correlationRaisedScore && !brandEvent &&
    settings.enableDomAnalysis && !formMetadata?.observedDestinations?.length &&
    await managedPortal(tabId, portal, navigation, cached));
  if (managed) {
    analysis.managedPortal = true;
    analysis.reasons.unshift('Administrator-approved portal and matching TLS certificate. The form is still monitored.');
  }
  const pass = portalReturns.get(tabId);
  const authorizedReturn = portal && pass && pass.until > Date.now() &&
    pass.url === portal && pass.doc && pass.doc === navigation?.documentId &&
    cached?.documentId === pass.doc && !correlationRaisedScore;
  if (pass && (pass.until <= Date.now() || (pass.doc && formMetadata && !authorizedReturn))) {
    portalReturns.delete(tabId);
  }
  if (portal && !correlationRaisedScore) analysis.privateLoginCandidate = true;

  analysis.timeline = finalizeSecurityTimeline(analysis,
    correlationRaisedScore ? correlated.reasons[0] ?? 'Related security evidence increased the assessment.' : undefined,
    timelineTabChange);
  const priorLogin = await navigation?.previousLogin;
  if (tabDocuments.get(tabId) !== navigation) return null;
  if (settings.protectionEnabled && settings.enableDomAnalysis) {
    if (formMetadata?.hasPasswordInput && analysis.score >= 60 && navigation?.documentId &&
        cached?.documentId === navigation.documentId && cached.url === url) {
      analysis.loginDocument = navigation.documentId;
    } else if (!formMetadata?.hasPasswordInput && priorLogin?.until > Date.now() &&
               navigation.url === url) {
      analysis.previousLogin = priorLogin;
    }
  }
  tabScanResults.set(tabId, analysis);
  try {await chrome.tabs.sendMessage(tabId,{type:'LOGIN_PAGE_RISK',page:url,highRisk:analysis.score>=60});} catch { /* no content script */ }
  await setSessionData(`tab_${tabId}`, analysis);

  // Update extension badge
  updateBadge(tabId, analysis.verdict, analysis.score);

  // Save to local scan history (privacy-safe: domain, score, timestamp, top signals only)
  await recordScanHistory(analysis);

  // Check if warning interstitial is required
  if (tabDocuments.get(tabId) !== navigation) return null;
  if ((analysis.tabnabbingReason || analysis.score >= settings.warningThreshold) &&
      !isDismissed && settings.protectionEnabled) {
    await setSessionData(`warning_${tabId}`, { ...analysis, url });
    if (tabDocuments.get(tabId) !== navigation) return null;
    const warningUrl = chrome.runtime.getURL(
      `warning/warning.html?url=${encodeURIComponent(url)}&score=${analysis.score}&verdict=${analysis.verdict}&domain=${encodeURIComponent(analysis.domain)}`
    );

    // Notify active content script to display non-destructive in-page banner
    try {
      chrome.tabs.sendMessage(tabId, {
        type: 'PHISHGUARD_SHOW_BANNER',
        analysis
      }).catch(() => {});
    } catch {
      // Content script may not be initialized yet
    }

    // Tabnabbing alone triggers an advisory. The score still controls blocking.
    if (analysis.score >= settings.blockThreshold && !authorizedReturn && !managed) {
      if (tabDocuments.get(tabId) === navigation) {
        try { await chrome.tabs.update(tabId, { url: warningUrl }); } catch { /* Tab closed */ }
      }
    }
  }

  return analysis;
}
async function recordScanHistory(analysis) {
  try {
    const data = await chrome.storage.local.get(['history', 'settings']);
    const history = data.history || [];
    const limit = data.settings?.scanHistoryLimit || 100;

    const topSignal = analysis.signals.length > 0 ? analysis.signals[0].title : 'No risks detected';

    const newItem = {
      id: `${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      timestamp: analysis.timestamp,
      url: analysis.url,
      domain: analysis.domain,
      score: analysis.score,
      severity: analysis.severity,
      verdict: analysis.verdict,
      topSignal,
      reasons: analysis.reasons.slice(0, 2)
    };

    // Filter duplicates of same domain within recent window
    const updated = [newItem, ...history.filter(h => h.domain !== analysis.domain)].slice(0, limit);
    await chrome.storage.local.set({ history: updated });
  } catch (err) {
    console.error('[PhishGuard] Failed to update scan history:', err);
  }
}

/**
 * Real-Time Network Request Observation via Chrome WebRequest API
 * Privacy-first: Records ONLY method, URL target domain, and initiator origin.
 * NEVER captures request headers, bodies, cookies, or credentials.
 */
if (chrome.webRequest && chrome.webRequest.onBeforeRequest) {
  chrome.webRequest.onBeforeRequest.addListener(
    async (details) => {
      if (details.tabId < 0 || details.frameId !== 0 || !details.documentId) return;
      if (!['POST', 'PUT', 'PATCH'].includes(details.method)) return;

      const context = tabDomMetadata.get(details.tabId);
      if (!context || context.documentId !== details.documentId ||
          !hasSensitiveForm(context.formMetadata)) return;

      const page = parseHttpUrl(context.url);
      const destination = parseHttpUrl(details.url);
      if (!page || !destination || details.initiator !== page.origin) return;

      const settings = await getSettings();
      if (!settings.protectionEnabled || !settings.enableDomAnalysis ||
          tabDomMetadata.get(details.tabId)?.scope !== context.scope) return;
      const event = createNetworkSecurityEvent({
        tabId: details.tabId,
        frameId: details.frameId,
        documentId: details.documentId,
        pageUrl: page.origin,
        requestUrl: destination.origin,
        method: details.method,
        type: details.type,
        timeStamp: details.timeStamp
      }, true, settings.loginProviders);

      if (event.type !== 'CROSS_ORIGIN_REQUEST_OBSERVED' && !event.sensitiveSubmissionPattern) return;
      const alreadyObserved = globalEventStore.getTabEvents(details.tabId).some(previous =>
        isCurrentObservation(previous, context) && previous.type === event.type &&
        previous.destinationUrl === event.destinationUrl && previous.method === event.method &&
        (!context.attempt || previous.timestamp >= context.attempt.at || event.timestamp > context.attempt.at+3000)
      );
      if (alreadyObserved) return;
      observationScopes.set(event, context.scope);
      globalEventStore.recordEvent(event);
      performTabScan(details.tabId, context.url).catch(() => {});

    },
    { urls: ['http://*/*', 'https://*/*'], types: ['xmlhttprequest'] }
  );
}

/**
 * Navigation & Redirect Tracking via Chrome WebNavigation API
 */
chrome.webNavigation.onBeforeNavigate.addListener((details) => {
  if (details.frameId !== 0) return; // Top-level frame only

  const tabId = details.tabId;
  portalTLS.delete(tabId);
  tabDomMetadata.delete(tabId);
  const existingHistory = tabRedirectHistory.get(tabId);

  if (!existingHistory) {
    tabRedirectHistory.set(tabId, {
      initialUrl: details.url,
      finalUrl: details.url,
      hops: [{ url: details.url, timestamp: Date.now() }],
      hopCount: 1,
      lastUpdated: Date.now()
    });
  }
});

chrome.webNavigation.onCommitted.addListener((details) => {
  if (details.frameId !== 0) return;
  void chrome.storage.session.remove(focusKey(details.tabId)).catch(()=>{});
  const tabId = details.tabId;
  const navigation = { url: details.url, documentId: details.documentId };
  // One adjacent document only. Never carry a score into the current assessment.
  const previous = tabScanResults.get(tabId);
  const previousDoc = tabDocuments.get(tabId);
  if (details.documentId && details.transitionType !== 'reload' &&
      !details.transitionQualifiers?.includes('forward_back')) {
    navigation.previousLogin = Promise.resolve(previous ?? getSessionData('tab_' + tabId)).then(last => {
      if (!last?.loginDocument || last.loginDocument === details.documentId ||
          (previousDoc && previousDoc.documentId !== last.loginDocument)) return;
      const from = parseHttpUrl(last.url), to = parseHttpUrl(details.url);
      if (!from || !to || from.origin !== to.origin || from.pathname === to.pathname && from.search === to.search) return;
      return {score: last.score, until: last.timestamp + 300000};
    });
  }
  const pending = portalReturns.get(tabId);
  if (pending) {
    if (!pending.doc && details.documentId && pending.until > Date.now() &&
        privateLoginUrl(details.url) === pending.url) pending.doc = details.documentId;
    else portalReturns.delete(tabId);
  }
  tabDocuments.set(tabId, navigation);
  const trackedActive = activeTabsByWindow.get(tabWindows.get(tabId));
  const activity = trackedActive == null
    ? chrome.tabs.get(tabId).then(tab => tab?.active !== false).catch(() => true)
    : Promise.resolve(trackedActive === tabId);
  const qualifiers = details.transitionQualifiers ?? [];
  const observation = activity.then(active => {
    if (tabDocuments.get(tabId) !== navigation) return;
    return tabnabbing.observe(tabId, {
      url: details.url,
      active,
      clientRedirect: qualifiers.includes('client_redirect'),
      userNavigation: details.transitionType === 'typed' || qualifiers.includes('from_address_bar') ||
        qualifiers.includes('forward_back')
    });
  }).catch(() => {});
  navigation.observation = observation;
  const isRedirect = details.transitionQualifiers && (
    details.transitionQualifiers.includes('server_redirect') ||
    details.transitionQualifiers.includes('client_redirect')
  );

  let history = tabRedirectHistory.get(tabId);
  if (isRedirect && history) {
    if (history.finalUrl !== details.url) {
      history.hops.push({ url: details.url, timestamp: Date.now() });
    }
    history.hopCount = history.hops.length;
    history.finalUrl = details.url;
    history.lastUpdated = Date.now();
  } else {
    // Fresh user navigation
    history = {
      initialUrl: details.url,
      finalUrl: details.url,
      hops: [{ url: details.url, timestamp: Date.now() }],
      hopCount: 1,
      lastUpdated: Date.now()
    };
    tabRedirectHistory.set(tabId, history);
    globalEventStore.clearTab(tabId);
  }

  const navEvent = createNavigationSecurityEvent({ tabId, url: details.url }, history.hops.map(h => h.url));
  if (navEvent) {
    globalEventStore.recordEvent(navEvent);
  }

  void observation.then(() => {
    if (tabDocuments.get(tabId) === navigation) return performTabScan(tabId, details.url);
  }).catch(() => {});
});

/**
 * Download Security Context Monitoring (Chrome Downloads API)
 */
if (chrome.downloads && chrome.downloads.onCreated) {
  chrome.downloads.onCreated.addListener(async (downloadItem) => {
    try {
      const [activeTab] = await chrome.tabs.query({ active: true, currentWindow: true });
      if (activeTab && activeTab.id) {
        const currentAnalysis = tabScanResults.get(activeTab.id);
        const originRiskScore = currentAnalysis ? currentAnalysis.score : 0;
        const originVerdict = currentAnalysis ? currentAnalysis.verdict : 'SAFE';

        const filename = downloadItem.filename || downloadItem.url.split('/').pop() || 'download';
        const fileExtension = filename.includes('.') ? filename.split('.').pop() : '';

        const downloadContext = {
          downloadId: downloadItem.id,
          url: downloadItem.url,
          filename,
          fileExtension,
          originUrl: activeTab.url || downloadItem.referrer || '',
          originRiskScore,
          originVerdict,
          isDangerousOrigin: originRiskScore >= 60,
          isExecutable: ['exe', 'msi', 'scr', 'bat', 'iso', 'apk', 'vbs', 'ps1'].includes(fileExtension.toLowerCase()),
          timestamp: Date.now()
        };

        tabDownloadContexts.set(activeTab.id, downloadContext);

        const dlEvent = createDownloadSecurityEvent({ tabId: activeTab.id, ...downloadContext });
        if (dlEvent) {
          globalEventStore.recordEvent(dlEvent);
        }

        // If download initiated from high risk origin, re-evaluate tab score and badge
        if (downloadContext.isDangerousOrigin && currentAnalysis) {
          performTabScan(activeTab.id, activeTab.url, currentAnalysis.features?.form, currentAnalysis.features?.social);
        }
      }
    } catch {
      // Ignore if tab query fails
    }
  });
}

/**
 * Tab Activation & Removal Listeners
 */
chrome.tabs.onActivated.addListener(({ tabId, windowId }) => {
  const previousTabId = activeTabsByWindow.get(windowId);
  if (previousTabId != null && previousTabId !== tabId) {
    void tabnabbing.leave(previousTabId).catch(() => {});
  }
  activeTabsByWindow.set(windowId, tabId);
  tabWindows.set(tabId, windowId);

  const scan = (async () => {
    const tab = await chrome.tabs.get(tabId);
    if (!tab?.url || activeTabsByWindow.get(windowId) !== tabId) return;
    await tabnabbing.returnTo(tabId, tab.url);
    return performTabScan(tabId, tab.url);
  })().catch(() => {});
  activationScans.set(tabId, scan);
  void scan.then(() => {
    if (activationScans.get(tabId) === scan) activationScans.delete(tabId);
  });
  return scan;
});

chrome.tabs.onRemoved.addListener((tabId) => {
  portalTLS.delete(tabId);
  portalReturns.delete(tabId);
  const windowId = tabWindows.get(tabId);
  if (activeTabsByWindow.get(windowId) === tabId) activeTabsByWindow.delete(windowId);
  tabWindows.delete(tabId);
  activationScans.delete(tabId);
  void tabnabbing.remove(tabId).catch(() => {});
  void chrome.storage.session.remove(`tab_${tabId}`).catch(() => {});
  void chrome.storage.session.remove(focusKey(tabId)).catch(()=>{});
  tabScanResults.delete(tabId);
  tabRedirectHistory.delete(tabId);
  tabDownloadContexts.delete(tabId);
  tabDomMetadata.delete(tabId);
  tabDocuments.delete(tabId);
  globalEventStore.clearTab(tabId);
});

/**
 * Message Dispatcher for Content Scripts and Extension Popups
 */
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'RETURN_TO_PRIVATE_LOGIN') {
    const id = sender.tab?.id;
    const fromWarning = sender.frameId === 0 && sender.url?.split('?')[0] ===
      chrome.runtime.getURL('warning/warning.html');
    if (!fromWarning || !Number.isInteger(id)) { sendResponse(false); return false; }
    getSessionData('warning_' + id).then(record => {
      const url = record?.privateLoginCandidate && portalCandidate(record);
      if (!url || record.url !== message.url || Date.now() - record.timestamp > 120000) {
        sendResponse(false); return;
      }
      portalReturns.set(id, { url, until: Date.now() + 120000 });
      sendResponse(true);
    }).catch(() => sendResponse(false));
    return true;
  }
  if (message.type === 'PHISHGUARD_TAB_HIDDEN') {
    const tabId = sender.tab?.id;
    const page = parseHttpUrl(sender.url);
    if (tabId == null || sender.frameId !== 0 || !page) return false;
    if (sender.tab.windowId != null) tabWindows.set(tabId, sender.tab.windowId);
    void tabnabbing.leave(tabId, page.origin).then(() => sendResponse({ saved: true }), () => sendResponse({ saved: false }));
    return true;
  }
  if (message.type === 'LOGIN_ATTEMPT') {
    const current=tabDomMetadata.get(sender.tab?.id);
    const origin=parseHttpUrl(message.origin)?.origin;
    const age=Date.now()-message.at;
    if(sender.frameId===0 && sender.documentId && current?.documentId===sender.documentId &&
       current.url===sender.url && hasSensitiveForm(current.formMetadata) && origin && origin===message.origin &&
       Number.isFinite(message.at) && age>=0 && age<=3000){
      current.attempt={origin,at:message.at};
      // The request may have arrived before the content-script message.
      performTabScan(sender.tab.id,current.url).catch(()=>{});
    }
    return false;
  }
  if (message.type === 'LOGIN_CONTEXT' && sender.tab?.id != null) {
    getSettings().then(async settings=>{
      const info=inspectFrame(sender,settings);
      const analysis=tabScanResults.get(sender.tab.id) ?? await getSessionData('tab_'+sender.tab.id);
      if(message.focused && info.enabled && sender.documentId)await setSessionData(focusKey(sender.tab.id),{
        frame:info.frame,top:info.top,status:info.status,page:sender.tab.url,frameId:sender.frameId,documentId:sender.documentId
      });
      sendResponse({...info,page:sender.tab.url,highRisk:analysis?.url===sender.tab.url && analysis.score>=60});
    }).catch(()=>sendResponse(null));return true;
  }
  if(message.type==='LAST_LOGIN_FOCUS' && !sender.tab && sender.url===chrome.runtime.getURL('popup/popup.html')){
    (async()=>{
      const last=await getSessionData(focusKey(message.tabId));
      if(!last || !(await getSettings()).protectionEnabled)return null;
      const frame=await chrome.webNavigation.getFrame({tabId:message.tabId,frameId:last.frameId});
      return frame?.documentId===last.documentId ? last : null;
    })().then(sendResponse).catch(()=>sendResponse(null));return true;
  }
  // 1. Content Script Reports DOM Form & Social Engineering Metadata
  if (message.type === 'PHISHGUARD_DOM_METADATA') {
    const tabId = sender.tab?.id;
    const url = sender.url || message.url;
    if (tabId != null && url && sender.frameId === 0 && message.formMetadata) {
      if (sender.tab.windowId != null) {
        const windowId = sender.tab.windowId;
        tabWindows.set(tabId, windowId);
        if (sender.tab.active === true && !activeTabsByWindow.has(windowId)) {
          activeTabsByWindow.set(windowId, tabId);
        }
      }
      const { formMetadata, socialMeta } = message;
      const currentDocument = tabDocuments.get(tabId);
      if (currentDocument?.documentId && sender.documentId && currentDocument.documentId !== sender.documentId) {
        sendResponse({ success: false });
        return false;
      }
      if (!tabDocuments.has(tabId)) {
        const observation = sender.tab.active !== false
          ? tabnabbing.observe(tabId, { url, active: true }).catch(() => {})
          : Promise.resolve();
        tabDocuments.set(tabId, { url, documentId: sender.documentId, observation });
      }
      const observation = tabDocuments.get(tabId).observation;

      const formEvents = (formMetadata.suspiciousForms ?? [])
  .filter(form =>
    form.hasPasswordField ||
    form.hasCreditCardField ||
    form.has2FAField
  )
  .map(form => createFormSecurityEvent({
    tabId,
    pageUrl: url,
    action: form.action ?? '',
    method: form.method,
    hasPasswordField: Boolean(form.hasPasswordField),
    hasCreditCardField: Boolean(form.hasCreditCardField),
    has2FAField: Boolean(form.has2FAField),
    hasEmailOrUserField: false,
    inputCount: form.inputCount,
    hiddenFieldCount: form.hiddenInputsCount,
    hasHttpDestination: form.hasHttpDestination
  }));
      const previousMetadata=tabDomMetadata.get(tabId);
      const signature = JSON.stringify((formMetadata.suspiciousForms ?? []).filter(
        form => hasSensitiveForm({suspiciousForms:[form]})
      ).map(f => [f.action, f.method, f.hasPasswordField, f.hasCreditCardField, f.has2FAField,
                  f.hasSubmittableSensitiveField, f.inputCount]));
      const unchanged = previousMetadata?.url === url && previousMetadata.documentId === sender.documentId &&
        previousMetadata.signature === signature;
      const scope = unchanged ? previousMetadata.scope : {};
      const attempt = unchanged ? previousMetadata.attempt : undefined;
      tabDomMetadata.set(tabId, { url, documentId: sender.documentId, formMetadata, socialMeta,
        formEvents, attempt, scope, signature });

      Promise.resolve(observation).then(() => performTabScan(tabId, url, formMetadata, socialMeta)).then(result => {
        sendResponse({ success: true, result });
      }).catch(() => sendResponse({ success: false }));
      return true; // async response
    }
  }

  // 2. Popup Requests Current Tab Analysis
  if (message.type === 'GET_CURRENT_ANALYSIS') {
    const tabId = message.tabId;
    (async () => {
      await activationScans.get(tabId);
      const tab = await chrome.tabs.get(tabId);
      const cached = tabScanResults.get(tabId) ?? await getSessionData(`tab_${tabId}`);
      if (cached?.url === tab?.url || tab?.url?.startsWith(chrome.runtime.getURL('warning/warning.html'))) {
        return cached;
      }
      return tab?.url ? performTabScan(tabId, tab.url) : null;
    })().then(result => sendResponse({ result }), () => sendResponse({ result: null }));

    return true; // async response
  }

  // 3. User proceeds through warning interstitial (bypasses warning for domain)
  if (message.type === 'DISMISS_WARNING_FOR_DOMAIN') {
    if (message.domain) {
      const cleanDomain = message.domain.toLowerCase();
      dismissedWarnings.add(cleanDomain);
      (async () => {
        const currentList = await getSessionData('dismissed_domains') || [];
        if (!currentList.includes(cleanDomain)) {
          await setSessionData('dismissed_domains', [...currentList, cleanDomain]);
        }
        sendResponse({ success: true });
      })();
      return true;
    }
    sendResponse({ success: false });
    return false;
  }

  // 4. Force Rescan requested from UI
  if (message.type === 'FORCE_RESCAN') {
    if (message.tabId && message.url) {
      performTabScan(message.tabId, message.url).then(res => {
        sendResponse({ success: true, result: res });
      });
      return true;
    }
  }
});
