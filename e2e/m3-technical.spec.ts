import { test, expect, type Page } from "@playwright/test";
import { BRAND, freshAs, inspectScreen, stateOf, switchRole, unread, watchConsole } from "./helpers";

const oid = (n: number) => `${BRAND.orderPrefix}-2026-${String(n).padStart(3, "0")}`;
const acts = (p: Page) => p.getByTestId("order-actions");
type S = { tasks: { orderId: string; stage: number; department: string; status: string; title: string }[]; notifications: { toRole: string; read: boolean; orderId: string | null }[]; orders: { id: string; stage: number; survey: { status: string; photos: string[]; roofArea: number }; proposal: { status: string; panels: number }; feasibility: { verdict: string; status: string }; commissioning: { meterStatus: string; status: string } }[]; activity: { orderId: string; text: string; actorName: string }[] };
const unreadFor = (s: S, role: string) => s.notifications.filter((n) => n.toRole === role && !n.read).length;

test.describe("M3 technical", () => {
  test("dashboard and assigned orders list", async ({ page }) => {
    const problems = watchConsole(page);
    await freshAs(page, "Technical");
    await expect(page.getByText("Surveys to do")).toBeVisible();
    await inspectScreen(page, "m3", "technical-dashboard");
    await page.goto("/technical/orders/");
    await expect(page.getByTestId("tech-row").first()).toBeVisible();
    const all = await page.getByTestId("tech-row").count();
    expect(all).toBeGreaterThan(5);
    await page.getByLabel("Only mine").check();
    expect(await page.getByTestId("tech-row").count()).toBeLessThan(all);
    await page.getByLabel("Only mine").uncheck();
    await inspectScreen(page, "m3", "assigned-orders");
    expect(problems).toEqual([]);
  });

  test("site survey: edit, upload names, save, refresh keeps it, submit hands over to feasibility", async ({ page }) => {
    const problems = watchConsole(page);
    await freshAs(page, "Technical");
    await page.goto(`/technical/survey/?order=${oid(27)}`); // stage 3
    await expect(page.getByTestId("ws-stage")).toContainText("3. Site Survey");
    await page.getByLabel("Usable roof area (m²)").fill("64");
    await page.getByLabel("Roof type").selectOption("RCC flat roof");
    await page.getByLabel("Shading (%)").fill("6");
    await page.getByRole("checkbox", { name: "Roof access confirmed" }).check();
    await page.getByLabel("Site photos").setInputFiles([{ name: "north-roof.jpg", mimeType: "image/jpeg", buffer: Buffer.from("x") }, { name: "water-tank.jpg", mimeType: "image/jpeg", buffer: Buffer.from("y") }]);
    await expect(page.getByTestId("sv-photos-names")).toContainText("north-roof.jpg");
    await expect(page.getByTestId("sv-photos-names")).toContainText("water-tank.jpg");
    await page.getByLabel("Survey report").setInputFiles({ name: "survey-27.pdf", mimeType: "application/pdf", buffer: Buffer.from("z") });
    await expect(page.getByTestId("sv-report-names")).toContainText("survey-27.pdf");
    await inspectScreen(page, "m3", "survey");
    await page.getByRole("button", { name: "Save survey" }).click();
    let s = (await stateOf(page)) as S;
    const o = s.orders.find((x) => x.id === oid(27))!;
    expect(o.survey.roofArea).toBe(64);
    expect(o.survey.photos).toEqual(["north-roof.jpg", "water-tank.jpg"]);
    await page.reload();
    await expect(page.getByLabel("Usable roof area (m²)")).toHaveValue("64");
    await expect(page.getByTestId("sv-photos-names")).toContainText("north-roof.jpg");

    // Submit survey: handoff to feasibility
    await acts(page).getByRole("button", { name: "Submit survey" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Submit survey" }).click();
    await expect(page.getByTestId("ws-stage")).toContainText("4. Feasibility");
    s = (await stateOf(page)) as S;
    expect(s.tasks.some((t) => t.orderId === oid(27) && t.stage === 4 && t.department === "Technical" && t.status !== "Completed")).toBe(true);
    expect(s.orders.find((x) => x.id === oid(27))!.survey.status).toBe("Submitted");
    expect(s.activity.some((a) => a.orderId === oid(27) && /Completed Site Survey/.test(a.text) && a.actorName === "Kavita Rao")).toBe(true);
    // Now read-only
    await expect(page.getByTestId("readonly-note")).toBeVisible();
    await expect(page.getByLabel("Usable roof area (m²)")).toBeDisabled();
    expect(problems).toEqual([]);
  });

  test("feasibility then design: submitting the technical assessment notifies Sales and Super Admin", async ({ page }) => {
    const problems = watchConsole(page);
    await freshAs(page, "Technical");
    await page.goto(`/technical/feasibility/?order=${oid(24)}`); // stage 4
    await page.getByLabel("Verdict").selectOption("Feasible with changes");
    await page.getByLabel("Roof structure can carry the load").check();
    await page.getByLabel("Sanctioned electrical load is enough").check();
    await page.getByLabel("Notes").fill("Reinforce two purlins");
    await inspectScreen(page, "m3", "feasibility");
    await page.getByRole("button", { name: "Save feasibility" }).click();
    expect(((await stateOf(page)) as S).orders.find((o) => o.id === oid(24))!.feasibility.verdict).toBe("Feasible with changes");
    await acts(page).getByRole("button", { name: "Submit feasibility" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Submit feasibility" }).click();
    await expect(page.getByTestId("ws-stage")).toContainText("5. System Design and Proposal");

    // Design (same order is now at stage 5)
    await page.goto(`/technical/design/?order=${oid(24)}`);
    await page.getByRole("button", { name: "Suggest from system size" }).click();
    await page.getByRole("button", { name: "Save proposal" }).click();
    await inspectScreen(page, "m3", "design");
    const before = (await stateOf(page)) as S;
    await acts(page).getByRole("button", { name: "Submit technical assessment" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Submit technical assessment" }).click();
    await expect(page.getByTestId("ws-stage")).toContainText("6. Customer Approval");
    const after = (await stateOf(page)) as S;
    expect(after.orders.find((o) => o.id === oid(24))!.proposal.status).toBe("Submitted");
    expect(unreadFor(after, "sales")).toBe(unreadFor(before, "sales") + 1);
    expect(unreadFor(after, "super_admin")).toBe(unreadFor(before, "super_admin") + 1);
    expect(after.tasks.some((t) => t.orderId === oid(24) && t.department === "Sales" && t.stage === 6 && t.status !== "Completed")).toBe(true);
    await switchRole(page, "Sales");
    expect(await unread(page)).toBe(unreadFor(after, "sales"));
    await switchRole(page, "Super Admin");
    expect(await unread(page)).toBe(unreadFor(after, "super_admin"));
    expect(problems).toEqual([]);
  });

  test("unsaved edits block stage completion until saved", async ({ page }) => {
    await freshAs(page, "Technical");
    await page.goto(`/technical/design/?order=${oid(23)}`);
    await page.getByLabel("Price (₹)").fill("123000");
    await expect(page.getByTestId("unsaved-message")).toBeVisible();
    await expect(acts(page).getByRole("button", { name: "Submit technical assessment" })).toBeDisabled();
    await page.getByRole("button", { name: "Save proposal" }).click();
    await expect(page.getByTestId("unsaved-message")).toHaveCount(0);
    await expect(acts(page).getByRole("button", { name: "Submit technical assessment" })).toBeEnabled();
  });

  test("rejection: revision at design needs remarks", async ({ page }) => {
    await freshAs(page, "Technical");
    await page.goto(`/technical/design/?order=${oid(23)}`); // stage 5
    await acts(page).getByRole("button", { name: "Request revision" }).click();
    const go = page.getByRole("dialog").getByRole("button", { name: "Request revision" });
    await expect(go).toBeDisabled();
    await page.getByRole("dialog").getByLabel(/Remarks/).fill("Survey data is missing the shading study");
    await go.click();
    await expect(page.getByTestId("ws-stage")).toContainText("4. Feasibility");
    const s = (await stateOf(page)) as S;
    expect(s.tasks.some((t) => t.orderId === oid(23) && t.status === "Revision Required")).toBe(true);
  });

  test("commissioning checklist, then meter and grid sync hands over to Admin", async ({ page }) => {
    const problems = watchConsole(page);
    await freshAs(page, "Technical");
    await page.goto(`/technical/commissioning/?order=${oid(6)}`); // stage 14
    await expect(page.getByTestId("ws-stage")).toContainText("14. Testing and Commissioning");
    for (const l of ["Insulation resistance test", "Open-circuit voltage check", "Inverter start-up", "Monitoring portal live", "Customer walkthrough"]) await page.getByRole("checkbox", { name: l }).check();
    await inspectScreen(page, "m3", "commissioning");
    await page.getByRole("button", { name: "Save progress" }).click();
    expect(((await stateOf(page)) as S).orders.find((o) => o.id === oid(6))!.commissioning.status).toBe("Completed");
    await acts(page).getByRole("button", { name: "Complete this stage" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Complete this stage" }).click();
    await expect(page.getByTestId("ws-stage")).toContainText("15. Meter and Grid Sync");
    await page.getByLabel("Meter and grid status").selectOption("Grid synced");
    await page.getByLabel("Grid notes").fill("Bi-directional meter synced");
    await page.getByRole("button", { name: "Save progress" }).click();
    const before = (await stateOf(page)) as S;
    await acts(page).getByRole("button", { name: "Complete this stage" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Complete this stage" }).click();
    await expect(page.getByTestId("ws-stage")).toContainText("16. Final Documentation");
    const after = (await stateOf(page)) as S;
    expect(unreadFor(after, "admin")).toBe(unreadFor(before, "admin") + 1);
    expect(after.tasks.some((t) => t.orderId === oid(6) && t.department === "Admin" && t.stage === 16 && t.status !== "Completed")).toBe(true);
    expect(after.orders.find((o) => o.id === oid(6))!.commissioning.meterStatus).toBe("Grid synced");
    expect(problems).toEqual([]);
  });

  test("permissions: only Technical (and Super Admin) open or edit technical records", async ({ page }) => {
    await freshAs(page, "Admin");
    for (const p of ["/technical/survey/", "/technical/feasibility/", "/technical/design/", "/technical/commissioning/", "/technical/orders/"]) {
      await page.goto(p);
      await expect(page.getByRole("heading", { name: "Access denied" })).toBeVisible();
    }
    await switchRole(page, "Sales");
    await page.goto("/technical/survey/");
    await expect(page.getByRole("heading", { name: "Access denied" })).toBeVisible();
    // Super Admin may open it but the form is read-only outside the stage; at the stage it needs the override reason
    await switchRole(page, "Super Admin");
    await page.goto(`/technical/survey/?order=${oid(24)}`);
    await expect(page.getByTestId("readonly-note")).toBeVisible();
  });

  test("state: survey data persists and Reset restores the seed", async ({ page }) => {
    await freshAs(page, "Technical");
    await page.goto(`/technical/survey/?order=${oid(26)}`);
    await page.getByLabel("Usable roof area (m²)").fill("88");
    await page.getByRole("button", { name: "Save survey" }).click();
    await page.reload();
    await expect(page.getByLabel("Usable roof area (m²)")).toHaveValue("88");
    await page.getByRole("button", { name: /^Profile:/ }).click();
    await page.getByRole("menuitem", { name: "Reset demo data" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Reset demo data" }).click();
    await expect(page.getByLabel("Usable roof area (m²)")).not.toHaveValue("88");
  });
});
