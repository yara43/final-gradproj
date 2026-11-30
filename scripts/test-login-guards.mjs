import assert from 'node:assert/strict';
import {inspectFrame} from '../extension/background/loginFrameInspector.js';
import '../extension/content/loginSubmissionGate.js';
const top='https://college.example', idp='https://sso.example', other='https://other.example';
const policy={loginProviders:{[top]:[idp]}};
const frame=(o,t=top)=>inspectFrame({tab:{url:t+'/portal'},origin:o},policy);
for(const [actual,want] of [[frame(top),'same-origin'],[frame(idp),'approved-provider'],[frame(idp,other),'unexpected-frame'],[frame(other),'unexpected-frame'],[frame('null'),'unverified']])assert.equal(actual.status,want);
let sent=0,asked=0,cancelled=0;
const fields=[{matches:()=>true,get value(){throw Error('secret read')}}];
const form={elements:fields,ownerDocument:{URL:top+'/login',baseURI:top+'/'},getAttribute:n=>n==='method'?'post':'/default'};
const btn={url:null,hasAttribute:n=>n==='formaction' && btn.url!=null,getAttribute:()=>btn.url};
function submit(ctx,approve=false,high=false,modify=()=>{}){
 let stopped=false;const e={target:form,submitter:btn,preventDefault(){stopped=true},stopImmediatePropagation(){}};
 globalThis.PhishGuardLoginGate.guard(e,ctx,high,()=>{asked++;modify();return approve;});
 if(stopped)cancelled++;else sent++;
}
submit(frame(top));assert.deepEqual([sent,asked],[1,0]);
btn.url=idp+'/auth';submit(frame(top));assert.deepEqual([sent,asked],[2,0]);
btn.url=other+'/auth';submit(frame(top));assert.deepEqual([sent,asked],[2,1]);
submit(frame(top),true);assert.deepEqual([sent,asked],[3,2]);
submit(frame(top));assert.deepEqual([sent,asked],[3,3]);
submit(frame(top),true,false,()=>{btn.url=other+'/changed'});assert.equal(sent,3);
btn.url=null;submit(frame(top),false,true);assert.equal(sent,3);
submit({...frame(top),enabled:false},false,true);assert.equal(sent,4);
console.log('PASS frame owner: same, scoped provider, unrelated, unexpected, opaque. Gate: native default, override, cancel, approve once, changed destination, high risk, disabled.');
