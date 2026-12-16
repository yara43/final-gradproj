import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {analyzePageSecurity as scan} from '../extension/engine/riskScoring.js';
import {evaluateFormSecurity as evaluate} from '../extension/engine/formAnalysis.js';
import {extractDomMetadataFromDocument as extract} from '../extension/engine/formMetadata.js';
const ctx=vm.createContext({URL});
vm.runInContext(readFileSync(new URL('../extension/content/formMetadata.js',import.meta.url),'utf8'),ctx);
const page='https://checkout.ine.com/account';
function metadata(collector,name,disabled=false){
 const input={tagName:'INPUT',type:'password',name,
  matches:s=>s===':disabled'?disabled:true,
  get value(){throw Error('Password value must not be read')}};
 const form={elements:[input],method:'get',querySelectorAll:()=>[],getAttribute:()=>null};
 const doc={title:'Account',URL:page,baseURI:page};
 return collector(doc,page,s=>s==='form'?[form]:s==='input[type="password"]'?[input]:[],false);
}
for(const collector of [extract,ctx.PhishGuardFormMetadata.extractDomMetadataFromDocument]){
 for(const [name,disabled,want] of [['',false,false],['password',true,false],['password',false,true]]){
  const m=metadata(collector,name,disabled);
  assert.equal(evaluate(page,m).some(s=>s.id==='SIGNAL_PASSWORD_FORM_GET'),want);
 }
}
const meta=metadata(extract,'');
const login='https://account.hackthebox.com/login';
const credentials={...metadata(extract,'password'),suspiciousForms:[
  {...metadata(extract,'password').suspiciousForms[0],action:login}
]};
function route(start,middle,end=login){
 const hops=[start,middle,end].map(url=>({url,timestamp:1}));
 return {initialUrl:start,finalUrl:end,hopCount:hops.length,hops};
}
const local=route(login+'/start',login+'/continue');
const baseline=scan(login,credentials,null);
const same=scan(login,credentials,local);
assert.equal(same.score,baseline.score);
assert.equal(same.score,40);
assert.ok(same.signals.some(s=>s.id==='SIGNAL_PASSWORD_FORM_GET'));
const related=scan(login,credentials,route('https://www.hackthebox.com',login+'/continue'));
assert.equal(related.score,46);
const outside=route(login+'/start','https://auth.example');
assert.equal(scan(login,credentials,outside).score,62);
assert.equal(scan(login,credentials,outside,{loginProviders:{'https://account.hackthebox.com':['https://auth.example']}}).score,40);
assert.equal(scan(login,credentials,route(login+'/start','http://account.hackthebox.com')).score,62);
assert.equal(scan(login,credentials,{...local,hopCount:4}).score,70);
assert.equal(scan(login,credentials,route(login+'/start','https://bit.ly')).score,62);
assert.ok(scan(login,{...credentials,suspiciousForms:[{...credentials.suspiciousForms[0],action:'https://other.example'}]},local).score>=60);
console.log('Synthetic HTTPS login flow: same origin',same.score,'related site',related.score,'external',scan(login,credentials,outside).score);
const noRequest=scan(page,meta);
const withRequest=scan(page,{...meta,observedDestinations:['https://analytics.example/collect']});
assert.equal(withRequest.score,noRequest.score);
const eset='https://identity.eset.com/login/pwd?ReturnUrl='+encodeURIComponent('/connect/authorize/callback?request_uri=urn:auth:2fa:'+ 'a'.repeat(130));
const esetMeta={...meta,suspiciousForms:[{...meta.suspiciousForms[0],action:'https://identity.eset.com'}]};
const esetResult=scan(eset,esetMeta);
assert.ok(esetResult.score<70);
assert.ok(!esetResult.signals.some(s=>s.type==='SECURITY_KEYWORDS_DENSITY' && s.weight>0));
// Even a named GET control remains a configuration warning, not proof of phishing.
const namedGet=scan(eset,{...esetMeta,suspiciousForms:esetMeta.suspiciousForms.map(f=>({...f,hasSubmittablePasswordField:true,hasSubmittableSensitiveField:true}))});
assert.ok(namedGet.signals.some(s=>s.id==='SIGNAL_PASSWORD_FORM_GET'));
assert.ok(namedGet.score<70);
const paymentGet=scan(page,{hasPasswordInput:false,hasCreditCardInput:true,hasSsnInput:false,has2FAInput:false,
  suspiciousForms:[{action:page,method:'GET',hasSensitiveField:true,hasSubmittableSensitiveField:true,hasPasswordField:false,hasHttpDestination:true}]});
