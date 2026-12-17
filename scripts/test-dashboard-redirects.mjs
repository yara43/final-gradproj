import assert from 'node:assert/strict';
const listener=()=>({addListener(){}});let receive, commit, activate;
let settings;
// Chrome can expose the enum but reject registration unless a developer flag is enabled.
const headerRequests = [];
const onHeadersReceived = {addListener(_callback, _filter, options) {
  headerRequests.push(...(options || []));
}};
const browserTabs = new Map();
const sessionValues = {};
const session = {
  async get(key) { return { [key]: sessionValues[key] }; },
  async set(values) { Object.assign(sessionValues, values); },
  async remove(key) { delete sessionValues[key]; }
};
const storage={async get(key){return key === "settings" ? { settings } : {}},async set(){}};globalThis.chrome={storage:{local:storage,session},runtime:{onInstalled:listener(),onMessage:{addListener(f){receive=f}},getURL:x=>x},action:{setBadgeText(){},setBadgeBackgroundColor(){}},webNavigation:{onBeforeNavigate:listener(),onCommitted:{addListener(f){commit=f}}},tabs:{async get(id){return browserTabs.get(id)},onActivated:{addListener(f){activate=f}},onRemoved:listener(),sendMessage(){},update(){}},webRequest:{onHeadersReceived,OnHeadersReceivedOptions:{SECURITY_INFO:'securityInfo'},onBeforeRequest:listener()},downloads:{onCreated:listener()}};
globalThis.fetch=async()=>({ok:false});await import('../extension/background/serviceWorker.js');
async function reportForm(tabId, url, formMetadata, documentId = String(tabId)) {
  return new Promise(resolve => receive(
    { type: 'PHISHGUARD_DOM_METADATA', formMetadata },
    { frameId: 0, documentId, url, tab: { id: tabId, url } },
    resolve
  ));
}

// Synthetic intermediates. Only the endpoints and location counts came from the browser captures.
const hub='https://protecthub.eset.com/sites?page_skip=0&page_take=20';
const dashboard='https://de01.protect.eset.com/era/webconsole/';
const identity='https://identity.eset.com/';
let id=900;
for (const [label,urls,expected] of [
  ['ESET Hub',[hub,identity,hub],6],
  ['ESET Protect',[hub,identity,hub,dashboard],6],
  ['Internal',[hub,hub+'&step=2',hub],0],
  ['External',[hub,'https://other.example/',hub],48],
  ['HTTP',[hub,'http://identity.eset.com/',hub],48],
  ['Shortener',[hub,'https://bit.ly/',hub],48],
  ['Separate tenants',['https://a.github.io/','https://b.github.io/','https://a.github.io/'],48]
]) {
  const tabId=++id;
  urls.forEach((url,i)=>commit({tabId,url,frameId:0,documentId:String(tabId)+'-'+i,transitionType:'link',transitionQualifiers:i?['server_redirect']:[]}));
  const {result}=await reportForm(tabId,urls.at(-1),{hasPasswordInput:false,suspiciousForms:[]},String(tabId)+'-'+(urls.length-1));
  console.log(label,result.score,result.verdict,result.signals.map(s=>s.id));
  assert.equal(result.score,expected,label);
  assert.equal(result.verdict,expected===48?'SUSPICIOUS':'SAFE',label);
  assert.equal(result.signals.some(s=>s.id==='SIGNAL_LONG_REDIRECT_CHAIN'),expected===48,label);
}

assert.ok(!headerRequests.includes('securityInfo'), 'Source requested developer-only TLS metadata');
await import('../extension/background/worker.bundle.js');
assert.ok(!headerRequests.includes('securityInfo'), 'Packaged worker requested developer-only TLS metadata');
console.log('PASS standard worker startup without developer-only securityInfo');
