import { test, expect } from "@playwright/test";

test("mobile menu, scroll thresholds and return to top", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const menu = page.getByRole("button", { name: "메뉴" });
  const links = page.locator("#menu");
  await expect(links).toBeHidden();
  await menu.click();
  await expect(links).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(links).toBeHidden();
  await menu.click();
  await links.getByText("기술", { exact: true }).click();
  await expect(links).toBeHidden();
  await expect(page).toHaveURL(/#skills$/);
  const top = page.getByRole("button", { name: "맨 위로" });
  await expect(top).toBeVisible();
  await top.click();
  await expect(top).toBeHidden();
  await expect(page.locator(".site-header")).not.toHaveClass(/scrolled/);
  await page.evaluate(() => scrollTo(0, 60));
  await expect(page.locator(".site-header")).toHaveClass(/scrolled/);
  await expect(top).toBeHidden();
  await page.evaluate(() => scrollTo(0, 300));
  await expect(top).toBeVisible();
});

test("project cases load without external data requests", async ({ page }) => {
  const requests = [];
  page.on("request", (request) => {
    if (["fetch", "xhr"].includes(request.resourceType())) requests.push(request.url());
  });
  await page.goto("/#cases");
  await expect(page.locator("#cases [data-project]")).toHaveCount(3);
  await expect(page.locator("#contact a[href='https://github.com/hsjni0110']")).toBeVisible();
  expect(requests).toEqual([]);
});

test("contact form checks required fields and email without sending", async ({ page }) => {
  await page.goto("/");
  const form = page.locator("#inquiry");
  const submit = form.getByRole("button");
  await submit.click();
  await expect(form.locator("[aria-invalid=true]")).toHaveCount(3);
  await form.getByLabel("이름").fill("테스트");
  await form.getByLabel("메시지").fill("첫 문의입니다.");
  await form.getByLabel("이메일").fill("a@b");
  await expect(page.locator("#email-error")).toContainText("이메일 주소");
  await form.getByLabel("이메일").fill("test@example.com");
  await expect(form.locator("[aria-invalid=true]")).toHaveCount(0);
  await submit.click();
  await expect(form.getByRole("status")).toHaveText("입력 확인이 완료되었습니다. 이메일은 발송되지 않았습니다.");
});
