import assert from 'node:assert/strict';
import {inferBrandIdentity as identify,KNOWN_BRANDS} from '../extension/engine/brandIdentity.js';
import {analyzePageSecurity} from '../extension/engine/riskScoring.js';
import {finalizeSecurityTimeline} from '../extension/engine/timeline.js';
import {createPageBrandingEvent} from '../extension/events/pageEvents.js';
import {correlateSecurityEvents} from '../extension/events/eventCorrelator.js';
import {readFileSync} from 'node:fs';
import {stripTypeScriptTypes} from 'node:module';
const tests=[]; const check=(name,f)=>{f();tests.push(name); console.log('PASS',name)};
const form=(label,title)=>({pageTitle:title,formsCount:1,hasPasswordInput:true,suspiciousForms:[{hasPasswordField:true,action:'/login',method:'POST',inputCount:2,hiddenInputsCount:0,identityLabels:[label]}]});
check('News and unrelated subscriber login',()=>assert.equal(identify('news.example','How to use Facebook',['Facebook'],form('Subscriber login')),null));
check('A payment option alone is not an identity',()=>assert.equal(identify('merchant.example','Payment methods',['PayPal']),null));
check('Login phrasing matches complete brand identities instead of prefixes', () => {
  const host = 'apple-fans.example';
  const unrelatedTitle = 'Apple Fans Club - Account Login';
  const unrelated = form('Sign in to Apple Fans Club', unrelatedTitle);
  assert.equal(identify(host, unrelatedTitle, [], unrelated)?.hasIdentityClaim, false);
  assert.ok(!analyzePageSecurity(`https://${host}/`, unrelated).signals.some(signal => signal.type === 'BRAND_DOMAIN_MISMATCH'));
  for (const label of ['Sign in to Apple', 'Sign in to Apple Account', 'Apple Account Login']) {
    assert.equal(identify('training.example', 'Welcome', [], form(label))?.hasIdentityClaim, true);
  }
  assert.equal(identify('training.example', 'Sign in to GitHub · GitHub')?.hasIdentityClaim, true);
  assert.equal(identify('training.example', 'Welcome', [], form('تسجيل الدخول إلى حساب فوري'))?.hasIdentityClaim, true);
});
check('Canonical owner and mention independent of order',()=>{for(const registry of [KNOWN_BRANDS,[...KNOWN_BRANDS].reverse()]){const r=identify('facebook.com','PayPal',[],null,null,registry);assert.equal(r.knownBrandId,'meta');assert.deepEqual(r.mentionedBrandIds,['paypal']);}});
check('Explicit competing claim inside credential form',()=>{const r=identify('facebook.com','PayPal',[],form('Sign in to PayPal'));assert.equal(r.domainOwnerId,'meta');assert.equal(r.knownBrandId,'paypal')});
check('Unknown school identity is not invented',()=>assert.equal(identify('campus.example','Student Services',[],form('Student login')),null));
check('X official, Twitter official, unrelated X not flagged',()=>{for(const h of ['x.com','twitter.com'])assert.equal(identify(h,'X').domainOwnerId,'twitter');assert.equal(identify('box.example','X'),null);assert.equal(identify('box.example','Home',[],form('Sign in to X')).knownBrandId,'twitter')});
check('Third-party hosting still evaluated',()=>assert.equal(identify('demo.github.io','Facebook').knownBrandId,'meta'));
check('Official GitHub hosts are not impersonation targets', () => {
  for (const host of ['github.com', 'github.io', 'docs.github.com']) {
    const result = analyzePageSecurity(`https://${host}/`);
    assert.equal(result.targetBrand, undefined);
  }
  const lookalike = analyzePageSecurity('https://githuh.example/');
  assert.equal(lookalike.targetBrand?.name, 'GitHub');
  assert.ok(lookalike.signals.some(signal => signal.category === 'TYPOSQUATTING' && signal.evidence.brand === 'GitHub'));
});
const isImpersonation = signal => ['BRAND_DOMAIN_MISMATCH', 'BRAND_IMPERSONATION_FREE_HOSTING'].includes(signal.type);
check('Combosquatting requires an explicit brand token or a recognized compound', () => {
  for (const [host, expected] of [
    ['pineapple.example', false], ['steampunk.example', false],
    ['apple-account.example', true], ['appleaccount.example', true],
    ['secureapple.example', true], ['vintedmarket.netlify.app', true]
  ]) {
    const { signals } = analyzePageSecurity(`https://${host}/`);
    assert.equal(signals.some(signal => signal.type === 'BRAND_COMBOSQUATTING'), expected, host);
  }
});
check('A spoofed token and an embedded brand in the same label count once', () => {
  const result = analyzePageSecurity('https://paypa1-paypal.example/');
  assert.deepEqual(result.signals.map(signal => signal.type), ['HOMOGLYPH_SUBSTITUTION']);
  assert.equal(result.score, 60);
});
check('Brand mentions in a portfolio or payment button do not assert login identity', () => {
  const portfolio = analyzePageSecurity('https://paypal-portfolio.pages.dev/', { pageTitle: 'Portfolio', formsCount: 0 });
  assert.ok(portfolio.signals.some(signal => signal.type === 'BRAND_COMBOSQUATTING'));
  assert.ok(!portfolio.signals.some(isImpersonation));
  assert.ok(!analyzePageSecurity('https://shop.example/', form('Pay with Fawry', 'Checkout')).signals.some(isImpersonation));
});
check('New Egyptian brands match Arabic and English and recognize their registered sites', () => {
  for (const [name, arabic, site] of [
    ['Fawry', 'فوري', 'fawry.com'],
    ['Banque Misr', 'بنك مصر', 'banquemisr.com'],
    ['Bosta', 'بوسطة', 'bosta.co']
  ]) {
    for (const label of [`Sign in to ${name}`, `تسجيل الدخول إلى حساب ${arabic}`]) {
      const meta = form(label, 'Welcome');
      const result = analyzePageSecurity('https://training.pages.dev/', meta);
      const signal = result.signals.find(isImpersonation);
      assert.equal(signal?.evidence.brand, name);
      assert.equal(signal.evidence.identityEvidence, 'Brand claim inside credential form');
      assert.equal(signal.evidence.freeHostingProvider, 'Cloudflare Pages');
      assert.ok(!analyzePageSecurity(`https://${site}/`, meta).signals.some(isImpersonation));
    }
  }
});
check('Brand and correlation use one hosting registry without treating platform roots as tenants', () => {
  const title = 'Sign in to PayPal';
  const meta = form(title, title);
  for (const [hostname, expected] of [['shop.s3.amazonaws.com', true], ['shop.s3.amazonaws.com.example', false], ['s3.amazonaws.com', false]]) {
    const url = `https://${hostname}/`;
    const event = createPageBrandingEvent({ tabId: 1, url, title, formMetadata: meta });
    const result = correlateSecurityEvents({ tabId: 1, url, domain: hostname, events: [event] });
    assert.equal(event.isFreeHostingProvider, expected);
    assert.equal(result.evidence.some(entry => entry.type === 'BRAND_IMPERSONATION_FREE_HOSTING'), expected);
  }
});
check('Approved brand sign-in requires the exact page and a known HTTPS POST destination', () => {
  const url = 'https://portal.example/login';
  const provider = 'https://accounts.google.com';
  const loginProviders = { 'https://portal.example': [provider, 'https://other.example'] };
  for (const [page, target, method, expected] of [
    [url, provider, 'POST', false],
    [url, 'https://accounts.google.com.example', 'POST', true],
    [url, 'https://other.example', 'POST', true],
    [url, provider, 'GET', true],
    ['https://other-portal.example/', provider, 'POST', true]
  ]) {
    const title = 'Sign in to Google';
    const meta = form(title, title);
    Object.assign(meta.suspiciousForms[0], { action: target, method });
    assert.equal(analyzePageSecurity(page, meta, null, { loginProviders }).signals.some(isImpersonation), expected);
    assert.equal(Boolean(createPageBrandingEvent({ tabId: 1, url: page, title, formMetadata: meta, loginProviders })), expected);
  }
});
const listener=()=>({addListener(){}});let receive, commit, activate;
let settings;
const browserTabs = new Map();
const sessionValues = {};
const session = {
  async get(key) { return { [key]: sessionValues[key] }; },
  async set(values) { Object.assign(sessionValues, values); },
  async remove(key) { delete sessionValues[key]; }
};
const storage={async get(key){return key === "settings" ? { settings } : {}},async set(){}};globalThis.chrome={storage:{local:storage,session},runtime:{onInstalled:listener(),onMessage:{addListener(f){receive=f}},getURL:x=>x},action:{setBadgeText(){},setBadgeBackgroundColor(){}},webNavigation:{onBeforeNavigate:listener(),onCommitted:{addListener(f){commit=f}}},tabs:{async get(id){return browserTabs.get(id)},onActivated:{addListener(f){activate=f}},onRemoved:listener(),sendMessage(){},update(){}},webRequest:{onBeforeRequest:listener()},downloads:{onCreated:listener()}};
globalThis.fetch=async()=>({ok:false});await import('../extension/background/serviceWorker.js');
async function scan(tab,host,title,label){return await new Promise(resolve=>receive({type:'PHISHGUARD_DOM_METADATA',formMetadata:form(label,title)}, {frameId:0,url:'https://'+host+'/',tab:{id:tab,url:'https://'+host+'/'}},resolve))};
const article=await scan(1,'news.example','How to use Facebook','Subscriber login');const claimed=await scan(2,'training.example','Training','Sign in to Facebook');
async function reportForm(tabId, url, formMetadata, documentId = String(tabId)) {
  return new Promise(resolve => receive(
    { type: 'PHISHGUARD_DOM_METADATA', formMetadata },
    { frameId: 0, documentId, url, tab: { id: tabId, url } },
    resolve
  ));
}
const cleanResults = await Promise.all([
  reportForm(40, 'https://training.example/', { pageTitle: 'Welcome', formsCount: 0 }),
  reportForm(41, 'https://github.com/', { pageTitle: 'GitHub', formsCount: 0 })
]);
const minorRiskUrl = 'http://training.example/';
const minorRisk = await reportForm(42, minorRiskUrl, { pageTitle: 'Welcome', formsCount: 0 });
check('Clean pages score zero and actual low-weight signals retain their score', () => {
  for (const { result } of cleanResults) {
    assert.equal(result.verdict, 'SAFE');
    assert.equal(result.score, 0);
    assert.equal(result.signals.length, 0);
    assert.match(result.timeline.at(-1).title, /0\/100 \(SAFE\)/);
  }
  assert.ok(minorRisk.result.score > 0);
  assert.equal(minorRisk.result.score, analyzePageSecurity(minorRiskUrl).score);
});
const checkoutUrl = 'https://sandbox.pages.dev/';
const checkoutMetadata = {
  pageTitle: 'Checkout', formsCount: 1, hasCreditCardInput: true,
  suspiciousForms: [{
    action: checkoutUrl, method: 'POST', inputCount: 1, hiddenInputsCount: 0,
    hasCreditCardField: true, hasHttpDestination: true
  }]
};
const checkoutWithEvents = (await reportForm(31, checkoutUrl, checkoutMetadata)).result;
const checkoutAfterRemoval = (await reportForm(31, checkoutUrl, { ...checkoutMetadata,
  hasCreditCardInput: false, formsCount: 0, suspiciousForms: []
})).result;
settings = { enableDomAnalysis: false };
const checkoutDomDisabled = (await reportForm(32, checkoutUrl, checkoutMetadata)).result;
settings = undefined;
check('Merged worker sends active form evidence to correlation once and drops removed forms', () => {
  assert.equal(checkoutWithEvents.score, 65);
  assert.match(checkoutWithEvents.timeline.at(-1).description, /financial or login information/);
  assert.ok(checkoutAfterRemoval.score < 40);
  assert.ok(checkoutDomDisabled.score < 40);
});
const newPage = 'https://docs.example/';
browserTabs.set(33, { id: 33, url: newPage, active: true });
commit({ tabId: 33, url: newPage, frameId: 0, documentId: 'new', transitionType: 'link' });
const staleFormReport = await reportForm(33, checkoutUrl, checkoutMetadata, 'old');
check('Merged worker rejects form evidence from a replaced document', () => {
  assert.equal(staleFormReport.success, false);
});
check('Worker returns article without brand warning',()=>assert.ok(!article.result.signals.some(s=>s.type==='BRAND_DOMAIN_MISMATCH')));
check('Worker returns explicit credential brand warning',()=>assert.ok(claimed.result.signals.some(s=>s.type==='BRAND_DOMAIN_MISMATCH')));
const hostedLogin=async label=>(await scan(12,'xyz.github.io','Portfolio',label)).result;
async function scanAfterNavigation(tabId, destination, active, tracked = false, qualifiers = [], source = "training.example") {
  const windowId = 1;
  const startUrl = 'https://' + source + '/';
  browserTabs.set(tabId, { id: tabId, url: startUrl, active: true });
  if (tracked) await activate({ tabId, windowId });
  await scan(tabId, source, 'Training', 'Student login');
  if (tracked && !active) await activate({ tabId: 99, windowId });
  const url = 'https://' + destination + '/';
  browserTabs.set(tabId, { id: tabId, url, active: tracked || active });
  commit({ tabId, frameId: 0, url, transitionType: 'link', transitionQualifiers: qualifiers, documentId: String(tabId) });
  const sender = { frameId: 0, documentId: String(tabId), url, tab: { id: tabId, url } };
  const message = { type: 'PHISHGUARD_DOM_METADATA', formMetadata: { formsCount: 0 } };
  const { result } = await new Promise(resolve => receive(message, sender, resolve));
  return result;
}
const backgroundPhish = await scanAfterNavigation(20, 'paypa1.com', false);
const foregroundPhish = await scanAfterNavigation(21, 'paypa1.com', true);
const backgroundSso = await scanAfterNavigation(22, 'accounts.google.com', false);
const backgroundSubdomain = await scanAfterNavigation(23, 'login.training.example', false);
check('Tabnabbing uses background navigation and URL evidence without a form', () => {
  assert.match(backgroundPhish.tabnabbingReason, /training[.]example to paypa1[.]com/);
  assert.equal(backgroundPhish.score, foregroundPhish.score);
  assert.equal(foregroundPhish.tabnabbingReason, undefined);
  assert.equal(backgroundSso.tabnabbingReason, undefined);
  assert.equal(backgroundSubdomain.tabnabbingReason, undefined);
});
settings = { blocklist: ['127.0.0.1'] };
const localBackground = await scanAfterNavigation(24, '127.0.0.1', false, true);
const localForeground = await scanAfterNavigation(25, '127.0.0.1', true, true);
settings = undefined;
check('Tracked tab switches distinguish background blocklist hits from foreground hits', () => {
  assert.equal(localBackground.features.reputation.isBlocklisted, true);
  assert.match(localBackground.tabnabbingReason, /127[.]0[.]0[.]1/);
  assert.equal(localForeground.tabnabbingReason, undefined);
});
const localRedirect = await scanAfterNavigation(26, '127.0.0.1', false, true, ['client_redirect'], 'localhost');
const activeRedirect = await scanAfterNavigation(27, '127.0.0.1', true, true, ['client_redirect'], 'localhost');
check('Local scripted redirect reports a background change without labeling it phishing', () => {
  assert.match(localRedirect.tabnabbingReason, /localhost to 127[.]0[.]0[.]1/);
  assert.equal(localRedirect.tabnabbingConfirmedRisk, false);
  assert.equal(activeRedirect.tabnabbingReason, undefined);
});
await import('../extension/background/serviceWorker.js?restart');
const resumedUrl = 'https://127.0.0.1/';
const resumed = await new Promise(resolve => receive(
  { type: 'PHISHGUARD_DOM_METADATA', formMetadata: { formsCount: 0 } },
  { frameId: 0, documentId: '26', url: resumedUrl, tab: { id: 26, url: resumedUrl } },
  resolve
));
check('Matching document keeps the background change after the worker restarts', () => {
  assert.equal(resumed.result.tabnabbingReason, localRedirect.tabnabbingReason);
});
const linkedTabId = 28;
const originUrl = 'http://localhost:8765/';
const intermediateUrl = 'http://bridge.example/';
const destinationUrl = 'http://127.0.0.1:8765/';
await new Promise(resolve => receive({ type: 'PHISHGUARD_TAB_HIDDEN' }, {
  frameId: 0, url: originUrl, tab: { id: linkedTabId, windowId: 1 }
}, resolve));
for (const url of [intermediateUrl, destinationUrl]) {
  browserTabs.set(linkedTabId, { id: linkedTabId, url, active: false });
  commit({ tabId: linkedTabId, frameId: 0, url, transitionType: 'link', transitionQualifiers: [] });
}
const linked = await new Promise(resolve => receive(
  { type: 'PHISHGUARD_DOM_METADATA', formMetadata: { formsCount: 0 } },
  { frameId: 0, url: destinationUrl, tab: { id: linkedTabId, url: destinationUrl } },
  resolve
));
check('A hidden tab keeps its original site across navigations without redirect qualifiers', () => {
  assert.match(linked.result.tabnabbingReason, /localhost to 127[.]0[.]0[.]1/);
  assert.equal(linked.result.tabnabbingConfirmedRisk, false);
});
const returnTabId = 29;
browserTabs.set(returnTabId, { id: returnTabId, url: originUrl, active: true });
await activate({ tabId: returnTabId, windowId: 1 });
await new Promise(resolve => receive({ type: 'PHISHGUARD_TAB_HIDDEN' }, {
  frameId: 0, url: originUrl, tab: { id: returnTabId, windowId: 1 }
}, resolve));
await activate({ tabId: 99, windowId: 1 });
browserTabs.set(returnTabId, { id: returnTabId, url: destinationUrl, active: true });
await activate({ tabId: returnTabId, windowId: 1 });
const returnResult = await new Promise(resolve => receive({ type: 'GET_CURRENT_ANALYSIS', tabId: returnTabId }, {}, resolve));
check('Returning to a tab compares the current URL against the hidden snapshot without a commit event', () => {
  assert.equal(returnResult.result.url, destinationUrl);
  assert.match(returnResult.result.tabnabbingReason, /localhost to 127[.]0[.]0[.]1/);
  assert.equal(returnResult.result.tabnabbingConfirmedRisk, false);
  const timeline = returnResult.result.timeline;
  const changes = timeline.filter(event => event.type === 'TABNABBING');
  assert.equal(changes.length, 1);
  assert.match(changes[0].description, /localhost to 127[.]0[.]0[.]1/);
  assert.equal(changes[0].severity, 'LOW');
  assert.equal(changes[0].timestamp, sessionValues['tabnabbing_29'].advisory.observedAt);
  assert.match(timeline.at(-1).title, new RegExp(`${returnResult.result.score}/100`));
});
check('Timeline represents suspicious and normal tab transitions at the right severity', () => {
  assert.equal(backgroundPhish.timeline.find(event => event.type === 'TABNABBING')?.severity, 'HIGH');
  assert.ok(!foregroundPhish.timeline.some(event => event.type === 'TABNABBING'));
  assert.ok(!activeRedirect.timeline.some(event => event.type === 'TABNABBING'));
  assert.ok(!backgroundSubdomain.timeline.some(event => event.type === 'TABNABBING'));
});
check('Timeline uses final assessment score, severity, and correlation reason', () => {
  const initial = analyzePageSecurity('https://training.example/');
  const updated = { ...initial, score: 80, severity: 'HIGH', verdict: 'DANGEROUS' };
  const timeline = finalizeSecurityTimeline(updated, 'Combined evidence');
  assert.equal(timeline.at(-1).title, 'Assessment Completed: 80/100 (DANGEROUS)');
  assert.equal(timeline.at(-1).description, 'Combined evidence');
  assert.equal(timeline.at(-1).severity, 'HIGH');
});
check('Timeline keeps the observed tab change and places assessment last chronologically', () => {
  const initial = analyzePageSecurity('https://training.example/');
  const observedAt = initial.timeline[0].timestamp - 1000;
  const timeline = finalizeSecurityTimeline(initial, undefined, {
    timestamp: observedAt, description: 'Background navigation', phishingEvidence: false
  });
  assert.equal(timeline[0].type, 'TABNABBING');
  assert.equal(timeline[0].timestamp, observedAt);
  assert.equal(timeline.at(-1).type, 'RISK_CALC');
  assert.ok(timeline.every((event, index) => !index || event.timestamp >= timeline[index - 1].timestamp));
});
check('University portal identity changes and returns at the same URL', () => {
  const url = 'https://sis.anu.edu.eg/static/index.html';
  const page = (pageTitle, primaryHeading) => analyzePageSecurity(url,
    {pageTitle, suspiciousForms: []}, undefined, undefined,
    {primaryHeading, detectedPhrases: [], visibleHeadingsSample: [pageTitle, 'Powered by Mansoura University']});
  const original = page('Alex National University', 'Alex National University');
  const changed = page('Mansoura University', 'جامعة المنصورة');
  const restored = page('Alex National University', 'Alex National University');
  assert.ok(!original.signals.some(isImpersonation));
  assert.equal(changed.signals.find(isImpersonation)?.evidence.brand, 'Mansoura University');
  assert.equal(restored.score, original.score);
  assert.ok(!restored.signals.some(isImpersonation));
  console.log('Synthetic ANU page scores:', original.score, changed.score, restored.score);
});
check('A competing login title on a registered host works across brands', () => {
  for (const [host, title] of [['facebook.com','PayPal Login'], ['sis.anu.edu.eg','تسجيل الدخول إلى جامعة المنصورة']]) {
    const result = analyzePageSecurity('https://' + host + '/', form('Username', title));
    assert.ok(result.signals.some(isImpersonation), host);
  }
});
check('Mentions, repeated title samples and articles alone do not establish login ownership', () => {
  for (const [host, primaryHeading] of [['sis.anu.edu.eg','Powered by Mansoura University'], ['news.example','Mansoura University']]) {
    const result = analyzePageSecurity('https://' + host + '/', {pageTitle:'Mansoura University', suspiciousForms:[]},
      undefined, undefined, {primaryHeading, detectedPhrases: [], visibleHeadingsSample:['Mansoura University']});
    assert.ok(!result.signals.some(isImpersonation));
  }
});
const normal=await hostedLogin('Members login'), branded=await hostedLogin('Sign in to GitHub'), restored=await hostedLogin('Members login');
check('Hosted form changes on the same tab without a reload',()=>{assert.ok(normal.score<40);assert.ok(branded.score>=60);assert.ok(branded.signals.some(s=>s.type==='BRAND_IMPERSONATION_FREE_HOSTING'));assert.equal(restored.score,normal.score);console.log('Same tab scores:',normal.score,branded.score,restored.score)});
check('Hosted login event alone is not high risk',()=>assert.ok(correlateSecurityEvents({tabId:12,url:'https://xyz.github.io',domain:'xyz.github.io',events:[{type:'CREDENTIAL_FORM_DETECTED',hasPasswordField:true,formType:'LOGIN'}]}).score<40));
let code=readFileSync(new URL('../src/core/tests/testSuite.ts',import.meta.url),'utf8').replace(/^import .* from '..\/types';/m,'').replace("'../engine/riskScoring'",JSON.stringify(new URL('../extension/engine/riskScoring.js',import.meta.url).href));let {runSecurityTestSuite}=await import('data:text/javascript;base64,'+Buffer.from(stripTypeScriptTypes(code)).toString('base64'));const baseline=await runSecurityTestSuite();const payment=baseline.results.find(r=>r.id==='scenario_17_payment_free_hosting').analysis;
check('Unknown checkout retains financial signal without a false brand',()=>{assert.ok(payment.signals.some(s=>s.type==='FINANCIAL_DATA_COLLECTION'));assert.ok(!payment.signals.some(s=>s.type.startsWith('BRAND_')))});
// Replay the same document against the worker Chrome actually loads.
await import('../extension/background/worker.bundle.js');
const portalUrl = 'https://sis.anu.edu.eg/static/index.html';
async function scanProvider(pageTitle, providerCredits) {
  const metadata = form('Username', pageTitle);
  Object.assign(metadata.suspiciousForms[0], {method:'GET', hasSubmittableSensitiveField:true, action:portalUrl});
  return (await new Promise(resolve => receive({
    type:'PHISHGUARD_DOM_METADATA', formMetadata:metadata,
    socialMeta:{providerCredits, detectedPhrases:[], visibleHeadingsSample:[pageTitle]}
  }, {frameId:0, documentId:'credits', url:portalUrl, tab:{id:908,url:portalUrl}}, resolve))).result;
}
const credit = ['Powerd by Ibn Alhaitham e-SIS software, intlaqcit - Mansoura University'];
const plain = await scanProvider('Alex National University', []);
const attributed = await scanProvider('Alex National University', credit);
const conflicting = await scanProvider('Mansoura University Login', credit);
check('Provider mismatch on sensitive GET uses the existing weight once', () => {
  console.log('Portal GET scores:', plain.score, attributed.score, conflicting.score);
  assert.equal(plain.providerContext, undefined);
  const matches = attributed.signals.filter(s => s.type === 'BRAND_PROVIDER_MISMATCH');
  assert.equal(matches.length, 1);
  assert.equal(matches[0].weight, 40);
  assert.equal(attributed.score, plain.score + 40);
  assert.ok(!conflicting.signals.some(s => s.type === 'BRAND_PROVIDER_MISMATCH'));
  assert.ok(!attributed.signals.some(isImpersonation));
  assert.equal(conflicting.providerContext, undefined);
  assert.ok(conflicting.signals.some(isImpersonation));
});
async function followLogin(id, target, expected, transitionType = 'link') {
  const page = 'https://college.example/login';
  const login = form('Student login', 'Student login');
  Object.assign(login.suspiciousForms[0], {action:'https://external.example/auth', hasSubmittableSensitiveField:true});
  const first = await reportForm(id, page, login, 'before');
  assert.ok(first.result.score >= 60);
  commit({tabId:id, documentId:'after', frameId:0, url:target, transitionType});
  const {result} = await reportForm(id,target,{pageTitle:'Home',formsCount:0,suspiciousForms:[]},'after');
  assert.equal(result.score, 0);
  assert.equal(result.previousLogin?.score, expected ? first.result.score : undefined);
  commit({tabId:id, documentId:'next', frameId:0, url:'https://college.example/next'});
  const next = await reportForm(id,'https://college.example/next',{formsCount:0},'next');
  assert.equal(next.result.previousLogin, undefined);
}
await followLogin(910,'https://college.example/student',true);
await followLogin(911,'https://other.example/student',false);
await followLogin(912,'https://college.example/login',false,'reload');
const otherTab = await reportForm(913,'https://college.example/student',{formsCount:0},'other');
check('Previous high login risk stays on the adjacent same-origin document in its own tab', () =>
  assert.equal(otherTab.result.previousLogin, undefined));
