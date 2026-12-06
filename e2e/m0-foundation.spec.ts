import { test, expect } from "@playwright/test";
import { BRAND, freshAs, inspectScreen, switchRole, watchConsole, stateOf, axeClean } from "./helpers";

test.describe("M0 foundation", () => {
  test("login screens: look, overflow, axe, no console problems", async ({ page }) => {
    const problems = watchConsole(page);
    for (const path of ["/login/", "/forgot-password/", "/reset-password/", "/deactivated/"]) {
      await page.goto(path);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await expect(page.getByTestId("proto-label")).toHaveText("Prototype: sample data");
      await inspectScreen(page, "m0", path.replace(/\//g, "") || "login");
    }
    expect(problems).toEqual([]);
  });

  test("brand comes from one place", async ({ page }) => {
    await page.goto("/login/");
    await expect(page.getByRole("heading", { level: 1 })).toContainText(BRAND.name);
    await expect(page).toHaveTitle(new RegExp(BRAND.name));
    await expect(page.getByText(BRAND.tagline).first()).toBeVisible();
  });

  test("each role gets its own menu and an app shell with working role switcher", async ({ page }) => {
    const problems = watchConsole(page);
    await freshAs(page, "Super Admin");
    const nav = page.getByRole("navigation", { name: "Main" });
    await expect(nav.getByRole("link", { name: "Users" })).toBeVisible();
    await expect(nav.getByRole("link", { name: "Reports" })).toBeVisible();

    await switchRole(page, "Sales");
    await expect(nav.getByRole("link", { name: "Customers" })).toBeVisible();
    await expect(nav.getByRole("link", { name: "Users" })).toHaveCount(0);
    await expect(nav.getByRole("link", { name: "Procurement" })).toHaveCount(0);

    await switchRole(page, "Product Execution");
    await expect(nav.getByRole("link", { name: "Procurement" })).toBeVisible();
    await expect(nav.getByRole("link", { name: "Customers" })).toHaveCount(0);

    await switchRole(page, "Technical");
    await expect(nav.getByRole("link", { name: "Site survey" })).toBeVisible();
    await switchRole(page, "Admin");
    await expect(nav.getByRole("link", { name: "Subsidy tracking" })).toBeVisible();
    expect(problems).toEqual([]);
  });

  test("access denied for a page outside the role", async ({ page }) => {
    await freshAs(page, "Sales");
    await page.goto("/access-denied/");
    await expect(page.getByRole("heading", { name: "Access denied" })).toBeVisible();
    await axeClean(page, "access-denied");
  });

  test("deactivated user cannot sign in", async ({ page }) => {
    await page.goto("/login/");
    await page.evaluate(() => localStorage.clear());
    await page.reload();
    await page.getByLabel("Email").fill(`ravi.teja@${BRAND.name.toLowerCase()}.example`);
    await page.getByLabel("Password").fill("demo1234");
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page).toHaveURL(/deactivated/);
    await expect(page.getByRole("heading", { name: /deactivated/i })).toBeVisible();
  });

  test("wrong password shows an error, right one signs in", async ({ page }) => {
    await page.goto("/login/");
    await page.evaluate(() => localStorage.clear());
    await page.reload();
    await page.getByLabel("Email").fill(`arjun.nair@${BRAND.name.toLowerCase()}.example`);
    await page.getByLabel("Password").fill("nope");
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page.locator("form [role=alert]")).toContainText("not right");
    await page.getByLabel("Password").fill("demo1234");
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page).toHaveURL(/dashboard/);
  });

  test("state survives a refresh and Reset demo data restores the seed", async ({ page }) => {
    await freshAs(page, "Sales");
    await page.reload();
    await expect(page.getByRole("button", { name: "Demo role Sales" }).first()).toBeVisible();
    // Change something in local state, then reset.
    await page.evaluate(() => {
      const k = "workflow-demo-state-v1";
      const s = JSON.parse(localStorage.getItem(k)!);
      s.state.orders = s.state.orders.slice(0, 3);
      localStorage.setItem(k, JSON.stringify(s));
    });
    await page.reload();
    expect((await stateOf(page)).orders).toHaveLength(3);
    await page.getByRole("button", { name: /^Profile:/ }).click();
    await page.getByRole("menuitem", { name: "Reset demo data" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Reset demo data" }).click();
    await expect.poll(async () => (await stateOf(page)).orders.length).toBe(30);
  });

  test("shell: mobile drawer opens, closes with Escape, targets are 44px", async ({ page }) => {
    await freshAs(page, "Admin");
    await page.setViewportSize({ width: 390, height: 844 });
    await page.getByRole("button", { name: "Open navigation" }).click();
    const dlg = page.getByRole("dialog", { name: "Navigation" });
    await expect(dlg).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(dlg).toBeHidden();
    const targets = [
      page.getByRole("button", { name: "Open navigation" }), page.getByRole("link", { name: /^Notifications/ }),
      page.getByRole("button", { name: "Help" }), page.getByRole("button", { name: /^Profile:/ }),
      page.getByRole("button", { name: /^Demo role/ }).last(),
    ];
    for (const t of targets) {
      const box = await t.boundingBox();
      expect(box!.width).toBeGreaterThanOrEqual(43.5);
      expect(box!.height).toBeGreaterThanOrEqual(43.5);
    }
  });

  test("shell screens at three widths (dashboard frame)", async ({ page }) => {
    await freshAs(page, "Super Admin");
    await inspectScreen(page, "m0", "shell");
  });
});
