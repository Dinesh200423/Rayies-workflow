import { test, expect, type Page } from "@playwright/test";
import { BRAND, freshAs, inspectScreen, stateOf, switchRole, unread, watchConsole } from "./helpers";

const oid = (n: number) => `${BRAND.orderPrefix}-2026-${String(n).padStart(3, "0")}`;
const acts = (p: Page) => p.getByTestId("order-actions");
type S = {
  tasks: { orderId: string; stage: number; department: string; status: string; title: string }[];
  notifications: { toRole: string; read: boolean; orderId: string | null; body: string }[];
  orders: { id: string; stage: number; status: string; procurement: { status: string; poRef: string; supplier: string; materials: unknown[] }; installation: { progress: number; team: string; photos: string[]; status: string }; quality: { status: string; reworkNotes: string }; materialInspection: { status: string } }[];
  activity: { orderId: string; text: string; actorName: string; remarks?: string }[];
};
const unreadFor = (s: S, role: string) => s.notifications.filter((n) => n.toRole === role && !n.read).length;
const find = (s: S, n: number) => s.orders.find((o) => o.id === oid(n))!;

test.describe("M5 product execution", () => {
  test("dashboard", async ({ page }) => {
    const problems = watchConsole(page);
    await freshAs(page, "Product Execution");
    await expect(page.getByText("Material inspection", { exact: true }).first()).toBeVisible();
    await inspectScreen(page, "m5", "execution-dashboard");
    expect(problems).toEqual([]);
  });

  test("material requirement: add, edit, remove and save a line", async ({ page }) => {
    const problems = watchConsole(page);
    await freshAs(page, "Product Execution");
    await page.goto(`/execution/materials/?order=${oid(13)}`);
    await expect(page.getByTestId("material-lines").locator("li").first()).toBeVisible();
    const before = await page.getByTestId("material-lines").locator("li").count();
    await page.getByRole("button", { name: "Add a line" }).click();
    await page.getByLabel(`Item name, line ${before + 1}`).fill("Lightning arrestor");
    await inspectScreen(page, "m5", "materials");
    await page.getByRole("button", { name: "Save material list" }).click();
    const s = (await stateOf(page)) as S;
    expect(find(s, 13).procurement.materials).toHaveLength(before + 1);
    await page.reload();
    await expect(page.getByRole("button", { name: `Remove line ${before + 1}` })).toBeVisible();
    expect(await page.getByTestId("material-lines").locator("li").count()).toBe(before + 1);
    await page.getByRole("button", { name: `Remove line ${before + 1}` }).click();
    await page.getByRole("button", { name: "Save material list" }).click();
    expect(find((await stateOf(page)) as S, 13).procurement.materials).toHaveLength(before);
    expect(problems).toEqual([]);
  });

  test("procurement: gate until delivered, PO details required, completing creates the inspection task", async ({ page }) => {
    const problems = watchConsole(page);
    await freshAs(page, "Product Execution");
    await page.goto(`/execution/procurement/?order=${oid(13)}`); // 25 kW factory, stage 10
    await expect(page.getByTestId("ws-stage")).toContainText("10. Procurement");
    await expect(page.getByTestId("gate-message")).toContainText("Delivered");
    await expect(acts(page).getByRole("button", { name: "Complete procurement" })).toBeDisabled();
    await page.getByLabel("PO reference").fill("");
    await page.getByLabel("Status").selectOption("Delivered");
    await expect(page.getByText("Add the supplier and PO reference")).toBeVisible();
    await expect(page.getByRole("button", { name: "Save procurement" })).toBeDisabled();
    await page.getByLabel("Supplier").fill("Helios Components");
    await page.getByLabel("PO reference").fill("PO-2026-444");
    await inspectScreen(page, "m5", "procurement");
    await page.getByRole("button", { name: "Save procurement" }).click();
    await expect(page.getByTestId("gate-message")).toHaveCount(0);
    await acts(page).getByRole("button", { name: "Complete procurement" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Complete procurement" }).click();
    await expect(page.getByTestId("ws-stage")).toContainText("11. Material Inspection");
    const s = (await stateOf(page)) as S;
    expect(s.tasks.some((t) => t.orderId === oid(13) && t.stage === 11 && t.department === "Product Execution" && t.status !== "Completed")).toBe(true);
    expect(s.activity.some((a) => a.orderId === oid(13) && /Completed Procurement/.test(a.text) && a.actorName === "Suresh Kulkarni")).toBe(true);
    expect(problems).toEqual([]);
  });

  test("inspection then installation: handoffs create installation tasks, then QC and commissioning tasks", async ({ page }) => {
    const problems = watchConsole(page);
    await freshAs(page, "Product Execution");
    await page.goto(`/execution/inspection/?order=${oid(11)}`); // stage 11
    await expect(page.getByTestId("gate-message")).toContainText("inspection");
    for (const l of ["Quantity matches the purchase order", "Panels free of damage", "Inverter serial numbers recorded", "Mounting structure checked", "Cables and connectors checked"]) await page.getByRole("checkbox", { name: l }).check();
    await inspectScreen(page, "m5", "inspection");
    await page.getByRole("button", { name: "Save inspection" }).click();
    await acts(page).getByRole("button", { name: "Pass inspection" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Pass inspection" }).click();
    await expect(page.getByTestId("ws-stage")).toContainText("12. Installation");
    let s = (await stateOf(page)) as S;
    expect(s.tasks.filter((t) => t.orderId === oid(11) && t.stage === 12 && t.status !== "Completed").length).toBe(2);

    // Installation
    await page.goto(`/execution/installation/?order=${oid(11)}`);
    await page.getByLabel("Installation team").selectOption("Manoj Patil");
    await page.getByLabel("Start date").fill("2026-06-16");
    await page.getByLabel("End date").fill("2026-06-10");
    await expect(page.getByText("The end date is before the start date.")).toBeVisible();
    await expect(page.getByRole("button", { name: "Save installation" })).toBeDisabled();
    await page.getByLabel("End date").fill("2026-06-20");
    await page.getByLabel(/^Progress/).fill("60");
    await page.getByLabel("Installation photos").setInputFiles([{ name: "day1.jpg", mimeType: "image/jpeg", buffer: Buffer.from("a") }]);
    await expect(page.getByTestId("in-photos-names")).toContainText("day1.jpg");
    await page.getByRole("button", { name: "Save installation" }).click();
    await expect(page.getByTestId("gate-message")).toContainText("installation checklist");
    for (const l of ["Mounting structure fixed", "Panels placed and clamped", "DC wiring done", "Inverter and AC wiring done", "Earthing and lightning arrestor fitted"]) await page.getByRole("checkbox", { name: l }).check();
    await page.getByLabel(/^Progress/).fill("100");
    await inspectScreen(page, "m5", "installation");
    await page.getByRole("button", { name: "Save installation" }).click();
    s = (await stateOf(page)) as S;
    expect(find(s, 11).installation.progress).toBe(100);
    expect(find(s, 11).installation.team).toBe("Manoj Patil");
    await page.reload();
    await expect(page.getByLabel("Installation team")).toHaveValue("Manoj Patil");

    const before = s;
    await acts(page).getByRole("button", { name: "Complete installation" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Complete installation" }).click();
    await expect(page.getByTestId("ws-stage")).toContainText("13. Quality Control");
    s = (await stateOf(page)) as S;
    expect(s.tasks.some((t) => t.orderId === oid(11) && t.stage === 13 && t.department === "Product Execution" && t.status !== "Completed")).toBe(true);
    expect(s.tasks.some((t) => t.orderId === oid(11) && t.stage === 14 && t.department === "Technical" && /commissioning/i.test(t.title) && t.status !== "Completed")).toBe(true);
    expect(unreadFor(s, "technical")).toBe(unreadFor(before, "technical") + 1);
    await switchRole(page, "Technical");
    expect(await unread(page)).toBe(unreadFor(s, "technical"));
    expect(problems).toEqual([]);
  });

  test("quality control: pass hands over to commissioning", async ({ page }) => {
    const problems = watchConsole(page);
    await freshAs(page, "Product Execution");
    await page.goto(`/execution/quality/?order=${oid(8)}`); // stage 13
    await expect(page.getByTestId("gate-message")).toContainText("Quality control has not passed");
    for (const l of ["Panel alignment and tilt", "Wiring and terminations", "Earthing resistance", "Inverter configuration", "Site cleanliness"]) await page.getByRole("checkbox", { name: l }).check();
    await inspectScreen(page, "m5", "quality");
    const before = (await stateOf(page)) as S;
    await page.getByRole("button", { name: "Save and mark as passed" }).click();
    expect(find((await stateOf(page)) as S, 8).quality.status).toBe("Passed");
    await acts(page).getByRole("button", { name: "Pass quality check" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Pass quality check" }).click();
    await expect(page.getByTestId("ws-stage")).toContainText("14. Testing and Commissioning");
    const after = (await stateOf(page)) as S;
    expect(after.tasks.some((t) => t.orderId === oid(8) && t.stage === 14 && t.department === "Technical" && /commission/i.test(t.title) && t.status !== "Completed")).toBe(true);
    expect(unreadFor(after, "technical")).toBe(unreadFor(before, "technical") + 1);
    expect(problems).toEqual([]);
  });

  test("rework: sending back needs remarks, reopens installation and notifies", async ({ page }) => {
    await freshAs(page, "Product Execution");
    await page.goto(`/execution/quality/?order=${oid(8)}`);
    await acts(page).getByRole("button", { name: "Send back for rework" }).click();
    const go = page.getByRole("dialog").getByRole("button", { name: "Send back for rework" });
    await expect(go).toBeDisabled();
    await page.getByRole("dialog").getByLabel(/Remarks/).fill("Two panels are misaligned");
    await go.click();
    await expect(page.getByTestId("ws-stage")).toContainText("12. Installation");
    const s = (await stateOf(page)) as S;
    expect(find(s, 8).quality.status).toBe("Rework required");
    expect(find(s, 8).quality.reworkNotes).toBe("Two panels are misaligned");
    expect(find(s, 8).installation.progress).toBeLessThanOrEqual(90);
    expect(s.tasks.some((t) => t.orderId === oid(8) && t.status === "Revision Required" && t.department === "Product Execution")).toBe(true);
    await page.goto(`/execution/quality/?order=${oid(8)}`);
    await expect(page.getByTestId("rework-note")).toContainText("misaligned");
  });

  test("permissions: other roles cannot open execution pages, and PE cannot open other departments", async ({ page }) => {
    await freshAs(page, "Sales");
    for (const p of ["/execution/materials/", "/execution/procurement/", "/execution/inspection/", "/execution/installation/", "/execution/quality/"]) {
      await page.goto(p);
      await expect(page.getByRole("heading", { name: "Access denied" })).toBeVisible();
    }
    await switchRole(page, "Technical");
    await page.goto("/execution/procurement/");
    await expect(page.getByRole("heading", { name: "Access denied" })).toBeVisible();
    await switchRole(page, "Admin");
    await page.goto("/execution/installation/");
    await expect(page.getByRole("heading", { name: "Access denied" })).toBeVisible();
    await switchRole(page, "Product Execution");
    for (const p of ["/sales/customers/", "/technical/survey/", "/admin/documents/"]) {
      await page.goto(p);
      await expect(page.getByRole("heading", { name: "Access denied" })).toBeVisible();
    }
  });

  test("state: procurement edits survive refresh and reset restores them", async ({ page }) => {
    await freshAs(page, "Product Execution");
    await page.goto(`/execution/procurement/?order=${oid(13)}`);
    await page.getByLabel("Supplier").fill("Temporary Supplier Ltd");
    await page.getByRole("button", { name: "Save procurement" }).click();
    await page.reload();
    await expect(page.getByLabel("Supplier")).toHaveValue("Temporary Supplier Ltd");
    await page.getByRole("button", { name: /^Profile:/ }).click();
    await page.getByRole("menuitem", { name: "Reset demo data" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Reset demo data" }).click();
    await expect(page.getByLabel("Supplier")).not.toHaveValue("Temporary Supplier Ltd");
  });
});
