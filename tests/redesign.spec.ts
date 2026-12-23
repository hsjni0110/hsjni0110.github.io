import { test, expect } from '@playwright/test';
const base = process.env.TEST_BASE_PATH || '/';

test('work evidence precedes projects and navigation reaches both sections', async ({ page }) => {
  await page.goto(base);
  expect(await page.locator('#experience').evaluate(el => !!(el.compareDocumentPosition(document.querySelector('#cases')!) & Node.DOCUMENT_POSITION_FOLLOWING))).toBe(true);
  await page.locator('.nav-links a[href$="#experience"]').click();
  await expect(page).toHaveURL(/#experience$/);
  await page.locator('.nav-links a[href$="#cases"]').click();
  await expect(page).toHaveURL(/#cases$/);
  await expect(page.locator('#speaktext .service-intro')).toBeVisible();
  await page.locator('#speaktext .story-link').click();
  await expect(page.locator('.case-sources a[href="https://github.com/SpeakText/backend"]')).toHaveCount(1);
});

test('both comparison screens are visible without javascript and ordered before then after', async ({browser})=>{
 const context=await browser.newContext({javaScriptEnabled:false});
 const page=await context.newPage();
 for(const path of ['', 'projects/forgesync/']){
  for(const width of [390,1440]){
   await page.setViewportSize({width,height:900});
   await page.goto(`${base}${path}`);
   const comparison=page.locator('.forge-comparison');
   await expect(comparison.locator('figure')).toHaveCount(2);
   const images=comparison.locator('img');
   await expect(images.nth(0)).toBeVisible();
   await expect(images.nth(1)).toBeVisible();
   for(const img of await images.all())await expect.poll(()=>img.evaluate((el:HTMLImageElement)=>el.complete&&el.naturalWidth>0)).toBe(true);
   const left=await images.nth(0).boundingBox(), right=await images.nth(1).boundingBox();
   if(width>760){expect(left!.x+left!.width).toBeLessThan(right!.x);expect(Math.abs(left!.y-right!.y)).toBeLessThan(2);}
   else expect(left!.y+left!.height).toBeLessThan(right!.y);
   await expect(comparison).toContainText('정지와 기록 누락을 나눠 표시');
   await expect(comparison.locator('details')).toHaveCount(0);
  }
 }
 await context.close();
});

test('education is visible before cases in two desktop columns and one mobile column', async ({page})=>{
 for(const width of [390,1440]){
  await page.setViewportSize({width,height:900});await page.goto(base);
  await expect(page.locator('#about img')).toHaveCount(0);
  await expect(page.locator('#about .about-copy')).toHaveText('학력·교육·활동');
  const cards=page.locator('.credential');
  await expect(cards).toHaveCount(4);
  await expect(page.locator('.credentials details')).toHaveCount(0);
  for(const card of await cards.all())await expect(card.locator('.credential-description')).toBeVisible();
  await expect(cards.filter({hasText:'UC San Diego'})).toContainText('준지도학습');
  expect(await page.locator('#about').evaluate(el=>!!(el.compareDocumentPosition(document.querySelector('#cases')!)&Node.DOCUMENT_POSITION_FOLLOWING))).toBe(true);
  const first=await cards.nth(0).boundingBox(),second=await cards.nth(1).boundingBox();
  if(width>760){expect(first!.x+first!.width).toBeLessThan(second!.x);expect(first!.y).toBe(second!.y);}
  else expect(first!.y+first!.height).toBeLessThan(second!.y);
 }
});

test('reduced motion leaves content visible with no running animations', async ({ page }) => {
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto(base);
  await page.locator('#cases').scrollIntoViewIfNeeded();
  await expect(page.locator('#cases-title')).toBeVisible();
  expect(await page.evaluate(()=>document.getAnimations().filter(a=>a.playState==='running').length)).toBe(0);
});


test('mobile introduces each case before its explanatory figure', async ({ page }) => {
  await page.setViewportSize({ width:360,height:800 });
  await page.goto(base);
  for(const id of ['forgesync']) {
    const figure=await page.locator(`#${id} .story-grid > :last-child`).boundingBox();
    const copy=await page.locator(`#${id} .story-copy`).boundingBox();
    expect(copy!.y+copy!.height).toBeLessThanOrEqual(figure!.y);
  }
  await expect(page.locator('.speaker-example')).toHaveCount(0);
  await expect(page.locator('a[href*="/pull/"]')).toHaveCount(0);
});

test('DB FleetOps has one compact representative screenshot', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`${base}projects/db-fleet-ops/`);
  const figure = page.locator('main figure');
  await expect(figure).toHaveCount(1);
  const image = figure.getByRole('img', { name: /잠금 대기 세션/ });
  await expect(image).toBeVisible();
  expect((await image.boundingBox())!.height).toBeLessThanOrEqual(340);
  await expect(figure.getByRole('link', { name: '화면 크게 보기' })).toHaveAttribute('href', /lock-wait.*\.jpg$/);
  await expect(page.getByRole('combobox')).toHaveCount(0);
});


test('case backgrounds match and reading text stays at least 14px', async ({page})=>{
 for(const width of [360,768,1440]){
  await page.setViewportSize({width,height:900});
  for(const path of ['', 'projects/speaktext/']){
   await page.goto(`${base}${path}`);
   const small=await page.locator('body').evaluate(body=>Array.from(body.querySelectorAll('*')).filter(el=>{
    if(!(el instanceof HTMLElement)||el.closest('[aria-hidden="true"]')||!el.getClientRects().length)return false;
    const ownText=Array.from(el.childNodes).some(n=>n.nodeType===Node.TEXT_NODE&&n.textContent?.trim());
    return ownText&&parseFloat(getComputedStyle(el).fontSize)<14;
   }).map(el=>el.tagName+': '+el.textContent?.trim().slice(0,50)));
   expect(small).toEqual([]);
  }
  await page.goto(base);
  const colors=await page.locator('.project-story').evaluateAll(items=>items.map(el=>getComputedStyle(el).backgroundColor));
  expect(colors).toHaveLength(3);
  expect(new Set(colors).size).toBe(1);
 }
});
