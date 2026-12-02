const assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
 try{
  for(const width of [1280,390]){
   const context=await browser.newContext({viewport:{width,height:844},serviceWorkers:'block'});
   const page=await context.newPage(),errors=[];
   page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());
   await page.goto(process.env.NFC_URL||'http://127.0.0.1:8765/',{waitUntil:'domcontentloaded',timeout:30000});
   await page.waitForFunction(()=>document.querySelector('#nfcDebugBtn').textContent.includes('(ready)')&&document.querySelector('#cardsList').textContent.includes('No cards yet.'),undefined,{timeout:10000});
   await page.locator('#cardName').fill('QA sample');
   await page.locator('#createCardBtn').click();
   await page.waitForFunction(()=>document.querySelector('#cardsList').textContent.includes('QA sample'));
   await page.locator('#darkToggle').click();
   assert.equal(await page.locator('body').evaluate(e=>e.classList.contains('light')),true);
   await page.locator('#nfcDebugBtn').click();
   assert.equal(await page.locator('#nfcDebugOverlay').isVisible(),true);
   await page.locator('#closeNfcDebug').click();
   await page.locator('#testTagBtn').click();
   assert.match(await page.locator('#nfcQuickStatus').innerText(),/unavailable|Hold an NFC|NFC test failed/);
   const exported=await page.evaluate(async()=>{
    const cards=await DB.listCards();await DB.mapUidToCard('test-fixture',cards[0].id);
    const data=JSON.parse(await DB.exportAll());return {cards:data.cards.length,uids:data.uids.length};
   });
   assert.deepEqual(exported,{cards:1,uids:1});
   await page.reload({waitUntil:'domcontentloaded'});
   await page.waitForFunction(()=>document.querySelector('#cardsList').textContent.includes('QA sample'));
   assert.deepEqual(errors,[]);
   console.log('PASS startup, card creation, persistence, UID backup, diagnostics and theme; width='+width);
   await context.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e.stack||e);process.exitCode=1;});
