"use client";
import Link from "next/link";
import { PageHeader, Panel } from "@/components/ui/panel";
import { useCurrentUser } from "@/store/hooks";
import { Badge } from "@/components/ui/badge";
import { DEPARTMENTS, ROLE_LABEL, STAGES, departmentRole } from "@/workflow/config";
import { GLOSSARY, ROLE_GUIDE, STAGE_GUIDE } from "@/workflow/guide";
import { DEPT_COLOR } from "@/components/charts/palette";
import { BRAND } from "@/config/brand";

export default function HelpPage() {
  const user = useCurrentUser();
  const g = ROLE_GUIDE[user.role];
  return (
    <>
      <PageHeader title="Help and guide" subtitle={`How ${BRAND.name} works, in plain words. Every order follows the same ${STAGES.length} steps, and each step belongs to one team.`} />
      <div className="flex flex-col gap-5">
        <Panel title={`Your part: ${ROLE_LABEL[user.role]}`}>
          <p className="text-sm">{g.summary}</p>
          <ol className="mt-3 list-decimal space-y-1.5 pl-5 text-sm">{g.steps.map((s) => <li key={s}>{s}</li>)}</ol>
        </Panel>

        <Panel title="The big picture">
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {DEPARTMENTS.map((d) => {
              const stages = STAGES.filter((s) => s.department === d);
              return (
                <li key={d} className="rounded-md border border-line p-3" style={{ borderTopWidth: 4, borderTopColor: DEPT_COLOR[d] }}>
                  <p className="font-display text-sm font-semibold">{d}</p>
                  <p className="text-xs text-muted">Stages {stages.map((s) => s.id).join(", ")}</p>
                  <p className="mt-1 text-sm">{ROLE_GUIDE[departmentRole(d)].summary}</p>
                </li>
              );
            })}
          </ul>
          <p className="mt-3 text-sm">When a team finishes its stage, the next team gets a task and a notification on its own. Nobody has to chase. Only the owning team can finish a stage, and no stage can be skipped.</p>
        </Panel>

        <Panel title={`The ${STAGES.length} stages`} bodyClass="p-0">
          <ol className="divide-y divide-line">
            {STAGES.map((s) => (
              <li key={s.id} className="grid gap-1 px-5 py-3 sm:grid-cols-[2.5rem_14rem_1fr]">
                <span className="tnum font-display text-lg font-semibold text-muted">{s.id}</span>
                <span><span className="block text-sm font-semibold">{s.name}</span><Badge tone="neutral">{s.department}</Badge></span>
                <span className="text-sm"><span className="block">{STAGE_GUIDE[s.id].what}</span><span className="block text-muted">{STAGE_GUIDE[s.id].todo}</span></span>
              </li>
            ))}
          </ol>
        </Panel>

        <Panel title="Words you will see">
          <dl className="grid gap-x-8 gap-y-3 md:grid-cols-2">
            {GLOSSARY.map((x) => <div key={x.term}><dt className="text-sm font-semibold">{x.term}</dt><dd className="text-sm text-muted">{x.meaning}</dd></div>)}
          </dl>
        </Panel>

        <Panel title="Common questions">
          <dl className="space-y-3 text-sm">
            <div><dt className="font-semibold">Why can I not open a page?</dt><dd className="text-muted">Each role sees only its own team&apos;s screens. Use Demo role at the top to look at another team&apos;s view.</dd></div>
            <div><dt className="font-semibold">Why is the button to complete a stage switched off?</dt><dd className="text-muted">A check has not passed yet, for example a document is not verified. The page tells you what is missing.</dd></div>
            <div><dt className="font-semibold">I made a mistake. How do I undo it?</dt><dd className="text-muted">Ask the previous team to send the order back with Request revision, or reset the demo data from <Link className="text-signal underline" href="/settings">Settings</Link>.</dd></div>
            <div><dt className="font-semibold">Is my data safe to play with?</dt><dd className="text-muted">Yes. It is sample data, saved only in this browser, and nothing is sent anywhere.</dd></div>
          </dl>
        </Panel>
      </div>
    </>
  );
}