assert.ok(paymentGet.signals.some(s=>s.id==='SIGNAL_PASSWORD_FORM_GET'));
for(const [action,type] of [['http://identity.eset.com/login','INSECURE_HTTP_FORM_SUBMISSION'],['https://unapproved.example/collect','CROSS_ORIGIN_CREDENTIAL_HARVESTER']]){
 const result=scan(eset,{...esetMeta,suspiciousForms:[{...esetMeta.suspiciousForms[0],action,method:'POST',hasSubmittablePasswordField:true}]});
 assert.ok(result.signals.some(s=>s.type===type));
}
// Exercise the actual worker: evidence must exist before a banner offers details,
// even when risk is below the automatic block threshold.
const memory={settings:{warningThreshold:40,blockThreshold:100}};
const storage={async get(key){return {[key]:memory[key]}},async set(value){Object.assign(memory,value)}};
let receive,banner=false;const listener=()=>({addListener(){}});
globalThis.chrome={storage:{local:storage,session:storage},runtime:{onInstalled:listener(),onMessage:{addListener(f){receive=f}},getURL:x=>x},action:{setBadgeText(){},setBadgeBackgroundColor(){}},webNavigation:{onBeforeNavigate:listener(),onCommitted:listener()},tabs:{onActivated:listener(),onRemoved:listener(),async sendMessage(id,msg){if(msg.type==='PHISHGUARD_SHOW_BANNER'){assert.equal(memory['warning_'+id].url,msg.analysis.url);banner=true}},update(){throw Error('Unexpected automatic block')}},webRequest:{onBeforeRequest:listener()},downloads:{onCreated:listener()}};
let observe;
chrome.webRequest.onBeforeRequest.addListener=fn=>{observe=fn};
await import('../extension/background/serviceWorker.js');
await new Promise(resolve=>receive({type:'PHISHGUARD_DOM_METADATA',formMetadata:{...meta,suspiciousForms:[{...meta.suspiciousForms[0],action:'http://checkout.ine.com',method:'POST'}]}},{frameId:0,url:page,tab:{id:91,url:page}},resolve));
assert.ok(banner);
const sender={frameId:0,documentId:'flow',url:page,tab:{id:92,url:page}};
const update=()=>new Promise(resolve=>receive({type:'PHISHGUARD_DOM_METADATA',formMetadata:meta},sender,resolve));
await update();
const at=Date.now();
receive({type:'LOGIN_ATTEMPT',origin:new URL(page).origin,at},sender);
const request={tabId:92,frameId:0,documentId:'flow',method:'POST',type:'xmlhttprequest',
  url:'https://analytics.example/path?hidden=1',initiator:new URL(page).origin,timeStamp:at+100};
await observe(request);
await update();
const recent=()=>memory.tab_92.signals.some(s=>s.title.includes('shortly after'));
assert.ok(recent());
assert.equal(memory.tab_92.score,noRequest.score);
assert.ok(!JSON.stringify(memory.tab_92).includes('hidden=1'));
await update();
assert.ok(recent());
console.log('PASS runtime collectors, unnamed/disabled/named GET, unrelated requests, OAuth URLs, HTTP and external destinations, warning evidence persistence');
console.log('Synthetic reproductions (not live website measurements):',JSON.stringify({INE:withRequest.score,ESET:esetResult.score,ESET_named_GET:namedGet.score}));
