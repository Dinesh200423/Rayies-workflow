"use client";
import * as T from "@radix-ui/react-tabs";
import { cn } from "@/lib/cn";

export const Tabs = T.Root;
export function TabList({ children, label }: { children: React.ReactNode; label: string }) {
  return (
    <div className="scroll-x border-b border-line">
      <T.List aria-label={label} className="flex min-w-max gap-1">{children}</T.List>
    </div>
  );
}
export function Tab({ value, children }: { value: string; children: React.ReactNode }) {
  return (
    <T.Trigger value={value} className={cn("touch -mb-px whitespace-nowrap border-b-2 border-transparent px-3 text-sm font-medium text-muted hover:text-text data-[state=active]:border-signal data-[state=active]:text-text")}>
      {children}
    </T.Trigger>
  );
}
export const TabPanel = ({ value, children }: { value: string; children: React.ReactNode }) => (
  <T.Content value={value} className="pt-5 focus-visible:outline-offset-4">{children}</T.Content>
);
