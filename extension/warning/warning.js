import { DEFAULT_SETTINGS } from '../config/rules.js';

let targetUrl = '';
let targetDomain = '';
let privateLogin = false;

document.addEventListener('DOMContentLoaded', async () => {
  const urlParams = new URLSearchParams(window.location.search);
  targetUrl = urlParams.get('url') || 'Unknown Destination';
  
  try {
    const parsed = new URL(targetUrl.startsWith('http') ? targetUrl : 'https://' + targetUrl);
    targetDomain = parsed.hostname;
  } catch {
    targetDomain = targetUrl;
  }

  document.getElementById('targetUrl').textContent = targetUrl;

  // Do not offer a domain-wide dismissal while the original assessment is loading.
  const proceed = document.getElementById('bypassBtn');
  proceed.disabled = true;
  // Setup buttons
  document.getElementById('safetyBtn').addEventListener('click', () => {
    window.history.back();
    setTimeout(() => {
      window.location.href = 'https://www.google.com';
    }, 400);
  });

  const advancedToggle = document.getElementById('advancedToggleBtn');
  advancedToggle.addEventListener('click', () => {
    const area = document.getElementById('advancedArea');
    area.classList.toggle('hidden');
  });

  document.getElementById('bypassBtn').addEventListener('click', async () => {
    if (privateLogin) {
      if (!window.confirm('Only continue if IT confirmed this exact address. Stop if Chrome shows Not secure or a certificate warning. Open this page once?')) return;
      const ok = await chrome.runtime.sendMessage({ type: 'RETURN_TO_PRIVATE_LOGIN', url: targetUrl }).catch(() => false);
      if (ok) window.location.replace(targetUrl);
      else document.querySelector('.advanced-warning').textContent = 'Approval expired. Reopen the verified portal from the network sign-in page.';
      return;
    }
    chrome.runtime.sendMessage({
      type: 'DISMISS_WARNING_FOR_DOMAIN',
      domain: targetDomain
    }, () => {
      window.location.href = targetUrl;
    });
  });

  document.getElementById('allowlistBtn').addEventListener('click', async () => {
    const data = await chrome.storage.local.get('settings');
    const settings = data.settings || DEFAULT_SETTINGS;
    const allowlist = settings.allowlist || [];

    if (!allowlist.includes(targetDomain)) {
      allowlist.push(targetDomain);
      settings.allowlist = allowlist;
      await chrome.storage.local.set({ settings });
    }

    const button=document.getElementById('allowlistBtn');
    button.textContent='Saved as familiar. Current warning still applies.';
    button.disabled=true;
  });

  // Run full analysis to display all signals and evidence
  await loadSignals();
  proceed.disabled = false;
});

async function loadSignals() {
  const tab = await chrome.tabs.getCurrent();
  const key = `warning_${tab?.id}`;

  const storage = await chrome.storage.session.get(key);
  const analysis = storage[key];

  const riskBadge = document.getElementById('riskBadge');

  if (!analysis || analysis.url !== targetUrl) {
    document.getElementById('targetScore').textContent = 'Unavailable';
    riskBadge.textContent = 'WARNING';
    document.getElementById('signalsList').textContent =
      'Original analysis is unavailable.';
    document.querySelector('.warning-title').textContent = 'Previous assessment unavailable';
    document.querySelector('.warning-statement').textContent =
      'The original evidence could not be recovered. This page cannot confirm the previous risk assessment.';
    document.querySelector('.advanced-warning').textContent =
      'Missing evidence does not establish whether the destination is safe or unsafe. Recheck the page before entering sensitive information.';
    return;
  }

  document.getElementById('targetScore').textContent =
    `${analysis.score} / 100`;

  if (analysis.privateLoginCandidate) {
    privateLogin = true;
    document.querySelector('.warning-title').textContent = 'Verify this private network login';
    document.querySelector('.warning-statement').textContent =
      'This could be a Wi-Fi sign-in page. A private IP and a password field do not identify the network owner. Verify the exact address with IT.';
    document.querySelector('.advanced-warning').textContent =
      'Stop if Chrome shows Not secure. Opening once keeps the risk score, submission checks and other tabs protected. Approval expires after two minutes or navigation.';
    document.getElementById('bypassBtn').textContent = 'Open verified page once';
    document.getElementById('allowlistBtn').hidden = true;
  }
  riskBadge.textContent =
    analysis.verdict === 'DANGEROUS'
      ? 'CRITICAL RISK'
      : analysis.verdict.replace(/_/g, ' ');

  const listContainer = document.getElementById('signalsList');
  listContainer.textContent = '';
  if (analysis.tabnabbingReason) {
    const notice = document.createElement('p');
    notice.textContent = analysis.tabnabbingReason;
    listContainer.appendChild(notice);
  }

  if (!analysis.signals || analysis.signals.length === 0) {
    const emptyDiv = document.createElement('div');
    emptyDiv.style.color = '#94A3B8';
    emptyDiv.style.fontSize = '12px';
    emptyDiv.textContent = 'No specific threat signals recorded.';
    listContainer.appendChild(emptyDiv);
    return;
  }

  for (const sig of analysis.signals) {
    const item = document.createElement('div');
    item.className = 'signal-item';

    const header = document.createElement('div');
    header.className = 'signal-item-header';

    const title = document.createElement('span');
    title.className = 'signal-item-title';
    title.textContent = sig.title;

    const sev = document.createElement('span');
    sev.className = 'signal-item-severity ' + sig.severity;
    sev.textContent = sig.severity;

    header.appendChild(title);
    header.appendChild(sev);

    const desc = document.createElement('p');
    desc.className = 'signal-item-desc';
    desc.textContent = sig.description;

    item.appendChild(header);
    item.appendChild(desc);
    listContainer.appendChild(item);
  }
}
