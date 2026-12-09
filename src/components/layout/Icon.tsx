import {
  LayoutDashboard, List, CheckSquare, Bell, Users, Plus, FileText, Eye, Map, PenTool, Zap, Send, Coins, KeyRound, Package,
  Truck, Wrench, ShieldCheck, BarChart3, ScrollText, Settings, LifeBuoy,
} from "lucide-react";

const MAP = {
  layout: LayoutDashboard, list: List, check: CheckSquare, bell: Bell, users: Users, plus: Plus, file: FileText, eye: Eye, map: Map,
  pen: PenTool, bolt: Zap, send: Send, coins: Coins, key: KeyRound, box: Package, truck: Truck, wrench: Wrench, shield: ShieldCheck,
  chart: BarChart3, scroll: ScrollText, gear: Settings, help: LifeBuoy,
} as const;
export function NavIcon({ name, className }: { name: string; className?: string }) {
  const C = MAP[name as keyof typeof MAP] ?? List;
  return <C className={className ?? "size-5"} aria-hidden />;
}
