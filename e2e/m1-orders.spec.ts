import { test, expect, type Page } from "@playwright/test";
import { BRAND, freshAs, inspectScreen, openOrder, stateOf, switchRole, unread, watchConsole, axeClean, noOverflow } from "./helpers";

const id = (n: number) => `${BRAND.orderPrefix}-2026-${String(n).padStart(3, "0")}`;
const actionButton = (page: Page, name: string) => page.getByTestId("order-actions").getByRole("button", { name, exact: true });

test.describe("M1 orders", () => {
  test("list: filters, sort, pagination, empty state", async ({ page }) => {
    const problems = watchConsole(page);
    await freshAs(page, "Super Admin");
    await page.goto("/orders/");
    await expect(page.getByTestId("order-row")).toHaveCount(10);
    await expect(page.getByText("Showing 1–10 of 30")).toBeVisible();
    await page.getByRole("button", { name: "Next page" }).click();
    await expect(page.getByText("Showing 11–20 of 30")).toBeVisible();

    // Sort by capacity ascending
    await page.getByRole("button", { name: "Capacity" }).click();
    await expect(page.getByRole("columnheader", { name: /Capacity/ })).toHaveAttribute("aria-sort", "ascending");
    await expect(page.getByTestId("order-row").first()).toContainText("4 kW");
    await page.getByRole("button", { name: "Capacity" }).click();
    await expect(page.getByTestId("order-row").first()).toContainText("60 kW");

    // Filters
    await page.getByLabel("Department").selectOption("Product Execution");
    const n = await page.getByTestId("order-row").count();
    expect(n).toBeGreaterThan(3);
    for (const r of await page.getByTestId("order-row").all()) await expect(r).toContainText("Product Execution");
    await page.getByLabel("Department").selectOption("");
    await page.getByLabel("Stage").selectOption("10");
    await expect(page.getByTestId("order-row")).toHaveCount(3);
    await page.getByLabel("Stage").selectOption("");
    await page.getByLabel("Priority").selectOption("Urgent");
    for (const r of await page.getByTestId("order-row").all()) await expect(r).toContainText("Urgent");
    await page.getByLabel("Priority").selectOption("");
    await page.getByLabel("Status").selectOption("Closed");
    await expect(page.getByTestId("order-row")).toHaveCount(2);
    await page.getByLabel("Status").selectOption("");
    await page.getByLabel("Created from").fill("2026-06-01");
    const recent = await page.getByTestId("order-row").count();
    expect(recent).toBeGreaterThan(0);
    expect(recent).toBeLessThan(30);
    await page.getByLabel("Search", { exact: true }).fill("zzzz-nothing");
    await expect(page.getByText("No orders match these filters")).toBeVisible();
    await page.getByRole("button", { name: "Clear filters" }).first().click();
    await expect(page.getByText("Showing 1–10 of 30")).toBeVisible();

    await inspectScreen(page, "m1", "orders-list");
    expect(problems).toEqual([]);
  });

  test("sample orders exist exactly: 10 kW industrial at feasibility, 15 kW residential at documentation, 25 kW factory at procurement", async ({ page }) => {
    await freshAs(page, "Super Admin");
    const s = await stateOf(page);
    const has = (kw: number, type: string, stage: number) => s.orders.some((o: { capacityKw: number; siteType: string; stage: number }) => o.capacityKw === kw && o.siteType === type && o.stage === stage);
    expect(has(10, "Industrial", 4)).toBe(true);
    expect(has(15, "Residential", 8)).toBe(true);
    expect(has(25, "Industrial", 10)).toBe(true);
  });

  test("detail: 18-stage tracker, ten tabs with real data, timeline", async ({ page }) => {
    const problems = watchConsole(page);
    await freshAs(page, "Super Admin");
    await openOrder(page, id(13)); // 25 kW at procurement
    await expect(page.getByTestId("current-stage")).toHaveText("10. Procurement");
    await expect(page.getByTestId("pending-dept")).toHaveText("Product Execution");
    await expect(page.getByTestId("progress-pct")).toHaveText("50%");
    await expect(page.locator('[data-stage][data-state="done"]')).toHaveCount(9);
    await expect(page.locator('[data-stage][data-state="current"]')).toHaveCount(1);
    await expect(page.locator('[data-stage][data-state="upcoming"]')).toHaveCount(8);
    const tabs = ["Overview", "Customer", "Technical Assessment", "Proposal and Approval", "Documentation", "Procurement", "Installation", "Inspection and Commissioning", "Handover", "Activity History"];
    for (const t of tabs) await expect(page.getByRole("tab", { name: t })).toBeVisible();
    await expect(page.getByTestId("order-tasks")).toContainText("Procure materials");
    await page.getByRole("tab", { name: "Customer" }).click();
    await expect(page.getByText("Contact person")).toBeVisible();
    await page.getByRole("tab", { name: "Documentation" }).click();
    await expect(page.getByRole("cell", { name: "Identity proof" })).toBeVisible();
    await page.getByRole("tab", { name: "Procurement" }).click();
    await expect(page.getByRole("heading", { name: "Material requirement" })).toBeVisible();
    await page.getByRole("tab", { name: "Activity History" }).click();
    await expect(page.getByTestId("timeline").locator("li").first()).toBeVisible();
    expect(await page.getByTestId("timeline").locator("li").count()).toBeGreaterThan(10);
    await inspectScreen(page, "m1", "order-detail");
    expect(problems).toEqual([]);
  });

  test("handoff: Sales submits order, Technical gets a task and a notification, history records it", async ({ page }) => {
    await freshAs(page, "Sales");
    await openOrder(page, id(28)); // stage 2, Order creation
    await expect(page.getByTestId("current-stage")).toHaveText("2. Order Creation");
    const techBefore = (await stateOf(page)).notifications.filter((n: { toRole: string; read: boolean }) => n.toRole === "technical" && !n.read).length;
    await actionButton(page, "Mark completed").click();
    await page.getByRole("dialog").getByRole("button", { name: "Mark completed" }).click();
    await expect(page.getByTestId("current-stage")).toHaveText("3. Site Survey");
    await expect(page.getByTestId("pending-dept")).toHaveText("Technical");
    await expect(page.getByTestId("progress-pct")).toHaveText("11%");
    await expect(page.getByTestId("order-tasks")).toContainText("site survey");
    // history
    await page.getByRole("tab", { name: "Activity History" }).click();
    const first = page.getByTestId("timeline").locator("li").first();
    await expect(first).toContainText("Moved to Site Survey");
    await expect(first).toContainText("Arjun Nair");
    await expect(first).toContainText(/15 Jun 2026, 09:\d\d/);
    // Technical notified
    await switchRole(page, "Technical");
    const s = await stateOf(page);
    const after = s.notifications.filter((n: { toRole: string; read: boolean }) => n.toRole === "technical" && !n.read).length;
    expect(after).toBe(techBefore + 1);
    expect(s.tasks.some((t: { orderId: string; stage: number; department: string }) => t.orderId === id(28) && t.stage === 3 && t.department === "Technical")).toBe(true);
    const badge = await unread(page);
    expect(badge).toBe(after);
  });

  test("permissions: wrong role gets no actions, cannot skip; Super Admin skip needs a reason", async ({ page }) => {
    await freshAs(page, "Sales");
    await openOrder(page, id(27)); // stage 3 belongs to Technical
    await expect(page.getByTestId("no-actions")).toContainText("belongs to Technical");
    await expect(page.getByRole("button", { name: "Skip a stage" })).toHaveCount(0);
    await switchRole(page, "Product Execution");
    await expect(page.getByRole("heading", { name: "Access denied" })).toBeVisible(); // not yet open to Product Execution
    await switchRole(page, "Technical");
    await expect(actionButton(page, "Mark completed")).toBeVisible();
    await switchRole(page, "Super Admin");
    await actionButton(page, "Skip a stage").click();
    const dlg = page.getByRole("dialog");
    const confirm = dlg.getByRole("button", { name: "Skip a stage (override)" });
    await expect(confirm).toBeDisabled();
    await dlg.getByLabel("Move to stage").selectOption("6");
    await dlg.getByLabel(/Override reason/).fill("Customer pre-approved over the phone");
    await expect(confirm).toBeEnabled();
    await confirm.click();
    await expect(page.getByTestId("current-stage")).toHaveText("6. Customer Approval");
    await page.getByRole("tab", { name: "Activity History" }).click();
    await expect(page.getByTestId("timeline").locator("li").first()).toContainText("Customer pre-approved over the phone");
  });

  test("Super Admin completing a stage must give a reason", async ({ page }) => {
    await freshAs(page, "Super Admin");
    await openOrder(page, id(26));
    await actionButton(page, "Mark completed").click();
    const dlg = page.getByRole("dialog");
    await expect(dlg.getByRole("button", { name: "Mark completed" })).toBeDisabled();
    await dlg.getByLabel(/Override reason/).fill("Lead engineer is on leave");
    await dlg.getByRole("button", { name: "Mark completed" }).click();
    await expect(page.getByTestId("current-stage")).toHaveText("4. Feasibility");
  });

  test("rejection: revision and reject fail without remarks and succeed with them", async ({ page }) => {
    await freshAs(page, "Sales");
    await openOrder(page, id(20)); // stage 6
    await actionButton(page, "Request revision").click();
    let dlg = page.getByRole("dialog");
    const go = dlg.getByRole("button", { name: "Request revision" });
    await expect(go).toBeDisabled();
    await dlg.getByLabel(/Remarks/).fill("ab");
    await expect(go).toBeDisabled();
    await dlg.getByLabel(/Remarks/).fill("Customer wants a battery option");
    await expect(go).toBeEnabled();
    await go.click();
    await expect(page.getByTestId("current-stage")).toHaveText("5. System Design and Proposal");
    await expect(page.getByTestId("pending-dept")).toHaveText("Technical");
    // Technical was notified with the remarks and got a revision task
    const s = await stateOf(page);
    expect(s.notifications.some((n: { toRole: string; body: string; orderId: string }) => n.toRole === "technical" && n.orderId === id(20) && n.body.includes("battery"))).toBe(true);
    expect(s.tasks.some((t: { orderId: string; status: string }) => t.orderId === id(20) && t.status === "Revision Required")).toBe(true);
    // Reject at another stage-6 order
    await openOrder(page, id(21));
    await actionButton(page, "Reject").click();
    dlg = page.getByRole("dialog");
    await expect(dlg.getByRole("button", { name: "Reject" })).toBeDisabled();
    await page.keyboard.press("Escape");
    await expect(dlg).toBeHidden();
    await actionButton(page, "Reject").click();
    await page.getByRole("dialog").getByLabel(/Remarks/).fill("Customer cancelled the quote");
    await page.getByRole("dialog").getByRole("button", { name: "Reject" }).click();
    await expect(page.getByTestId("current-stage")).toHaveText("5. System Design and Proposal");
  });

  test("gate: Admin cannot complete documentation until every document is verified", async ({ page }) => {
    await freshAs(page, "Admin");
    await openOrder(page, id(17)); // stage 8, documents mixed
    await expect(page.getByTestId("gate-message")).toContainText("not verified");
    await expect(actionButton(page, "Mark completed")).toBeDisabled();
  });

  test("state: refresh keeps progress, reset brings the seed back", async ({ page }) => {
    await freshAs(page, "Sales");
    await openOrder(page, id(28));
    await actionButton(page, "Mark completed").click();
    await page.getByRole("dialog").getByRole("button", { name: "Mark completed" }).click();
    await expect(page.getByTestId("current-stage")).toHaveText("3. Site Survey");
    await page.reload();
    await expect(page.getByTestId("current-stage")).toHaveText("3. Site Survey");
    await page.getByRole("button", { name: /^Profile:/ }).click();
    await page.getByRole("menuitem", { name: "Reset demo data" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Reset demo data" }).click();
    await expect(page.getByTestId("current-stage")).toHaveText("2. Order Creation");
  });

  test("PE only sees orders open to it; unknown order shows a friendly message", async ({ page }) => {
    await freshAs(page, "Product Execution");
    await page.goto("/orders/");
    await expect(page.getByTestId("order-row").first()).toBeVisible();
    const rows = await page.getByTestId("order-row").count();
    const total = (await page.getByText(/Showing 1–\d+ of (\d+)/).innerText()).match(/of (\d+)/)![1];
    expect(Number(total)).toBeLessThan(30);
    expect(rows).toBeGreaterThan(0);
    await page.goto("/orders/detail/?id=NOPE-1");
    await expect(page.getByText("We could not find that order")).toBeVisible();
  });

  test("keyboard and touch: focus visible, dialog closes with Escape, 44px targets on mobile", async ({ page }) => {
    await freshAs(page, "Sales");
    await openOrder(page, id(28));
    await page.keyboard.press("Tab");
    await page.keyboard.press("Tab");
    const outline = await page.evaluate(() => { const e = document.activeElement as HTMLElement; const cs = getComputedStyle(e); return { w: cs.outlineWidth, st: cs.outlineStyle, tag: e.tagName }; });
    expect(outline.st).not.toBe("none");
    await actionButton(page, "Mark completed").focus();
    await page.keyboard.press("Enter");
    const dlg = page.getByRole("dialog");
    await expect(dlg).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(dlg).toBeHidden();
    await page.setViewportSize({ width: 390, height: 844 });
    for (const loc of [actionButton(page, "Mark completed"), actionButton(page, "Reject"), page.getByRole("tab", { name: "Overview" })]) {
      const b = await loc.boundingBox();
      expect(b!.height).toBeGreaterThanOrEqual(43.5);
    }
    await noOverflow(page);
    await axeClean(page, "order-detail-mobile");
  });
});
