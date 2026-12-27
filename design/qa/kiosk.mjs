import { createRequire } from 'node:module';
import { homedir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import inspect from './inspect.mjs';
import { stripTypeScriptTypes } from 'node:module';
import { unitPrice } from '../../shared/pricing.ts';

// Node's TS loader requires explicit extensions, unlike the Vite app.
const seed = await readFile(new URL('../../shared/menu-seed.ts',import.meta.url),'utf8');
const source = stripTypeScriptTypes(seed).replaceAll("'./types'",JSON.stringify(new URL('../../shared/types.ts',import.meta.url).href));
const {SEED_MENU,SEED_CATEGORIES,DEFAULT_SETTINGS} = await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));

const require = createRequire(import.meta.url);
const runtime = join(homedir(), '.cache/codex-runtimes/codex-primary-runtime/dependencies/node');
const { chromium } = require(require.resolve('playwright', { paths: [process.cwd(), runtime] }));
const origin = new URL(process.env.QA_ORIGIN || 'http://localhost:5173');
if (!['localhost', '127.0.0.1'].includes(origin.hostname)) throw Error('Use a local server');
const liveDemo = process.argv.includes('--local-demo');
const preview = process.argv.includes('--preview');
const guideOnly = process.argv.includes('--guide-only');
const assistance = process.argv.includes('--assistance');
if (assistance && (preview || liveDemo || guideOnly)) throw Error('Use --assistance on the demo client with isolated API fixtures');
if (preview && liveDemo) throw Error('Preview is isolated from local demo backend');
let vite;
if (preview || process.argv.includes('--serve')) {
  const {createServer} = await import('vite');
  vite = await createServer({server:{host:'127.0.0.1',port:5484,open:false,hmr:false,watch:null},logLevel:'error'});
  await vite.listen();
  origin.href = vite.resolvedUrls.local[0];
}
const sizes = ['1080x1920','720x1280','768x1024','1920x1080','390x844'];
const views = process.argv.slice(2).filter(arg => sizes.includes(arg));
const out = fileURLToPath(new URL(guideOnly ? './results/guide/' : assistance ? './results/assistance/' : './results/', import.meta.url));
await mkdir(out, { recursive:true });
const browser = await chromium.launch({channel:process.env.QA_BROWSER || 'chrome', headless:true});
const summary = [];
const action = id => '[data-action-id="'+id+'"]';
const prefix = id => 'button[data-action-id^="'+id+'"]:not(:disabled)';

