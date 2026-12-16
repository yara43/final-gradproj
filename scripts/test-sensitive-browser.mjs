import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
const {chromium}=createRequire(import.meta.url)('playwright');
const browser=await chromium.launch({channel:'chrome',headless:true});
try{
 const page=await browser.newPage();
 await page.route('https://store.example/**',route=>route.fulfill({contentType:'text/html',body:'<form></form>'}));
 await page.goto('https://store.example/');
 for(const name of ['formMetadata','loginSubmissionGate'])await page.addScriptTag({path:'extension/content/'+name+'.js'});
 const rows=await page.evaluate(()=>{
  const gate=globalThis.PhishGuardLoginGate, ctx={enabled:true,frame:location.origin,providers:['https://approved.example']};
  const form=document.forms[0];
  return ['name=card_number','name=cvv','name=cvc','name=s autocomplete="billing cc-number"','name=ssn','name=social_security','name=otp','name=otp_1','name=otp1','name=loginOTP','name=x autocomplete=one-time-code','name=recovery_code','name=password type=password','name=search','name=footprint','name=hotpot','name=seedling','name=cvv disabled','autocomplete=cc-number'].map((attrs,i)=>{
   form.innerHTML='<input '+attrs+'>';
   form.method='get';form.action='/submit';
   const input=form.elements[0];
   Object.defineProperty(input,'value',{get(){throw Error('secret read')}});
   const meta=PhishGuardFormMetadata.extractDomMetadataFromDocument(document,location.href);
   function prompt(method,target){
    form.method=method;form.action=target;
    let stopped=false;
    gate.guard({target:form,preventDefault(){stopped=true},stopImmediatePropagation(){}},ctx,false,()=>false);
    return stopped;
   }
   return [attrs,i<13,meta.suspiciousForms[0].hasSubmittableSensitiveField,prompt('get','/'),prompt('post','/'),prompt('post','https://approved.example/'),prompt('post','https://other.example/')];
  });
 });
 for(const [name,want,meta,get,post,approved,external] of rows){
  if(meta!==want||get!==want||post||approved||want&&!external) console.log('FAIL',name,meta,get,post,approved,external);
  else console.log('PASS',name);
 }
 assert.ok(rows.every(([,w,m,g,p,a,x])=>w===m&&g===w&&!p&&!a&&(!w||x)));
}finally{await browser.close()}
