import { expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { BRAND } from "../src/config/brand";

export { BRAND };
export type RoleName = "Super Admin" | "Sales" | "Technical" | "Admin" | "Product Execution";
export const WIDTHS = [1440, 768, 390] as const;

export function watchConsole(page: Page) {
  const problems: string[] = [];
  page.on("console", (m) => {
    if ((m.type() === "error" || m.type() === "warning") && !/Download the React DevTools|Fast Refresh|\[HMR\]/.test(m.text())) problems.push(`${m.type()}: ${m.text()}`);
  });
  page.on("pageerror", (e) => problems.push(`pageerror: ${e.message}`));
  return problems;
}

/** Start from a clean demo, then sign in as a role from the login screen. */
export async function freshAs(page: Page, role: RoleName) {
  await page.goto("/login/");
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.getByRole("button", { name: role, exact: true }).click();
  await page.waitForURL(/dashboard/);
  await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();
}

/** Switch role with the top-bar switcher (the demo role switcher). */
export async function switchRole(page: Page, role: RoleName) {
  await page.getByRole("button", { name: /^Demo role/ }).first().click();
  await page.getByRole("menuitemradio", { name: role, exact: true }).click();
  await expect(page.getByRole("button", { name: `Demo role ${role}` }).first()).toBeVisible();
}

export async function noOverflow(page: Page) {
  const r = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: window.innerWidth }));
  expect(r.sw, `horizontal overflow: scrollWidth ${r.sw} > innerWidth ${r.iw}`).toBeLessThanOrEqual(r.iw);
}

export async function axeClean(page: Page, where: string) {
  const res = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  const bad = res.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
  expect(bad.map((v) => `${where}: ${v.id} (${v.nodes.length}) ${v.nodes[0]?.target}`), `axe on ${where}`).toEqual([]);
}

/** Screenshots at 3 widths, overflow check at each, and axe once. */
export async function inspectScreen(page: Page, module: string, name: string, opts: { axe?: boolean } = {}) {
  for (const w of WIDTHS) {
    await page.setViewportSize({ width: w, height: w === 390 ? 844 : 900 });
    await page.waitForTimeout(250);
    await page.screenshot({ path: `qa/${module}/${name}-${w}.png`, fullPage: false });
    await noOverflow(page);
  }
  await page.setViewportSize({ width: 1440, height: 900 });
  if (opts.axe !== false) await axeClean(page, name);
}

export async function unread(page: Page): Promise<number> {
  const el = page.getByTestId("unread-count");
  if (!(await el.count())) return 0;
  return Number((await el.first().innerText()).replace(/\D/g, "") || 0);
}

export async function openOrder(page: Page, id: string) {
  await page.goto(`/orders/detail/?id=${id}`);
  await expect(page.getByRole("heading", { level: 1, name: new RegExp(id) })).toBeVisible();
}

export const stateOf = (page: Page) =>
  page.evaluate(() => JSON.parse(localStorage.getItem("workflow-demo-state-v1") ?? "{}").state);

