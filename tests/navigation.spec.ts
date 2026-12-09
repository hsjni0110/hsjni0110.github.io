import { test, expect } from '@playwright/test';
const base = process.env.TEST_BASE_PATH || '/';
test('homepage has email and resume links', async ({ page }) => {
  await page.goto(base);
  await expect(page.getByRole('link', { name: '이메일로 연락하기', exact: true }).first()).toHaveAttribute('href', 'mailto:seokjin.han010@gmail.com');
  await expect(page.getByRole('link', { name: '이력서 PDF', exact: true }).first()).toHaveAttribute('href', `${base}resume.pdf`);
});
for (const id of ['speaktext', 'forgesync', 'db-fleet-ops', 'reservation-system']) {
  test(`${id} works by direct navigation and refresh`, async ({ page }) => {
    const response = await page.goto(`${base}projects/${id}/`);
    expect(response?.status()).toBe(200);
    await expect(page.locator('.case-body .prose > h2').last()).toBeVisible();
    await page.reload();
    await expect(page.locator('.case-body .prose > h2').first()).toBeVisible();
    await expect(page.getByRole('link', { name: '전체 사례로 돌아가기' })).toHaveAttribute('href', `${base}#cases`);
  });
}
test('homepage introduces the developer and orders the main cases', async ({ page }) => {
  await page.goto(base);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('한석진입니다.');
  expect(await page.locator('[data-project]').evaluateAll(nodes => nodes.map(n => n.getAttribute('data-project')))).toEqual(['db-fleet-ops', 'speaktext', 'forgesync']);
  await page.locator('[data-project="db-fleet-ops"]').getByRole('link', { name: '사례 읽기' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('MySQL 쿼리 지연 진단과 시점 복구 검증');
  await expect(page.getByRole('row', { name: /음수 주문 금액/ })).toContainText('1건');
  const prose = page.locator('.case-body .prose');
  await expect(prose).not.toContainText('**');
  await expect(prose.locator('strong')).toContainText(['차단 세션 분석', '차단 세션 SQL 이력', 'PRIMARY 구성 보기', '개선 전후 비교']);
  await expect(prose.locator('a[href*="github.com"]')).toHaveCount(0);
  await expect(prose.getByRole('heading', { name: '운영 콘솔을 활용한 쿼리 지연 원인 분석' })).toBeVisible();
});
test('approved PDF, fonts and project images load from the configured base', async ({ page, request }) => {
  const pdf = await request.get(`${base}resume.pdf`);
  expect(pdf.ok()).toBe(true);
  expect((await pdf.body()).subarray(0,5).toString()).toBe('%PDF-');
  await page.goto(base);
  expect(await page.evaluate(async()=>{await document.fonts.load('18px Pretendard');return document.fonts.check('18px Pretendard');})).toBe(true);
  for (const path of ['', 'projects/db-fleet-ops/', 'projects/forgesync/']) {
    await page.goto(`${base}${path}`);
    for (const image of await page.locator('main img:visible').all()) {
      await image.scrollIntoViewIfNeeded();
      await expect(image).toHaveJSProperty('complete', true);
      expect(await image.evaluate((el: HTMLImageElement)=>el.naturalWidth)).toBeGreaterThan(0);
    }
  }
});
test('project figure offers its full size approved image', async ({ page, request }) => {
  await page.goto(`${base}projects/forgesync/`);
  const link=page.getByRole('link',{name:'화면 크게 보기'}).first();
  await expect(link).toBeVisible();
  const url=await link.getAttribute('href');expect(url).toBeTruthy();
  const response=await request.get(url!);expect(response.ok()).toBe(true);expect(response.headers()['content-type']).toContain('image/');
});
