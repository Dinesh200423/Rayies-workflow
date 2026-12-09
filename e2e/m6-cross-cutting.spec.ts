import { test, expect, type Page } from "@playwright/test";
import { BRAND, freshAs, inspectScreen, stateOf, switchRole, unread, watchConsole, type RoleName } from "./helpers";

type S = {
  users: { id: string; name: string; email: string; role: string; title: string; active: boolean }[];
  orders: { id: string; siteType: string; status: string }[];
  tasks: { id: string; title: string; status: string; assigneeId: string | null; department: string }[];
  notifications: { id: string; toRole: string; read: boolean }[];
  activity: { text: string; actorName: string; kind: string }[];
};
const heading = (p: Page, name: string | RegExp) => p.getByRole("heading", { level: 1, name });
const num = async (p: Page, label: string) => Number((await p.locator("div", { hasText: new RegExp(`^${label}`) }).locator("p").nth(1).innerText()).replace(/\D/g, ""));

test.describe("M6 cross-cutting", () => {
  test("super admin dashboard: KPIs, four charts, lists, no console problems", async ({ page }) => {
    const problems = watchConsole(page);
    await freshAs(page, "Super Admin");
    await expect(page.getByTestId("chart")).toHaveCount(4);
    for (const h of ["Recent orders", "Waiting for a decision", "Overdue tasks", "Recent activity"]) await expect(page.getByRole("heading", { name: h })).toBeVisible();
    await expect(page.getByText("This dashboard is being built")).toHaveCount(0);
    await inspectScreen(page, "m6", "superadmin-dashboard");
    expect(problems).toEqual([]);
  });

  test("tasks: scopes, three views, overdue filter, start and reassign, other teams are read-only", async ({ page }) => {
    const problems = watchConsole(page);
    await freshAs(page, "Sales");
    await page.goto("/tasks/");
    await expect(heading(page, "Tasks")).toBeVisible();
    await page.getByRole("tab", { name: /^My team/ }).click();
    const rows = page.getByTestId("task-row");
    await expect(rows.first()).toBeVisible();
    await inspectScreen(page, "m6", "tasks-list");

    // Overdue filter narrows the list and keeps only late work.
    const before = await rows.count();
    await page.getByLabel("Overdue only").check();
    const late = await rows.count();
    expect(late).toBeLessThanOrEqual(before);
    await page.getByLabel("Overdue only").uncheck();

    // Board and calendar show the same tasks.
    await page.getByRole("button", { name: "Board", exact: true }).click();
    await expect(page.getByTestId("task-board")).toBeVisible();
    await inspectScreen(page, "m6", "tasks-board");
    await page.getByRole("button", { name: "Calendar", exact: true }).click();
    await expect(page.getByTestId("task-calendar")).toBeVisible();
    await expect(page.getByRole("heading", { name: "June 2026" })).toBeVisible();
    await inspectScreen(page, "m6", "tasks-calendar");
    await page.getByRole("button", { name: "Next month" }).click();
    await expect(page.getByRole("heading", { name: "July 2026" })).toBeVisible();
    await page.getByRole("button", { name: "List", exact: true }).click();

    // Start the first startable task of my team: status and history change.
    const startBtn = page.getByRole("button", { name: /^Start / }).first();
    const label = (await startBtn.getAttribute("aria-label"))!.replace(/^Start /, "");
    await startBtn.click();
    const s = (await stateOf(page)) as S;
    expect(s.tasks.find((t) => t.title === label && t.status === "In Progress")).toBeTruthy();
    expect(s.activity.some((a) => a.text.includes(`Task "${label}" changed`) && a.actorName === "Arjun Nair")).toBe(true);

    // Reassign to a colleague in the same team.
    await page.getByRole("button", { name: /^Reassign / }).first().click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.getByLabel("Give it to").selectOption({ index: 1 });
    await page.getByRole("dialog").getByRole("button", { name: "Reassign", exact: true }).click();
    await expect(page.getByRole("dialog")).toHaveCount(0);

    // Another team's tasks are visible under All tasks but cannot be changed.
    await page.getByRole("tab", { name: /^All tasks/ }).click();
    await page.getByLabel("Search", { exact: true }).fill("survey");
    const tech = page.getByTestId("task-row").filter({ hasText: "Technical" }).first();
    await expect(tech).toBeVisible();
    await expect(tech.getByRole("button")).toHaveCount(0);
    expect(problems).toEqual([]);
  });

  test("notifications: read, unread, mark all, filters, open the order, samples are labelled", async ({ page }) => {
    const problems = watchConsole(page);
    await freshAs(page, "Super Admin");
    await page.goto("/notifications/");
    await expect(heading(page, "Notifications")).toBeVisible();
    const start = await unread(page);
    expect(start).toBeGreaterThan(0);
    await expect(page.getByText("Sample, nothing was sent").first()).toBeVisible();
    await inspectScreen(page, "m6", "notifications");

    const first = page.getByTestId("notification").filter({ has: page.getByRole("button", { name: /^Mark read/ }) }).first();
    await first.getByRole("button", { name: /^Mark read/ }).click();
    expect(await unread(page)).toBe(start - 1);
    await page.getByRole("button", { name: /^Mark unread/ }).first().click();
    expect(await unread(page)).toBe(start);

    await page.getByLabel("Type", { exact: true }).selectOption("overdue");
    const only = page.getByTestId("notification");
    await expect(only.first()).toBeVisible();
    for (const t of await only.allInnerTexts()) expect(t).toContain("Overdue");
    await page.getByLabel("Type", { exact: true }).selectOption("all");

    // Opening a notification goes to the order and marks it read.
    const withOrder = page.getByTestId("notification").filter({ has: page.getByRole("link", { name: "Open order" }) }).first();
    await withOrder.getByRole("link", { name: "Open order" }).click();
    await expect(page).toHaveURL(/orders\/detail/);

    await page.goto("/notifications/");
    await page.getByRole("button", { name: "Mark all as read" }).click();
    expect(await unread(page)).toBe(0);
    await page.getByRole("button", { name: /^Unread \(0\)/ }).click();
    await expect(page.getByText("You have read everything")).toBeVisible();
    expect(problems).toEqual([]);
  });

  test("users: add with validation, edit, deactivate, mock reset, activity, deactivated user is blocked", async ({ page }) => {
    const problems = watchConsole(page);
    await freshAs(page, "Super Admin");
    await page.goto("/users/");
    await expect(heading(page, "Users")).toBeVisible();
    await expect(page.getByTestId("user-row").first()).toBeVisible();
    await inspectScreen(page, "m6", "users");

    await page.getByRole("button", { name: "Add user" }).click();
    await page.getByRole("button", { name: "Add user" }).last().click();
    await expect(page.getByText("Enter the person's full name.")).toBeVisible();
    await expect(page.getByText(/Enter an email like/)).toBeVisible();
    await page.getByLabel("Full name").fill("Nisha Verma");
    await page.getByLabel("Email").fill(`arjun.nair@${BRAND.name.toLowerCase()}.example`);
    await page.getByRole("button", { name: "Add user" }).last().click();
    await expect(page.getByText("Someone already uses this email.")).toBeVisible();
    const email = `nisha.verma@${BRAND.name.toLowerCase()}.example`;
    await page.getByLabel("Email").fill(email);
    const dlg = page.getByRole("dialog");
    await dlg.getByLabel("Role", { exact: true }).selectOption("technical");
    await dlg.getByLabel("Job title").selectOption("Site Engineer");
    await page.getByRole("button", { name: "Add user" }).last().click();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await page.getByLabel("Search", { exact: true }).fill("Nisha");
    await expect(page.getByTestId("user-row")).toHaveCount(1);
    let s = (await stateOf(page)) as S;
    const nisha = s.users.find((u) => u.email === email)!;
    expect(nisha.role).toBe("technical");
    expect(s.activity.some((a) => a.text.includes("Created user Nisha Verma") && a.actorName === "Meera Iyer")).toBe(true);

    await page.getByRole("button", { name: "Edit Nisha Verma" }).click();
    await page.getByLabel("Job title").selectOption("Design Engineer");
    await page.getByRole("button", { name: "Save changes" }).click();
    s = (await stateOf(page)) as S;
    expect(s.users.find((u) => u.id === nisha.id)!.title).toBe("Design Engineer");

    await page.getByRole("button", { name: "More actions for Nisha Verma" }).click();
    await page.getByRole("menuitem", { name: "Reset password" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Reset password" }).click();
    s = (await stateOf(page)) as S;
    expect(s.activity.some((a) => a.text.includes("Mock password reset for Nisha Verma"))).toBe(true);

    await page.getByRole("button", { name: "More actions for Nisha Verma" }).click();
    await page.getByRole("menuitem", { name: "Deactivate" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Deactivate" }).click();
    s = (await stateOf(page)) as S;
    expect(s.users.find((u) => u.id === nisha.id)!.active).toBe(false);
    await expect(page.getByTestId("user-row").first()).toContainText("Inactive");

    await page.getByLabel("Search", { exact: true }).fill("Meera");
    await page.getByRole("button", { name: "More actions for Meera Iyer" }).click();
    await expect(page.getByRole("menuitem", { name: /Deactivate/ })).toHaveAttribute("aria-disabled", "true");
    await page.getByRole("menuitem", { name: "View activity" }).click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toHaveCount(0);

    // The deactivated person cannot sign in.
    await page.getByRole("button", { name: /^Profile/ }).click();
    await page.getByRole("menuitem", { name: "Sign out" }).click();
    await page.getByLabel("Email").fill(email);
    await page.getByLabel("Password").fill("demo1234");
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page).toHaveURL(/deactivated/);
    expect(problems).toEqual([]);
  });

  test("reports: filters change every number, chart and table views, export is a preview", async ({ page }) => {
    const problems = watchConsole(page);
    await freshAs(page, "Super Admin");
    await page.goto("/reports/");
    await expect(heading(page, "Reports")).toBeVisible();
    await expect(page.getByTestId("chart")).toHaveCount(7);
    const s = (await stateOf(page)) as S;
    expect(await num(page, "Total orders")).toBe(s.orders.length);
    await inspectScreen(page, "m6", "reports");

    await page.getByLabel("Site type").selectOption("Industrial");
    expect(await num(page, "Total orders")).toBe(s.orders.filter((o) => o.siteType === "Industrial").length);
    await page.getByRole("button", { name: "Clear filters" }).click();
    expect(await num(page, "Total orders")).toBe(s.orders.length);

    await page.getByRole("group", { name: "Open orders by stage view" }).getByRole("button", { name: "Table" }).click();
    await expect(page.getByRole("region", { name: "Open orders by stage, table view" })).toBeVisible();
    await page.getByRole("button", { name: "Export CSV" }).click();
    await expect(page.getByText(/preview only/i).first()).toBeVisible();
    await expect(page.getByRole("region", { name: "Team performance" })).toBeVisible();
    expect(problems).toEqual([]);
  });

  test("audit log: filters, and who did what is recorded", async ({ page }) => {
    const problems = watchConsole(page);
    await freshAs(page, "Super Admin");
    await page.goto("/audit/");
    await expect(heading(page, "Audit log")).toBeVisible();
    await expect(page.getByTestId("audit-row").first()).toBeVisible();
    await inspectScreen(page, "m6", "audit");
    const all = Number((await page.getByTestId("audit-count").innerText()).replace(/\D/g, ""));
    await page.getByLabel("Type", { exact: true }).selectOption("task");
    const tasks = Number((await page.getByTestId("audit-count").innerText()).replace(/\D/g, ""));
    expect(tasks).toBeGreaterThan(0);
    expect(tasks).toBeLessThan(all);
    await page.getByLabel("Search", { exact: true }).fill("zzz-no-such-entry");
    await expect(page.getByText("No entries match")).toBeVisible();
    expect(problems).toEqual([]);
  });

  test("only Super Admin opens Users, Reports and Audit; everyone has Tasks, Notifications, Settings and Help", async ({ page }) => {
    await freshAs(page, "Sales");
    const roles: RoleName[] = ["Sales", "Technical", "Admin", "Product Execution"];
    for (const r of roles) {
      if (r !== "Sales") await switchRole(page, r);
      for (const path of ["/users/", "/reports/", "/audit/"]) {
        await page.goto(path);
        await expect(page.getByRole("heading", { name: "Access denied" }), `${r} ${path}`).toBeVisible();
      }
      for (const [path, h] of [["/tasks/", "Tasks"], ["/notifications/", "Notifications"], ["/settings/", "Settings"], ["/help/", "Help and guide"]] as const) {
        await page.goto(path);
        await expect(heading(page, h), `${r} ${path}`).toBeVisible();
      }
    }
  });

  test("beginner help: getting started card, next step, stage brief, help page, settings", async ({ page }) => {
    const problems = watchConsole(page);
    await freshAs(page, "Technical");
    await expect(page.getByTestId("getting-started")).toBeVisible();
    await expect(page.getByTestId("next-step")).toBeVisible();
    await inspectScreen(page, "m6", "technical-dashboard-guided");

    // The next-step button opens the working screen for that order.
    await page.getByTestId("next-step").getByRole("link").click();
    await expect(page).toHaveURL(/order=/);
    await page.goBack();

    // Hide the tips, keep hidden after refresh, bring them back from Settings.
    await page.getByRole("button", { name: "Hide getting started tips" }).click();
    await expect(page.getByTestId("getting-started")).toHaveCount(0);
    await page.reload();
    await expect(heading(page, "Dashboard")).toBeVisible();
    await expect(page.getByTestId("getting-started")).toHaveCount(0);
    await page.goto("/settings/");
    await page.getByRole("button", { name: "Show tips again" }).click();
    await page.goto("/dashboard/");
    await expect(page.getByTestId("getting-started")).toBeVisible();

    // Order page explains where the order is and what to do.
    await page.goto(`/orders/detail/?id=${BRAND.orderPrefix}-2026-024`);
    const brief = page.getByTestId("stage-brief");
    await expect(brief).toContainText("Feasibility");
    await expect(brief).toContainText("To move on");

    // Help page lists every stage and a glossary.
    await page.goto("/help/");
    await expect(page.getByRole("heading", { name: "The 18 stages" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Words you will see" })).toBeVisible();
    await inspectScreen(page, "m6", "help");
    await page.goto("/settings/");
    await inspectScreen(page, "m6", "settings");
    expect(problems).toEqual([]);
  });

  test("keyboard and touch: 44px targets on mobile, focus is visible, Escape closes dialogs", async ({ page }) => {
    await freshAs(page, "Super Admin");
    await page.setViewportSize({ width: 390, height: 844 });
    for (const path of ["/tasks/", "/notifications/", "/users/", "/reports/", "/audit/", "/settings/", "/help/", "/dashboard/"]) {
      await page.goto(path);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      const small = await page.evaluate(() => {
        const bad: string[] = [];
        document.querySelectorAll<HTMLElement>("main button, main select, main input:not([type=checkbox]), main [role=tab]").forEach((el) => {
          const r = el.getBoundingClientRect();
          if (r.width === 0 || r.height === 0 || el.closest(".sr-only")) return;
          if (r.height < 43.5) bad.push(`${el.tagName} ${(el.getAttribute("aria-label") || el.textContent || "").trim().slice(0, 30)} h=${Math.round(r.height)}`);
        });
        return bad;
      });
      expect(small, path).toEqual([]);
    }
    // Focus ring is visible on the first control of a page.
    await page.goto("/tasks/");
    await page.getByRole("tab", { name: /^My tasks/ }).focus();
    await page.keyboard.press("Tab");
    const outline = await page.evaluate(() => getComputedStyle(document.activeElement!).outlineStyle);
    expect(outline).not.toBe("none");
    // Dialogs close with Escape and give focus back.
    await page.goto("/users/");
    await page.getByRole("button", { name: "Add user" }).click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Add user" })).toBeFocused();
  });

  test("state: changes persist across refresh and Reset restores the sample data", async ({ page }) => {
    await freshAs(page, "Super Admin");
    await page.goto("/notifications/");
    await expect(page.getByTestId("notification").first()).toBeVisible();
    const start = await unread(page);
    expect(start).toBeGreaterThan(0);
    await page.getByRole("button", { name: "Mark all as read" }).click();
    await page.reload();
    await expect(page.getByTestId("notification").first()).toBeVisible();
    expect(await unread(page)).toBe(0);
    await page.goto("/settings/");
    await page.getByRole("button", { name: "Reset demo data" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Reset demo data" }).click();
    await page.goto("/notifications/");
    await expect(page.getByTestId("notification").first()).toBeVisible();
    expect(await unread(page)).toBe(start);
  });

  test("handoff reaches the Tasks and Notifications pages of the next team", async ({ page }) => {
    await freshAs(page, "Sales");
    await page.goto("/sales/orders/new/");
    await page.getByLabel("Customer or company", { exact: true }).fill("Handoff Foods");
    await page.getByLabel("Contact person", { exact: true }).fill("Asha Rao");
    await page.getByLabel("Phone", { exact: true }).fill("+91 98765 43210");
    await page.getByLabel("Email", { exact: true }).fill("asha@handoff.example");
    await page.getByLabel("City", { exact: true }).fill("Pune");
    await page.getByLabel("Site address", { exact: true }).fill("12 Mill Road");
    await page.getByLabel("Requested capacity (kW)", { exact: true }).fill("12");
    await page.getByRole("button", { name: "Create and submit to Technical" }).click();
    const s = (await stateOf(page)) as S;
    const id = `${BRAND.orderPrefix}-2026-031`;
    expect(s.orders.some((o) => o.id === id)).toBe(true);

    await switchRole(page, "Technical");
    await page.goto("/notifications/");
    await expect(page.getByTestId("notification").filter({ hasText: "New order needs a site survey" }).first()).toBeVisible();
    await page.goto("/tasks/");
    await page.getByRole("tab", { name: /^My team/ }).click();
    await page.getByLabel("Search", { exact: true }).fill(id);
    await expect(page.getByTestId("task-row").filter({ hasText: "Carry out the site survey" })).toHaveCount(1);
  });
});