const ordinaryLogin = form('Username','Member login');
ordinaryLogin.suspiciousForms[0].action = 'https://store.example/session';
const ordinaryBefore = await reportForm(914,'https://store.example/login',ordinaryLogin,'store-login');
commit({tabId:914,documentId:'store-home',frameId:0,url:'https://store.example/home'});
const ordinaryAfter = await reportForm(914,'https://store.example/home',{formsCount:0},'store-home');
check('Ordinary same-origin login leaves no previous risk notice', () => {
  assert.ok(ordinaryBefore.result.score < 60);
  assert.equal(ordinaryAfter.result.previousLogin, undefined);
  assert.equal(ordinaryAfter.result.score, 0);
});
const portalScores = [];
for (const pageTitle of ['Alex National University', 'Mansoura University', 'Alex National University']) {
  const {result} = await new Promise(resolve => receive({
    type: 'PHISHGUARD_DOM_METADATA',
    formMetadata: {pageTitle, formsCount: 0, suspiciousForms: []},
    socialMeta: {primaryHeading: pageTitle, detectedPhrases: [], visibleHeadingsSample: [pageTitle]}
  }, {frameId: 0, documentId: 'portal', url: portalUrl, tab: {id: 907, url: portalUrl}}, resolve));
  assert.equal(result.signals.some(isImpersonation), pageTitle === 'Mansoura University');
  portalScores.push(result.score);
}
check('Bundled worker updates identity without navigation', () => {
  console.log('Bundled portal scores:', portalScores);
  assert.equal(portalScores[0], portalScores[2]);
  assert.ok(portalScores[1] > portalScores[0]);
});
console.log(`${tests.length} regression groups; original suite: ${baseline.passed}/${baseline.total}`);for(const r of baseline.results.filter(r=>!r.passed)) console.log(r.id,r.failureReason);assert.equal(baseline.failed,0);
