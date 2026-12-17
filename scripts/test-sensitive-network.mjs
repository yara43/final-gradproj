import assert from 'node:assert/strict';
const page='https://store.example', external='https://processor.example';
const memory={settings:{loginProviders:{[page]:['https://approved.example']}}};
const storage={async get(k){return {[k]:memory[k]}},async set(v){Object.assign(memory,v)}};
const listener={addListener(){}};
let receive,observe;
globalThis.chrome={storage:{local:storage,session:storage},
 runtime:{onInstalled:listener,onMessage:{addListener(fn){receive=fn}},getURL:x=>x},
 action:{setBadgeText(){},setBadgeBackgroundColor(){}},
 webNavigation:{onBeforeNavigate:listener,onCommitted:listener},
 tabs:{onActivated:listener,onRemoved:listener,async sendMessage(){},async update(){}},
 webRequest:{onBeforeRequest:{addListener(fn){observe=fn}}},downloads:{onCreated:listener}};
await import('../extension/background/serviceWorker.js');
let tabId=1000;
const info = result => result.signals.find(s=>s.id==='SIGNAL_POTENTIAL_JS_CREDENTIAL_SUBMISSION');
for(const [kind,flag] of [['card','hasCreditCardInput'],['otp','has2FAInput'],['ssn','hasSsnInput'],['password','hasPasswordInput']]){
 for(const method of ['POST','PUT','PATCH']){
  ++tabId;
  const sender={tab:{id:tabId,url:page},url:page,frameId:0,documentId:String(tabId)};
  const form={action:page,method:'POST',hasSensitiveField:true,hasSubmittableSensitiveField:true,
   hasCreditCardField:kind==='card',has2FAField:kind==='otp',hasPasswordField:kind==='password'};
  const meta={[flag]:true,suspiciousForms:[form]};
  const report=async(formMetadata=meta)=>(await new Promise(resolve=>receive({type:'PHISHGUARD_DOM_METADATA',formMetadata},sender,resolve))).result;
  const baseline=await report();
  const at=Date.now();
  const request=(overrides={})=>observe({tabId,frameId:0,documentId:sender.documentId,method,type:'xmlhttprequest',
   initiator:page,url:external+'/private?token=never-log-this',timeStamp:at+10,...overrides});
  for(const skip of [{documentId:'old'},{frameId:2},{initiator:'https://wrong.example'},{url:page+'/ok'},
    {url:'https://approved.example/path'},{method:'GET'}])await request(skip);
  assert.equal(info(await report()),undefined);
  await request({timeStamp:at-1});
  const background=await report();
  assert.equal(background.score,baseline.score);
  assert.ok(info(background) && !info(background).title.includes('shortly after'));
  receive({type:'LOGIN_ATTEMPT',origin:page,at},sender);
  await request();
  const result=await report();
  assert.match(info(result).title,/shortly after/);
  assert.equal(info(result).weight,0);
  assert.equal(result.score,baseline.score);
  assert.ok(!JSON.stringify(result).includes('never-log-this'));
  await report({suspiciousForms:[]});
  await request();
  assert.equal(info(await report()),undefined);
  receive({type:'LOGIN_ATTEMPT',origin:page,at},sender);
  await request({timeStamp:at+3001});
  assert.doesNotMatch(info(await report()).title,/shortly after/);
  console.log('PASS',kind,method,'scope, timing, neutral score and privacy');
 }
}
