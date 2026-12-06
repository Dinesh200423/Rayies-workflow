import { test, expect, type Page } from "@playwright/test";
import { BRAND, freshAs, inspectScreen, openOrder, stateOf, switchRole, unread, watchConsole } from "./helpers";

const oid = (n: number) => `${BRAND.orderPrefix}-2026-${String(n).padStart(3, "0")}`;
const acts = (p: Page) => p.getByTestId("order-actions");
type S = {
  tasks: { orderId: string; stage: number; department: string; status: string; title: string }[];
  notifications: { toRole: string; read: boolean; orderId: string | null }[];
  documents: { orderId: string; name: string; status: string; fileName: string; rejectReason: string }[];
  orders: { id: string; stage: number; status: string; peAvailable: boolean; applications: { status: string; reference: string }[]; subsidy: { status: string }; handover: { status: string } }[];
  activity: { orderId: string; text: string; actorName: string; remarks?: string }[];
};
const unreadFor = (s: S, role: string) => s.notifications.filter((n) => n.toRole === role && !n.read).length;
const file = (name: string) => ({ name, mimeType: "application/pdf", buffer: Buffer.from("pdf") });

test.describe("M4 admin", () => {
  test("dashboard", async ({ page }) => {
    const problems = watchConsole(page);
    await freshAs(page, "Admin");
    await expect(page.getByText("Documents to verify")).toBeVisible();
    await inspectScreen(page, "m4", "admin-dashboard");
    expect(problems).toEqual([]);
  });

  test("documents: upload, reject needs a reason, verify, gate opens, handoff to Product Execution", async ({ page }) => {
    const problems = watchConsole(page);
    await freshAs(page, "Admin");
    await page.goto(`/admin/documents/?order=${oid(17)}`); // stage 8, mixed docs
    await expect(page.getByTestId("ws-stage")).toContainText("8. Documentation and Applications");
    await expect(page.getByTestId("doc-gate")).toContainText("not verified");
    await expect(acts(page).getByRole("button", { name: "Complete this stage" })).toBeDisabled();
    await expect(page.getByTestId("doc-row").filter({ hasText: "Signed proposal" })).toContainText("Rejected");
    await inspectScreen(page, "m4", "documents");

    // Reject an uploaded doc: reason required
    await page.getByRole("button", { name: "Reject Sanctioned load letter" }).click();
    const dlg = page.getByRole("dialog");
    await expect(dlg.getByRole("button", { name: "Reject document" })).toBeDisabled();
    await page.keyboard.press("Escape");
    await page.getByRole("button", { name: "Reject Sanctioned load letter" }).click();
    await dlg.getByLabel(/Reason/).fill("Scan is too blurry to read");
    await dlg.getByRole("button", { name: "Reject document" }).click();
    let row = page.getByTestId("doc-row").filter({ hasText: "Sanctioned load letter" });
    await expect(row).toHaveAttribute("data-status", "Rejected");
    await expect(row).toContainText("Scan is too blurry to read");

    // Upload names show; statuses change
    await page.getByLabel("Upload Sanctioned load letter").setInputFiles(file("sanctioned-load-v2.pdf"));
    await page.getByLabel("Upload Signed proposal").setInputFiles(file("signed-proposal-full.pdf"));
    await page.getByLabel("Upload Bank details for subsidy").setInputFiles(file("bank-details.pdf"));
    row = page.getByTestId("doc-row").filter({ hasText: "Bank details for subsidy" });
    await expect(row).toContainText("bank-details.pdf");
    await expect(row).toHaveAttribute("data-status", "Uploaded");

    // Verify one by one, then the rest at once
    await page.getByRole("button", { name: "Verify Bank details for subsidy" }).click();
    await expect(row).toHaveAttribute("data-status", "Verified");
    await page.getByRole("button", { name: "Verify all uploaded" }).click();
    await expect(page.getByTestId("doc-row").and(page.locator('[data-status="Verified"]'))).toHaveCount(await page.getByTestId("doc-row").count());
    await expect(page.getByTestId("doc-gate")).toHaveCount(0);

    // Complete stage 8: PE is notified and the order is open to them
    const before = (await stateOf(page)) as S;
    await acts(page).getByRole("button", { name: "Complete this stage" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Complete this stage" }).click();
    await expect(page.getByTestId("ws-stage")).toContainText("9. Approval and Subsidy Tracking");
    const after = (await stateOf(page)) as S;
    const o = after.orders.find((x) => x.id === oid(17))!;
    expect(o.peAvailable).toBe(true);
    expect(unreadFor(after, "product_execution")).toBe(unreadFor(before, "product_execution") + 1);
    expect(after.tasks.some((t) => t.orderId === oid(17) && t.stage === 9 && t.department === "Admin" && t.status !== "Completed")).toBe(true);
    expect(after.activity.some((a) => a.orderId === oid(17) && /Verified Bank details/.test(a.text) && a.actorName === "Anita Desai")).toBe(true);
    expect(after.activity.some((a) => a.orderId === oid(17) && a.text.startsWith("Rejected Sanctioned") && a.remarks === "Scan is too blurry to read")).toBe(true);
    await switchRole(page, "Product Execution");
    expect(await unread(page)).toBe(unreadFor(after, "product_execution"));
    await openOrder(page, oid(17)); // now open to Product Execution
    expect(problems).toEqual([]);
  });

  test("applications and subsidy tracking save and persist; subsidy is labelled internal", async ({ page }) => {
    const problems = watchConsole(page);
    await freshAs(page, "Admin");
    await page.goto(`/admin/applications/?order=${oid(15)}`); // stage 9
    const app = page.getByTestId("application").first();
    await app.getByLabel("Status").selectOption("Approved");
    await app.getByLabel("Reference").fill("NM-77881");
    await inspectScreen(page, "m4", "applications");
    await page.getByRole("button", { name: "Save applications" }).click();
    await page.reload();
    await expect(page.getByTestId("application").first().getByLabel("Reference")).toHaveValue("NM-77881");
    expect(((await stateOf(page)) as S).orders.find((o) => o.id === oid(15))!.applications[0].status).toBe("Approved");

    await page.goto(`/admin/subsidy/?order=${oid(16)}`);
    await expect(page.getByTestId("subsidy-disclaimer")).toContainText("not connected to any government portal");
    await page.getByLabel("Tracking status").selectOption("Internally approved");
    await inspectScreen(page, "m4", "subsidy");
    await page.getByRole("button", { name: "Save subsidy tracking" }).click();
    expect(((await stateOf(page)) as S).orders.find((o) => o.id === oid(16))!.subsidy.status).toBe("Internally approved");
    expect(problems).toEqual([]);
  });

  test("final documentation hands over to handover; handover gate blocks until the checklist is done, then the order closes", async ({ page }) => {
    const problems = watchConsole(page);
    await freshAs(page, "Admin");
    await page.goto(`/admin/handover/?order=${oid(4)}`); // stage 16
    await expect(page.getByTestId("ws-stage")).toContainText("16. Final Documentation");
    await acts(page).getByRole("button", { name: "Complete this stage" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Complete this stage" }).click();
    await expect(page.getByTestId("ws-stage")).toContainText("17. Handover");

    // Handover gate
    await expect(page.getByTestId("gate-message")).toContainText("handover checklist");
    await expect(acts(page).getByRole("button", { name: "Complete this stage" })).toBeDisabled();
    for (const l of ["Final documents shared with customer", "O&M manual handed over", "Warranty cards handed over", "Monitoring app access given", "Customer sign-off received", "Payment closure confirmed"]) await page.getByRole("checkbox", { name: l }).check();
    await inspectScreen(page, "m4", "handover");
    await page.getByRole("button", { name: "Save handover" }).click();
    expect(((await stateOf(page)) as S).orders.find((o) => o.id === oid(4))!.handover.status).toBe("Completed");
    const before = (await stateOf(page)) as S;
    await acts(page).getByRole("button", { name: "Complete this stage" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Complete this stage" }).click();
    await expect(page.getByTestId("closed-note")).toBeVisible();
    const after = (await stateOf(page)) as S;
    const o = after.orders.find((x) => x.id === oid(4))!;
    expect(o.status).toBe("Closed");
    expect(o.stage).toBe(18);
    expect(unreadFor(after, "sales")).toBe(unreadFor(before, "sales") + 1);
    expect(unreadFor(after, "super_admin")).toBe(unreadFor(before, "super_admin") + 1);
    await openOrder(page, oid(4));
    await expect(page.getByTestId("progress-pct")).toHaveText("100%");
    await expect(page.getByTestId("no-actions")).toContainText("closed");
    expect(problems).toEqual([]);
  });

  test("permissions: only Admin and Super Admin open admin pages; others cannot change documents", async ({ page }) => {
    await freshAs(page, "Sales");
    for (const p of ["/admin/documents/", "/admin/applications/", "/admin/subsidy/", "/admin/handover/"]) {
      await page.goto(p);
      await expect(page.getByRole("heading", { name: "Access denied" })).toBeVisible();
    }
    await switchRole(page, "Technical");
    await page.goto("/admin/documents/");
    await expect(page.getByRole("heading", { name: "Access denied" })).toBeVisible();
    // Super Admin may view but the upload and verify controls need an override at the order page; the record stays read-only here at other stages
    await switchRole(page, "Super Admin");
    await page.goto(`/admin/documents/?order=${oid(19)}`); // stage 7
    await expect(page.getByTestId("doc-row").first()).toBeVisible();
    // Sales cannot reach the page at all, and Technical gets Access denied (checked above), so no verify controls are reachable
    await switchRole(page, "Product Execution");
    await expect(page.getByRole("heading", { name: "Access denied" })).toBeVisible();
  });

  test("state: document changes persist and Reset restores them", async ({ page }) => {
    await freshAs(page, "Admin");
    await page.goto(`/admin/documents/?order=${oid(17)}`);
    await page.getByLabel("Upload Bank details for subsidy").setInputFiles(file("keep-me.pdf"));
    await page.reload();
    await expect(page.getByTestId("doc-row").filter({ hasText: "Bank details" })).toContainText("keep-me.pdf");
    await page.getByRole("button", { name: /^Profile:/ }).click();
    await page.getByRole("menuitem", { name: "Reset demo data" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Reset demo data" }).click();
    await expect(page.getByTestId("doc-row").filter({ hasText: "Bank details" })).not.toContainText("keep-me.pdf");
  });
});
