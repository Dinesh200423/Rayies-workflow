import { test, expect, type Page } from "@playwright/test";
import { BRAND, freshAs, inspectScreen, openOrder, stateOf, switchRole, unread, watchConsole } from "./helpers";

const oid = (n: number) => `${BRAND.orderPrefix}-2026-${String(n).padStart(3, "0")}`;

async function fillForm(page: Page, name: string) {
  await page.getByLabel("Customer or company", { exact: true }).fill(name);
  await page.getByLabel("Contact person", { exact: true }).fill("Test Contact");
  await page.getByLabel("Phone", { exact: true }).fill("+91 98765 43210");
  await page.getByLabel("Email", { exact: true }).fill("test.contact@mail.example");
  await page.getByLabel("City", { exact: true }).fill("Pune");
  await page.getByLabel("Site address", { exact: true }).fill("12 Lake Road");
  await page.getByLabel("Requested capacity (kW)", { exact: true }).fill("12");
}

test.describe("M2 sales", () => {
  test("dashboard shows Sales KPIs and lists, and only Sales menu", async ({ page }) => {
    const problems = watchConsole(page);
    await freshAs(page, "Sales");
    await expect(page.getByText("Open enquiries")).toBeVisible();
    await expect(page.getByText("Awaiting customer approval")).toBeVisible();
    await expect(page.getByRole("heading", { name: "Enquiries to follow up" })).toBeVisible();
    await inspectScreen(page, "m2", "sales-dashboard");
    expect(problems).toEqual([]);
  });

  test("create enquiry: validation, then success with a new order ID", async ({ page }) => {
    const problems = watchConsole(page);
    await freshAs(page, "Sales");
    await page.goto("/sales/enquiries/new/");
    await page.getByRole("button", { name: "Create enquiry" }).click();
    await expect(page.getByText("Enter the customer or company name.")).toBeVisible();
    await expect(page.getByText("Enter a valid email address.")).toBeVisible();
    await inspectScreen(page, "m2", "new-enquiry");
    await fillForm(page, "Zenith Foods");
    await page.getByRole("button", { name: "Create enquiry" }).click();
    await expect(page.getByTestId("enquiry-done")).toContainText(oid(31));
    const s = await stateOf(page);
    const o = s.orders.find((x: { id: string }) => x.id === oid(31));
    expect(o.stage).toBe(1);
    expect(s.activity.some((a: { orderId: string; text: string }) => a.orderId === oid(31) && /enquiry/i.test(a.text))).toBe(true);
    expect(problems).toEqual([]);
  });

  test("create order from an enquiry and submit: Technical gets the task and a notification", async ({ page }) => {
    const problems = watchConsole(page);
    await freshAs(page, "Sales");
    await page.goto("/sales/orders/new/?enquiry=" + oid(29));
    await expect(page.getByLabel("Customer or company", { exact: true })).toHaveValue("Deshmukh Home");
    const before = (await stateOf(page)).notifications.filter((n: { toRole: string; read: boolean }) => n.toRole === "technical" && !n.read).length;
    await inspectScreen(page, "m2", "new-order");
    await page.getByRole("button", { name: "Create and submit to Technical" }).click();
    await expect(page).toHaveURL(/orders\/detail/);
    await expect(page.getByTestId("current-stage")).toHaveText("3. Site Survey");
    await expect(page.getByTestId("pending-dept")).toHaveText("Technical");
    await expect(page.getByTestId("order-tasks")).toContainText("site survey");
    const s = await stateOf(page);
    expect(s.notifications.filter((n: { toRole: string; read: boolean }) => n.toRole === "technical" && !n.read).length).toBe(before + 1);
    expect(s.tasks.some((t: { orderId: string; department: string; stage: number }) => t.orderId === oid(29) && t.department === "Technical" && t.stage === 3)).toBe(true);
    await page.getByRole("tab", { name: "Activity History" }).click();
    const rows = page.getByTestId("timeline").locator("li");
    await expect(rows.first()).toContainText("Moved to Site Survey");
    await expect(page.getByTestId("timeline")).toContainText("Completed Customer Enquiry");
    await switchRole(page, "Technical");
    expect(await unread(page)).toBe(before + 1);
    expect(problems).toEqual([]);
  });

  test("a brand-new order can be saved as a draft, then submitted from its page", async ({ page }) => {
    await freshAs(page, "Sales");
    await page.goto("/sales/orders/new/");
    await fillForm(page, "Draft Dynamics");
    await page.getByRole("button", { name: "Save as draft" }).click();
    await expect(page).toHaveURL(/orders\/detail/);
    await expect(page.getByTestId("current-stage")).toHaveText("2. Order Creation");
    await page.getByTestId("order-actions").getByRole("button", { name: "Mark completed" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Mark completed" }).click();
    await expect(page.getByTestId("current-stage")).toHaveText("3. Site Survey");
  });

  test("customers: search, add, duplicate blocked", async ({ page }) => {
    await freshAs(page, "Sales");
    await page.goto("/sales/customers/");
    await expect(page.getByTestId("customer-row")).toHaveCount(10);
    await page.getByLabel("Search").last().fill("kochi");
    const n = await page.getByTestId("customer-row").count();
    expect(n).toBeGreaterThan(0);
    expect(n).toBeLessThan(10);
    await page.getByLabel("Search").last().fill("");
    await inspectScreen(page, "m2", "customers");
    await page.getByRole("button", { name: "Add customer" }).click();
    const dlg = page.getByRole("dialog");
    await dlg.getByRole("button", { name: "Add customer" }).click();
    await expect(dlg.getByText("Enter the customer name.")).toBeVisible();
    await dlg.getByLabel("Customer or company").fill("Mehta Residence");
    await dlg.getByLabel("Contact person").fill("X Y");
    await dlg.getByLabel("Phone").fill("+91 90000 00000");
    await dlg.getByLabel("Email").fill("x@y.example");
    await dlg.getByLabel("City").fill("Pune");
    await dlg.getByRole("button", { name: "Add customer" }).click();
    await expect(dlg.getByText("already exists")).toBeVisible();
    await dlg.getByLabel("Customer or company").fill("Brand New Customer");
    await dlg.getByRole("button", { name: "Add customer" }).click();
    await expect(dlg).toBeHidden();
    await page.getByLabel("Search").last().fill("brand new");
    await expect(page.getByTestId("customer-row")).toHaveCount(1);
  });

  test("proposal review: comment, send back needs remarks, customer approval creates the Admin task", async ({ page }) => {
    const problems = watchConsole(page);
    await freshAs(page, "Sales");
    await page.goto(`/sales/proposals/?order=${oid(20)}`); // stage 6
    await expect(page.getByTestId("ws-stage")).toContainText("6. Customer Approval");
    await expect(page.getByRole("heading", { name: "Techno-commercial proposal" })).toBeVisible();
    await page.getByLabel("Add an internal comment").fill("Customer asked about warranty on inverter");
    await page.getByRole("button", { name: "Post comment" }).click();
    await expect(page.getByTestId("comments")).toContainText("warranty on inverter");
    await inspectScreen(page, "m2", "proposal-review");

    // Send back without remarks is blocked
    const acts = page.getByTestId("order-actions");
    await acts.getByRole("button", { name: "Request revision" }).click();
    await expect(page.getByRole("dialog").getByRole("button", { name: "Request revision" })).toBeDisabled();
    await page.keyboard.press("Escape");

    // Approve = record customer approval -> Admin task + notification
    const before = (await stateOf(page)).notifications.filter((n: { toRole: string; read: boolean }) => n.toRole === "admin" && !n.read).length;
    await acts.getByRole("button", { name: "Approve", exact: true }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Approve" }).click();
    await openOrder(page, oid(20));
    await expect(page.getByTestId("current-stage")).toHaveText("7. Work Order Creation");
    const s = await stateOf(page);
    expect(s.tasks.some((t: { orderId: string; department: string; title: string; status: string }) => t.orderId === oid(20) && t.department === "Admin" && /work order/i.test(t.title) && t.status !== "Completed")).toBe(true);
    expect(s.notifications.filter((n: { toRole: string; read: boolean }) => n.toRole === "admin" && !n.read).length).toBe(before + 1);
    expect(s.orders.find((o: { id: string }) => o.id === oid(20)).proposal.status).toBe("Approved");
    await switchRole(page, "Admin");
    expect(await unread(page)).toBe(before + 1);
    expect(problems).toEqual([]);
  });

  test("permissions: other roles cannot open Sales pages", async ({ page }) => {
    await freshAs(page, "Technical");
    for (const path of ["/sales/customers/", "/sales/enquiries/new/", "/sales/orders/new/", "/sales/proposals/"]) {
      await page.goto(path);
      await expect(page.getByRole("heading", { name: "Access denied" })).toBeVisible();
    }
    await switchRole(page, "Product Execution");
    await page.goto("/sales/customers/");
    await expect(page.getByRole("heading", { name: "Access denied" })).toBeVisible();
    await switchRole(page, "Sales");
    await page.goto("/sales/customers/");
    await expect(page.getByRole("heading", { name: "Customers" })).toBeVisible();
  });

  test("state: created enquiry survives refresh; reset removes it", async ({ page }) => {
    await freshAs(page, "Sales");
    await page.goto("/sales/enquiries/new/");
    await fillForm(page, "Persist Co");
    await page.getByRole("button", { name: "Create enquiry" }).click();
    await expect(page.getByTestId("enquiry-done")).toBeVisible();
    await page.reload();
    const base = 30;
    expect((await stateOf(page)).orders).toHaveLength(base + 1);
    await page.getByRole("button", { name: /^Profile:/ }).click();
    await page.getByRole("menuitem", { name: "Reset demo data" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Reset demo data" }).click();
    await expect.poll(async () => (await stateOf(page)).orders.length).toBe(30);
  });
});
