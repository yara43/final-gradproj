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

let disabled=false;
fields[0].matches=selector=>selector===':disabled'?disabled:true;
btn.hasAttribute=n=>n==='formmethod';
btn.getAttribute=()=> 'get';
const initial=asked;
submit(frame(top));assert.equal(asked,initial);
fields[0].name='password';
submit(frame(top));assert.equal(asked,initial+1);
disabled=true;
submit(frame(top));assert.equal(asked,initial+1);
disabled=false;
form.getAttribute=n=>n==='method'?'get':'/login';
btn.getAttribute=()=> 'post';
submit(frame(top));assert.equal(asked,initial+1);
btn.hasAttribute=()=>false;
submit(frame(top));assert.equal(asked,initial+2);
console.log('PASS GET and POST overrides, named, unnamed and disabled controls');

// Exercise the production listener wiring and the order of page handlers.
const handlers={};
globalThis.document={addEventListener(type,fn,capture){
 if(type==='submit'){assert.equal(capture,true);handlers.capture=fn;}
}};
let prompts=0,allow=false;
globalThis.window={addEventListener(type,fn,capture){
 if(type==='submit')handlers[capture?'capture':'bubble']=fn;
 if(type==='formdata' && capture)handlers.entries=fn;
},confirm(){prompts++;return allow;}};
globalThis.chrome={runtime:{sendMessage:async()=>frame(top),onMessage:{addListener(){}}},
 storage:{onChanged:{addListener(){}}}};
await import('../extension/content/loginInspector.js');
// Let the initial asynchronous LOGIN_CONTEXT response settle before submitting.
await new Promise(resolve=>setImmediate(resolve));
function attempt(action,method,handler=()=>{}){
 prompts=0;
 form.getAttribute=n=>n==='method'?method:action;
 const e={target:form,defaultPrevented:false,preventDefault(){this.defaultPrevented=true;},
   stopImmediatePropagation(){this.stopped=true;}};
 handlers.capture(e);
 if(!e.stopped){handler(e);handlers.bubble(e);}
 return [prompts,e.defaultPrevented];
}
assert.deepEqual(attempt(null,null,e=>e.preventDefault()),[0,true]);
assert.deepEqual(attempt('/login','get'),[1,true]);
assert.deepEqual(attempt('/login','post'),[0,false]);
assert.deepEqual(attempt('/login','get',()=>{form.getAttribute=n=>n==='method'?'post':'/login';}),[0,false]);
assert.deepEqual(attempt('/login','post',()=>{form.getAttribute=n=>n==='method'?'get':'/login';}),[1,true]);
assert.deepEqual(attempt(other,'post',()=>assert.fail('Must stop before page handler')),[1,true]);
allow=true;
assert.deepEqual(attempt(other,'post'),[1,false]);
assert.deepEqual(attempt(other,'post',()=>{form.getAttribute=n=>n==='method'?'post':other+'/changed';}),[2,false]);
console.log('PASS JS cancellation, native GET, POST, method changes, early external warning and one-event approval');
function stopped(method,cancel,approve){
 allow=approve; prompts=0;
 form.getAttribute=n=>n==='method'?method:'/login';
 const e={target:form,eventPhase:2,defaultPrevented:false};
 const keys=new Set(['password','language']);
 handlers.capture(e);
 const entries=()=>handlers.entries({target:form,formData:keys});
 entries(); // JS FormData inside the handler
 assert.equal(prompts,0);
 e.defaultPrevented=cancel;
 e.eventPhase=0;
 entries(); // Window bubble listener was skipped.
 assert.ok(keys.has('language'));
 return [prompts,keys.has('password')];
}
assert.deepEqual(stopped('get',false,false),[1,false]);
assert.deepEqual(stopped('get',false,true),[1,true]);
assert.deepEqual(stopped('get',true,false),[0,true]);
assert.deepEqual(stopped('post',false,false),[0,true]);
console.log('PASS stopped propagation, cancel, approve, JS FormData and POST');
