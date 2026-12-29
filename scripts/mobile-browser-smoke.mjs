import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const base = 'http://127.0.0.1:3100';
const browser = await chromium.launch({ headless: true });
const sizes = [{width:320,height:568},{width:360,height:800},{width:412,height:915}];
try {
  for (const viewport of sizes) {
    const context = await browser.newContext({ viewport, isMobile:true, hasTouch:true, deviceScaleFactor:2 });
    await context.route('**/*', route => new URL(route.request().url()).origin === base ? route.continue() : route.abort());
    const page = await context.newPage();
    const visit = async (path,title) => {
      const response=await page.goto(base+path,{waitUntil:'domcontentloaded'});
      assert.ok(response?.ok(), path+' HTTP '+response?.status());
      await page.getByRole('heading',{name:title,exact:true}).first().waitFor({state:'visible'});
      const width=await page.evaluate(()=>({viewport:window.innerWidth,content:document.documentElement.scrollWidth}));
      assert.ok(width.content <= width.viewport+2, path+' horizontal overflow '+width.content+' > '+width.viewport+' at '+viewport.width);
      console.log('PASS '+viewport.width+'×'+viewport.height+' '+path);
    };
    await visit('/pricing','Simple, Transparent Academic Plans');
    await page.getByText('New paid purchases are temporarily unavailable.',{exact:true}).waitFor({state:'visible'});
    await page.getByText('Checkout coming soon',{exact:true}).first().waitFor({state:'visible'});
    assert.equal(await page.getByText('Test checkout',{exact:true}).count(),0);
    await visit('/faq','Frequently Asked Questions');
    await visit('/pyq','PYQ Hub');
    await page.getByText('PDF and image files · Up to 5 papers, 4 MiB total',{exact:true}).waitFor({state:'visible'});
    await visit('/subscribe','Simple, Transparent Academic Plans');
    assert.equal(new URL(page.url()).pathname,'/pricing');
    await visit('/subscribe/success?subscription_id=synthetic','Check your account');
    await page.getByText('A checkout redirect does not confirm payment or access.',{exact:false}).waitFor({state:'visible'});
    await page.goto(base+'/pyq-analysis',{waitUntil:'domcontentloaded'});
    assert.equal(new URL(page.url()).pathname,'/auth/login');
    console.log('PASS '+viewport.width+' payment disabled, legacy redirect, no false confirmation, protected route');
    await context.close();
  }
} finally { await browser.close(); }
