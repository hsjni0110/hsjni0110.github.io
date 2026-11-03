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

test('actual before and after evidence is keyboard operable without javascript', async ({ browser }) => {
  const context=await browser.newContext({javaScriptEnabled:false});
  const page=await context.newPage();
  await page.goto(base);
  const detail=page.locator('.before-evidence');
  await expect(detail.locator('img')).not.toBeVisible();
  await detail.locator('summary').focus();
  await page.keyboard.press('Enter');
  await expect(detail).toHaveAttribute('open','');
  await expect(detail.getByRole('img')).toBeVisible();
  expect(await detail.getByRole('img').evaluate((el:HTMLImageElement)=>el.complete&&el.naturalWidth>0)).toBe(true);
  await context.close();
});

test('education expands without hiding the core introduction', async ({ page }) => {
  await page.goto(base);
  const credential=page.locator('.credential').filter({hasText:'UC San Diego'});
  await expect(credential.locator('p')).not.toBeVisible();
  await credential.locator('summary').click();
  await expect(credential.locator('p')).toBeVisible();
  await expect(credential.locator('p')).toContainText('준지도학습');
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
  expect(colors).toHaveLength(2);
  expect(colors[0]).toBe(colors[1]);
 }
});
