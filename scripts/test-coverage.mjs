import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import vm from 'node:vm';
import {checkDomainReputation as rep} from '../extension/engine/reputation.js';
import {evaluateDownloadContext as download} from '../extension/engine/downloads.js';
import {analyzeRedirectChain as redirect} from '../extension/engine/redirectAnalysis.js';
import {analyzePageSecurity as scan} from '../extension/engine/riskScoring.js';
const types=a=>a.map(s=>s.type);
test('Package: every startup entry exists; collector is loaded before its consumer',()=>{
 const file=p=>new URL('../extension/'+p,import.meta.url);
 const m=JSON.parse(readFileSync(file('manifest.json')));
 for(const p of [m.background.service_worker,m.action.default_popup,m.options_ui.page,...Object.values(m.icons),...m.content_scripts.flatMap(c=>c.js)])assert.ok(existsSync(file(p)),p);
 const scripts=m.content_scripts.find(c=>c.js.includes('content/contentScript.js')).js;
 assert.ok(scripts.indexOf('content/formMetadata.js')>=0 && scripts.indexOf('content/formMetadata.js')<scripts.indexOf('content/contentScript.js'));
});
test('Reputation: exact, child, unrelated and near-name domains',()=>{
 const check=h=>rep(h,['school.example'],['blocked.example']);
 assert.ok(check('School.Example').isAllowlisted);assert.ok(check('sub.blocked.example').isBlocklisted);
 for(const h of ['notblocked.example','school.example.other','unknown.example']){assert.ok(!check(h).isBlocklisted && !check(h).isAllowlisted);}
});
test('Settings: disabling protection suppresses URL warnings',()=>{
 assert.deepEqual(scan('http://192.0.2.1/login',null,null,{protectionEnabled:false}).signals,[]);
});
for(const [ext,risk,want] of [['pdf',0,[]],['EXE',0,[]],['.EXE',30,['EXECUTABLE_DOWNLOAD_UNTRUSTED_SOURCE']],['pdf',40,['DOWNLOAD_FROM_SUSPICIOUS_PAGE']],['exe',70,['DOWNLOAD_FROM_HIGH_RISK_PAGE','EXECUTABLE_DOWNLOAD_UNTRUSTED_SOURCE']]]){
 test('Download: '+ext+' from origin score '+risk,()=>assert.deepEqual(types(download({filename:'sample.'+ext,fileExtension:ext,originRiskScore:risk})),want));
}
test('Navigation: direct visit, two hops and three hops',()=>{
 for(const n of [1,2,3]){const hops=Array.from({length:n},(_,i)=>({url:'https://docs.example/'+i}));assert.deepEqual(types(redirect({initialUrl:hops[0].url,hops,finalUrl:hops.at(-1).url})),n===3?['MULTI_HOP_REDIRECT_CHAIN']:[]);}
});
test('Runtime collector: change one label on same form; never read password value or keep action query',()=>{
 const script=readFileSync(new URL('../extension/content/formMetadata.js',import.meta.url),'utf8');
 const ctx=vm.createContext({URL});vm.runInContext(script,ctx);
 const input={tagName:'INPUT',type:'password',matches:()=>true,get value(){throw Error('Read password value')}};
 const text={nodeType:3,textContent:'Members login'}, label={closest:()=>null,childNodes:[text]};
 const form={elements:[input],method:'post',querySelectorAll:()=>[label],getAttribute:()=>'/submit?private=sentinel'};
 const url='https://xyz.github.io/', doc={title:'Portfolio',URL:url,baseURI:url};
 const read=()=>ctx.PhishGuardFormMetadata.extractDomMetadataFromDocument(doc,url,s=>s==='form'?[form]:s==='input[type="password"]'?[input]:[],false);
 for(const [word,claim] of [['Members login',false],['Sign in to GitHub',true],['Members login',false]]){
 text.textContent=word;const meta=read();assert.equal(meta.suspiciousForms[0].identityLabels[0],word);assert.ok(!JSON.stringify(meta).includes('sentinel'));assert.equal(types(scan(url,meta).signals).includes('BRAND_IMPERSONATION_FREE_HOSTING'),claim);
 }
});

test('Runtime collector: OTP dialog resolves aria-labelledby without reading the code', () => {
  const script = readFileSync(new URL('../extension/content/formMetadata.js', import.meta.url), 'utf8');
  const ctx = vm.createContext({ URL });
  vm.runInContext(script, ctx);
  const url = 'https://training.pages.dev/';
  const heading = {
    closest: () => null,
    childNodes: [{ nodeType: 3, textContent: 'تسجيل الدخول إلى حساب فوري' }]
  };
  const doc = {
    title: 'Welcome', URL: url, baseURI: url,
    getElementById: id => id === 'login-title' ? heading : null
  };
  const dialog = {
    getAttribute: name => name === 'aria-labelledby' ? 'login-title' : null,
    getRootNode: () => doc,
    querySelectorAll: () => []
  };
  const otp = {
    closest: selector => selector.includes('[role="dialog"]') ? dialog : null,
    get value() { throw new Error('Read OTP value'); }
  };
  const meta = ctx.PhishGuardFormMetadata.extractDomMetadataFromDocument(doc, url,
    selector => selector.includes('one-time-code') ? [otp] : [], false);
  assert.equal(meta.suspiciousForms.length, 0);
  assert.equal(meta.credentialIdentityLabels[0], 'تسجيل الدخول إلى حساب فوري');
  assert.ok(types(scan(url, meta).signals).includes('BRAND_IMPERSONATION_FREE_HOSTING'));
});

test('Runtime collector: payment and OTP metadata stay attached to their own forms', () => {
  const script = readFileSync(new URL('../extension/content/formMetadata.js', import.meta.url), 'utf8');
  const ctx = vm.createContext({ URL });
  vm.runInContext(script, ctx);
  const url = 'https://training.pages.dev/';
  const field = () => ({
    tagName: 'INPUT', type: 'text', matches: () => true,
    get value() { throw new Error('Read sensitive field value'); }
  });
  const creditCard = field();
  const otp = field();
  const form = input => ({ elements: [input], method: 'post', getAttribute: () => '/submit' });
  const doc = { title: 'Training', URL: url, baseURI: url };
  const meta = ctx.PhishGuardFormMetadata.extractDomMetadataFromDocument(doc, url, selector => {
    if (selector === 'form') return [form(creditCard), form(otp)];
    if (selector.includes('cc-')) return [creditCard];
    if (selector.includes('one-time-code')) return [otp];
    return [];
  }, false);
  assert.equal(meta.suspiciousForms[0].hasCreditCardField, true);
  assert.equal(meta.suspiciousForms[0].has2FAField, false);
  assert.equal(meta.suspiciousForms[1].hasCreditCardField, false);
  assert.equal(meta.suspiciousForms[1].has2FAField, true);
});
