import { BRAND } from "@/config/brand";
import { Wordmark } from "@/components/brand/Logo";
import { STAGES } from "@/workflow/config";

/** Split layout for sign-in screens: a quiet form on the left, the 18-cell panel on the right. */
export function AuthFrame({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-[minmax(420px,1fr)_1.1fr]">
      <main id="main" className="flex flex-col justify-between px-6 py-8 md:px-14" tabIndex={-1}>
        <div className="mx-auto w-full max-w-md"><Wordmark /></div>
        <div className="mx-auto w-full max-w-md py-10">{children}</div>
        <p className="mx-auto w-full max-w-md text-xs text-muted"><span data-testid="proto-label">Prototype: sample data</span>. Nothing here is connected to a real account.</p>
      </main>
      <aside className="on-dark relative hidden flex-col justify-between overflow-hidden bg-ink-900 p-12 text-white lg:flex" aria-hidden>
        <div className="grid grid-cols-6 gap-1.5 opacity-95">
          {STAGES.map((s, i) => (
            <div key={s.id} className={`aspect-[3/4] rounded-[3px] border ${i < 11 ? "border-signal/60 bg-signal/70" : i === 11 ? "border-sun bg-sun" : "border-ink-700 bg-ink-800"}`} />
          ))}
        </div>
        <div>
          <p className="font-display text-4xl font-semibold leading-tight">{BRAND.tagline}</p>
          <p className="mt-4 max-w-md text-ink-200">Eighteen stages, four departments, one record per order. Every handoff creates the next task and leaves a trace.</p>
        </div>
      </aside>
    </div>
  );
}
