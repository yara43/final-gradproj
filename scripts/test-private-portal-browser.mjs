import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
const {chromium} = createRequire(import.meta.url)('playwright');
const dir = resolve('extension');
const ctx = await chromium.launchPersistentContext('', {
  channel:'chromium',headless:true,
  args:['--disable-extensions-except='+dir,'--load-extension='+dir]
});
try {
  // No live portal, credentials or external requests.
  await ctx.route(/^https?:/, route => route.fulfill({
    contentType:'text/html',
    body:'<form method="post"><input name="user"><input type="password" name="password"><button>Login</button></form>'
  }));
  const url='https://192.168.102.1:8090/httpclient.html#';
  async function openWarning(address) {
    const page=await ctx.newPage();
    page.setDefaultTimeout(8000);
    await page.goto(address);
    await page.locator('#advancedToggleBtn').waitFor(); assert.match(page.url(), /chrome-extension:.*warning.html/);
    await page.click('#advancedToggleBtn');
    await page.waitForFunction(()=>!document.querySelector('#bypassBtn').disabled);
    return page;
  }
  const page=await openWarning(url);
  assert.match(await page.innerText('#targetScore'),/95/);
  assert.match(await page.innerText('#bypassBtn'),/verified page once/);
  page.once('dialog',dialog=>dialog.accept());
  await page.click('#bypassBtn');
  await page.waitForURL(url);
  await page.waitForTimeout(1300);
  assert.equal(page.url(),url);
  const other=await openWarning(url);
  assert.match(await other.innerText('#targetScore'),/95/);
  await page.bringToFront();
  await page.evaluate(()=>{document.forms[0].action='https://other.example/'});
  await page.locator('#advancedToggleBtn').waitFor(); assert.match(page.url(), /chrome-extension:.*warning.html/);
  await page.waitForFunction(()=>document.querySelector('#targetScore').textContent.includes('100'));
  assert.doesNotMatch(await page.textContent('#bypassBtn'),/verified page once/);
  for (const address of ['https://203.0.113.5/login','http://192.168.102.1/login']) {
    const control=await openWarning(address);
    assert.doesNotMatch(await control.innerText('#bypassBtn'),/verified page once/);
  }
  console.log('PASS local POST, separate tab, external action, public IP and HTTP controls');
} finally {await ctx.close()}
