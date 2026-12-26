import { test, expect } from "@playwright/test";

const api = "https://api.github.com/users/hsjni0110/repos*";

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

test("GitHub loading, failure, retry, safe cards and empty list", async ({ page }) => {
  let respond;
  const pending = new Promise((resolve) => {
    respond = resolve;
  });
  let calls = 0;
  await page.route(api, async (route) => {
    calls++;
    if (calls === 1) {
      await pending;
      return route.fulfill({ status: 403 });
    }
    return route.fulfill({
      json:
        calls === 2
          ? [
              { name: "test", description: "<img src=x>", language: "Java" },
              { name: "fork", fork: true },
            ]
          : [],
    });
  });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await expect(page.locator("#cases [data-project]")).toHaveCount(3);
  expect(calls).toBe(0);
  await page.locator('#menu a[href="/#repositories"]').click();
  const list = page.locator("#repos");
  await expect(list).toContainText("로딩 중");
  respond();
  await expect(list).toContainText("프로젝트를 불러올 수 없습니다");
  await list.getByRole("button", { name: "재시도" }).click();
  await expect(list.locator("article")).toHaveCount(1);
  await expect(list).toContainText("<img src=x>");
  await expect(list.locator("img")).toHaveCount(0);
  await expect(list.locator("a")).toHaveAttribute("href", "https://github.com/hsjni0110/test");
  await page.locator("#repositories").scrollIntoViewIfNeeded();
  expect(calls).toBe(2);
  await page.reload();
  await expect(list).toContainText("표시할 프로젝트가 없습니다");
});

test("language filters use the loaded list before the six-card limit", async ({ page }) => {
  let calls = 0;
  await page.route(api, (route) => {
    calls++;
    return route.fulfill({ json: [
      ...Array.from({ length: 6 }, (_, i) => ({ name: `java-${i}`, language: "Java" })),
      { name: "python-demo", language: "Python" },
      { name: "docs", language: null },
      { name: "fork", language: "Ruby", fork: true },
    ] });
  });
  await page.setViewportSize({ width: 360, height: 800 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/#repositories");
  const filters = page.getByRole("group", { name: "프로젝트 언어" });
  const cards = page.locator("#repos article a");
  await expect(filters.getByRole("button")).toHaveText(["전체", "Java", "Python", "기타"]);
  await expect(cards).toHaveCount(6);
  const python = filters.getByRole("button", { name: "Python" });
  await python.click();
  await expect(python).toHaveAttribute("aria-pressed", "true");
  await expect(cards).toHaveText(["python-demo"]);
  await filters.getByText("기타").click();
  await expect(cards).toHaveText(["docs"]);
  await filters.getByText("전체").click();
  await expect(cards).toHaveCount(6);
  await expect(python).toHaveAttribute("aria-pressed", "false");
  expect(calls).toBe(1);
});

test("contact form checks required fields and email without sending", async ({ page }) => {
  await page.goto("/");
  const form = page.locator("#inquiry");
  const submit = form.getByRole("button");
  await expect(form.getByRole("status")).toBeEmpty();
  await submit.click();
  await expect(form.locator("[aria-invalid=true]")).toHaveCount(3);
  await form.getByLabel("이름").fill("테스트");
  await form.getByLabel("메시지").fill("첫 문의입니다.");
  await form.getByLabel("이메일").fill("a@b");
  await expect(page.locator("#email-error")).toContainText("이메일 주소");
  await form.getByLabel("이메일").fill("test@example.com");
  await expect(form.locator("[aria-invalid=true]")).toHaveCount(0);
  await submit.click();
  await expect(form.getByRole("status")).toHaveText("입력 확인이 완료되었습니다.");
  await form.getByLabel("이름").fill("수정");
  await expect(form.getByRole("status")).toBeEmpty();
});
