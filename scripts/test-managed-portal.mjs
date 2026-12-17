import {createRequire} from 'node:module';
import {resolve,join} from 'node:path';
import {mkdirSync,mkdtempSync,cpSync,readFileSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import assert from 'node:assert/strict';
const {chromium}=createRequire(import.meta.url)('playwright');
mkdirSync('evidence',{recursive:true});
const baseline=process.argv.includes('--baseline');
const dir=mkdtempSync(join(tmpdir(),'pg-managed-test-'));
let ctx;
try {
  cpSync(resolve(baseline?'baseline/extension':'extension'),dir,{recursive:true});
  // This throwaway worker simulates only the browser TLS metadata and admin policy.
  const file=join(dir,'background/worker.bundle.js');
  const code=readFileSync(file,'utf8');
  if(!baseline) assert.ok(code.includes('chrome.storage.managed.get') && code.includes('tabDocuments.set(tabId, navigation)'));
  const url='https://192.168.102.1:8090/httpclient.html';
  const pin='a'.repeat(64);
  const hook='tabDocuments.set(tabId, navigation);';
  if(!baseline) writeFileSync(file,code.replace('chrome.storage.managed.get','globalThis.mockPolicy.get').replace(hook,hook+
    'if(globalThis.mockTLS) observePortalTLS({...globalThis.mockTLS,tabId,documentId:globalThis.mockTLS.wrongDoc?"other-document":details.documentId, url:details.url});'));
  ctx=await chromium.launchPersistentContext('',{channel:'chromium',headless:true,args:['--disable-extensions-except='+dir,'--load-extension='+dir]});
  const worker=ctx.serviceWorkers()[0] || await ctx.waitForEvent('serviceworker',{timeout:8000});
  await ctx.route(/^https?:/,r=>r.fulfill({contentType:'text/html',body:'<main style="font:18px Arial;margin:130px auto;width:550px"><h1>Local network login test</h1><p>Controlled Chromium replay with simulated policy and TLS metadata. No credentials required.</p><form method="post"><input name="user"><input name="password" type="password"><button>Login</button></form>'}));
  console.log('Local fixture only. Chrome',ctx.browser()?.version(), 'Node',process.version, baseline?'original worker':'revised worker with simulated TLS and managed storage');
  for(const mode of baseline?['before']:['approved','broken','wrong-pin','wrong-path','no-policy','no-proof','cached','wrong-doc','insecure','wrong-port']) {
    await worker.evaluate(({mode,pin,url})=>{
      globalThis.mockPolicy={get:async()=>mode==='no-policy'?{}:{ApprovedPortal:mode==='wrong-path'?url+'/else':mode==='wrong-port'?url.replace('8090','8091'):url,PortalCertificateSHA256:pin}};
      globalThis.mockTLS=mode==='no-proof'?null:{type:'main_frame',frameId:0,wrongDoc:mode==='wrong-doc',statusCode:200,fromCache:mode==='cached',securityInfo:{state:['broken','insecure'].includes(mode)?mode:'secure',certificates:[{fingerprint:{sha256:mode==='wrong-pin'?'b'.repeat(64):pin}}]}};
    },{mode,pin,url});
    const page=await ctx.newPage();page.setDefaultTimeout(5000);
    await page.goto(url);
    if(mode==='approved'){
      await page.getByText('Network login matches',{exact:false}).first().waitFor();
      await page.waitForTimeout(1500);
      assert.equal(page.url(),url);
      assert.equal(await page.locator('#phishguard-risk-modal').count(),0);
      await page.locator('#phishguard-warning-banner').waitFor();
      const result=await worker.evaluate(async()=>{
        const key='tab_'+(await chrome.tabs.query({active:true}))[0].id;
        const a=(await chrome.storage.session.get(key))[key];
        return {score:a.score,managed:a.managedPortal};
      });
      assert.deepEqual(result,{score:95,managed:true});
      console.log('Approved initial analysis',result);
      await page.screenshot({path:'evidence/02-after-simulated-approval.png'});
      await page.evaluate(()=>{document.forms[0].action='https://other.example/'});
    }
    await page.locator('#advancedToggleBtn').waitFor();
    await page.waitForFunction(score=>document.querySelector('#targetScore').textContent.includes(score),mode==='approved'?'100':'95');
    const label={before:'01-before',approved:'03-after-external',broken:'04-after-broken-tls','no-policy':'05-after-unmanaged'}[mode];
    if(label) await page.screenshot({path:'evidence/'+label+'.png'});
    console.log('PASS local replay',mode,mode==='approved'?'banner then external warning 100':'full warning 95');
    await page.close();
  }
}finally{await ctx?.close();rmSync(dir,{recursive:true,force:true});}