async function check(size) {
  const [width,height] = size.split('x').map(Number);
  const page = await browser.newPage({ viewport:{width,height}, locale:'ko-KR' });
  const output = join(out,size);
  await mkdir(output, { recursive:true });
  const report = {size, browser:browser.version(), preview, backend:liveDemo?'local-demo':'intercepted', screens:{}, errors:[]};
  summary.push(report);
  const issues = report.errors;
  page.setDefaultTimeout(10000); page.setDefaultNavigationTimeout(60000);
  page.on('pageerror', err => issues.push(err.message));
  page.on('response', r => {
    if (r.status() >= 400 && r.request().resourceType() !== 'xhr') issues.push(r.status()+' '+r.url());
  });
  page.on('requestfailed', req => {
    if (!req.failure()?.errorText.includes('ABORTED')) issues.push('failed '+req.url());
  });
  let order;
  let config = {menu:SEED_MENU,categories:SEED_CATEGORIES,settings:DEFAULT_SETTINGS};
  if (assistance) config.settings = {...DEFAULT_SETTINGS, idleHelpSeconds:2};
  await page.route('**/api/**', async route => {
    const req = route.request();
    const path = new URL(req.url()).pathname;
    if (path.endsWith('/kiosk-config')) {
      if (!liveDemo) return route.fulfill({json:config});
      const response = await route.fetch();
      if (response.ok()) config = await response.json();
      return route.fulfill({response});
    }
    if (path.endsWith('/realtime/session')) return route.fulfill({status:503,json:{demo:true}});
    if (liveDemo) return route.continue();
    if (path.endsWith('/health')) return route.fulfill({json:{db:'demo',ai:'demo',payments:'mock'}});
    if (req.method() === 'GET') return route.fulfill({json:{}});
    const body = req.postDataJSON() || {};
    if (path.endsWith('/sessions')) return route.fulfill({json:{sessionId:'qa-session'}});
    if (path.endsWith('/orders')) {
      const items = body.cart.map(line => {
        const entry = config?.menu.find(m=>m.id===line.itemId);
        const price = unitPrice(line,config.menu);
        return {...line,name:entry?.name??line.itemId,unitPrice:price,linePrice:price*line.quantity,optionNames:[]};
      });
      order = {...body, items,id:'qa-order',storeId:'demo-store', orderNumber:317,createdAt:new Date().toISOString(),
        totalPrice:items.reduce((sum,line)=>sum+line.linePrice,0),paymentStatus:'pending',status:'pending_payment'};
      return route.fulfill({json:order});
    }
    if (path.endsWith('/payment')) return route.fulfill({json:{...order, paymentStatus:body.result,
      payMethod:body.payMethod,status:body.result==='approved'?'paid':'cancelled'}});
    return route.fulfill({json:{ok:true}});
  });
  let atlas;
  const snap = async (name, delay=350) => {
    await page.waitForTimeout(delay);
    await page.evaluate(async () => {
      await document.fonts.ready;
      await Promise.race([
        Promise.all([...document.images].filter(i=>i.loading!=='lazy' || i.complete).map(i=>i.decode().catch(()=>{}))),
        new Promise(resolve=>setTimeout(resolve,1500)),
      ]);
    });
    const data = await page.evaluate(inspect,atlas);
    report.screens[name] = data;
    await page.screenshot({path:join(output,name+'.png')});
    console.log(size,name,data.issues.join(' | '));
  };
  const click = selector => page.locator(selector+':visible').first().click();
  const tap = id => click(action(id));
  const exists = selector => page.locator(selector+':visible').first().isVisible();
  try {
    if (liveDemo) {
      const health = await (await page.request.get(origin.origin+'/api/health')).json();
      if (health.db!=='demo' || health.payments!=='mock') throw Error('Requires demo DB and mock payments');
    }
    await page.goto(origin.origin+(preview?'/design/qa/preview.html':'/demo'),{waitUntil:'domcontentloaded'});
    await page.locator(action('mode-eatIn')).first().waitFor({timeout:20000});
    await snap('01-start');
    if (summary.length === 1 && !guideOnly && !assistance) {
      const assets = config.menu.flatMap(item=>[
        '/food/'+item.id+'.webp', ...(item.setAvailable?['/food/'+item.id+'-set.webp']:[])
      ]);
      report.assets = await page.evaluate(async files=>{
        const response = await fetch('/character/metadata.json');
        const meta = await response.json();
        const characters = Object.keys(meta).map(name=>'/character/'+name+'.webp');
        const problems = [];
        const all = [...files,...characters,'/images/hero.webp'];
        for(let i=0; i<all.length; i+=5) {
          await Promise.all(all.slice(i,i+5).map(async src=>{
            const image = new Image();
            image.src=src;
            try {
              await image.decode();
              if(!image.naturalWidth || image.naturalWidth !== image.naturalHeight) problems.push(src);
            } catch { problems.push(src); }
          }));
        }
        return {food:files.length,characters:characters.length,hero:1,problems};
      },assets);
      if(report.assets.problems.length) issues.push('asset decode/dimensions: '+report.assets.problems.join(', '));
      if(report.assets.characters!==31) issues.push('character manifest count: '+report.assets.characters);
    }
    await tap('mode-eatIn');
    await page.locator(prefix('item-')).first().waitFor();
    await snap('02-menu');
    if (assistance) {
      await page.locator('.on-guide__actor img').first().waitFor({timeout:10000});
      await snap('03-offer',800);
      const accept = page.getByRole('button',{name:/예,|네,|네$|도움 받기|안내 받기|도와주세요/}).first();
      if (await accept.isVisible()) await accept.click();
      else await tap('help-button');
      await snap('04-active',1100);
      const input = page.locator('#demo-utterance');
      const collapsed = !await input.isVisible();
      if (collapsed) await page.locator('.on-stage-toggle').click();
      await input.fill('불고기버거 단품 하나 주세요');
      await input.press('Enter');
      if (collapsed) await page.locator('[aria-label="시연 도구 닫기"]').click();
      await snap('05-request',520);
      await page.locator('.om-basket').getByText(/불고기버거/).first().waitFor({timeout:23000});
      await snap('06-basket',700);
      await tap('item-bulgogi-burger');
      await snap('06a-set',650);
      await tap('choice-set');
      await snap('06b-side',650);
      await click(prefix('side-'));
      await snap('06c-drink',650);
      await click(prefix('drink-'));
      await snap('06d-options',650);
      await tap('options-done');
      await tap('order-button');
      await snap('07-confirm',650);
      await tap('confirm-yes');
      await snap('08-method',650);
      await tap('pay-card');
      atlas = await page.evaluate(()=>fetch('/character/metadata.json').then(r=>r.json()));
      await snap('09-card',900);
      return;
    }
    const columns = () => page.locator('.om-catalog').evaluate(el=>getComputedStyle(el).gridTemplateColumns.split(' ').length);
    if (await columns()!==3) issues.push('normal grid is not 3 columns');
    if (await exists(action('toggle-large'))) {
      await tap('toggle-large');
      await snap('03-large');
      if (await columns()!==2) issues.push('large grid is not 2 columns');
      await tap('toggle-large');
      await page.waitForTimeout(350);
    } else issues.push('toggle-large unavailable');
    if (!process.argv.includes('--skip-guide')) {
      try {
        atlas = await page.evaluate(async () => {
          const {mount} = await import('/design/qa/guide-fixture.tsx');
          const target = document.querySelector('button[data-action-id^="item-"]:not(:disabled)');
          window.qaGuide = await mount(target.dataset.actionId);
          return window.qaGuide.atlas;
        });
        await snap('04-guide-greeting');
        report.motion = await page.evaluate(()=>window.qaGuide.move());
        await snap('05-guide-point',40);
        report.speech = await page.evaluate(()=>window.qaGuide.speak());
        await snap('06-guide-speech',30);
        if (!report.motion.states.includes('walking')) issues.push('walk unobserved');
        if (new Set(report.speech).size!==4) issues.push('mouth poses missing');
      } catch (error) { issues.push('guide: '+error.message); }
      finally { await page.evaluate(()=>window.qaGuide?.unmount()); }
    }
    if (guideOnly) return;
    if (await exists(action('category-burger'))) await tap('category-burger');
    await page.waitForTimeout(300);
    const burger = config?.menu.find(m=>m.setAvailable && !m.soldOut && m.options.length && m.category==='burger');
    await click(burger ? action('item-'+burger.id) : prefix('item-'));
    await snap('07-set');
    await tap('choice-set');
    await snap('08-side');
    await click(prefix('side-'));
    await snap('09-drink');
    await click(prefix('drink-'));
    await snap('10-options');
    if (await exists(action('option-no-onion'))) await tap('option-no-onion');
    await tap('options-done');
    await snap('11-cart-menu');
    if (await exists(action('toggle-large'))) {
      const cart = () => page.locator('.om-basket').textContent();
      const before = await cart();
      await tap('toggle-large');
      await snap('11-large-cart');
      if (before !== await cart()) issues.push('basket text changed during accessibility toggle');
      await tap('toggle-large');
    }
    if (await exists(action('cart-open'))) {
      await tap('cart-open');
      await snap('12-cart');
    }
    await tap('order-button');
    await snap('13-confirm');
    await tap('confirm-yes');
    await snap('14-pay-method');
    await tap('pay-card');
    await snap('15-payment',600);
    await click(':is('+action('virtual-approve')+','+action('pay-test-complete')+')');
    await page.locator(action('done-home')).first().waitFor({timeout:12000});
    await snap('16-done');
    if (!preview) {
      await tap('done-home');
      await tap('help-button');
      await snap('17-help',1100);
      report.help = await page.locator('#kiosk-root').innerText();
      if (!await exists('.on-guide__actor img')) issues.push('help guide absent');
    }
  } catch (error) {
    issues.push(error.message);
    await page.screenshot({path:join(output,'failure.png')}).catch(()=>{});
  } finally {
    report.errors = [...new Set(issues)];
    await page.close();
    await writeFile(join(output,'report.json'),JSON.stringify(report,null,2));
    console.log(size,'screens',Object.keys(report.screens).length,'motion',report.motion,'errors',report.errors);
  }
}

try {
  for (const size of views.length ? views : sizes) await check(size);
} finally {
  await browser.close();
  await vite?.close();
  await writeFile(join(out,'summary.json'),JSON.stringify(summary,null,2));
}
if (summary.some(report=>report.errors.length || Object.values(report.screens).some(s=>s.issues.length)))
  process.exitCode=1;

