import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {analyzePageSecurity} from '../extension/engine/riskScoring.js';
const code=readFileSync(new URL('../extension/content/contentScript.js',import.meta.url),'utf8');
for(const mode of ['healthy','missing','throw','reject']){
 const handlers={};let calls=0, disconnected=false, cleared=false;
 const listen=(k,f)=>handlers[k]=f;
 const runtime={id:'active',onMessage:{addListener(){}},sendMessage(m){
  if(m.type!=='PHISHGUARD_TAB_HIDDEN')return;
  calls++;
  if(mode==='throw')throw Error('Extension context invalidated.');
  if(mode==='reject')return Promise.reject(Error('Extension context invalidated.'));
  return Promise.resolve();
 }};
 const env={chrome:{runtime},document:{addEventListener:listen,hidden:true,getElementById(){},querySelector(){},querySelectorAll(){return []}},
 window:{location:{href:'https://example.org/'},addEventListener:listen},
 MutationObserver:class{observe(){} disconnect(){disconnected=true}},setInterval:()=>42,clearInterval:id=>cleared=id===42,clearTimeout,setTimeout,URL,console};
 vm.runInNewContext(code,env);
 if(mode==='missing')runtime.id=undefined;
 await handlers.visibilitychange();
 await handlers.visibilitychange();
 assert.equal(calls,mode==='healthy'?2:mode==='missing'?0:1);
 assert.equal(disconnected && cleared,mode!=='healthy');
 console.log('PASS visibility',mode);
}
for(const [base,size] of [['https://discord.com/login?redirect_to=',124],['https://identity.eset.com/login/pwd?ReturnUrl=',244]]){
 const url=base.padEnd(size,'a');
 const meta={hasPasswordInput:true,suspiciousForms:[{hasPasswordField:true,hasSensitiveField:true,hasSubmittableSensitiveField:true,action:new URL(url).origin,method:'GET'}]};
 const scan=analyzePageSecurity(url,meta,null);
 console.log(base,scan.score,scan.signals.map(s=>[s.id,s.weight]));
 assert.equal(scan.score,50);
}
for(const mode of ['healthy','observe','listener','throw','reject','late','transient']){
 const fail=()=>{throw Error('Extension context invalidated.')};
 let calls=0,stops=0,finish;
 const handlers={};
 const listen=(key,fn)=>handlers[key]=fn;
 const runtime={id:'active',onMessage:{addListener(){if(mode==='listener')fail()}},
  sendMessage(msg){
   assert.equal(msg.type,'PHISHGUARD_DOM_METADATA');
   calls++;
   if(mode==='throw')fail();
   if(mode==='reject')return Promise.resolve().then(fail);
   if(mode==='late')return new Promise(resolve=>finish=resolve);
   if(mode==='transient' && calls===1)return Promise.reject(Error('Worker temporarily unavailable'));
   return Promise.resolve({result:{score:70}});
  }};
 const env={chrome:{runtime},window:{location:{href:'file:///demo.html'},addEventListener:listen},
  document:{addEventListener:listen,querySelectorAll:()=>[],querySelector:()=>null,hidden:false},
  PhishGuardFormMetadata:{extractDomMetadataFromDocument:()=>({})},
  MutationObserver:class{observe(){if(mode==='observe')fail()}disconnect(){stops++}},
  setInterval:()=>42,clearInterval(){},setTimeout,clearTimeout,URL,console};
 vm.runInNewContext(code,env);
 if(mode==='late'){runtime.id=undefined;finish({result:{score:99}})}
 await new Promise(resolve=>setImmediate(resolve));
 await handlers.visibilitychange?.();
 await new Promise(resolve=>setImmediate(resolve));
 const live=mode==='healthy'||mode==='transient';
 assert.equal(stops,live?0:1,mode);
 assert.equal(calls,mode==='observe'?0:mode==='transient'?2:1,mode);
 assert.equal(env.PhishGuardPageHighRisk(),live,mode);
 console.log('PASS DOM lifecycle',mode);
}
