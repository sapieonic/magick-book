"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import { useShell } from "./ShellContext";
import { NAV, isActivePath, type NavItem } from "./nav";

function Tab({ item, active }: { item: NavItem; active: boolean }) {
  return (
    <Link
      href={item.href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex h-14 min-w-0 flex-col items-center justify-center gap-0.5 rounded-control px-0.5 text-[12px]",
        active ? "font-semibold text-accent" : "font-medium text-ink-2",
      )}
    >
      <item.icon className="size-[22px]" strokeWidth={1.5} aria-hidden />
      {item.label}
    </Link>
  );
}

/** Floating glass tab bar for phones (below 720px), with "New lead" in the middle. */
export function MobileTabBar() {
  const pathname = usePathname();
  const { newLead } = useShell();
  const half = Math.ceil(NAV.length / 2);
  const tabs = (items: NavItem[]) => items.map((item) => <Tab key={item.href} item={item} active={isActivePath(pathname, item)} />);

  return (
    <nav
      aria-label="Primary"
      className="fixed inset-x-0 bottom-0 z-30 grid h-[calc(68px+env(safe-area-inset-bottom))] grid-cols-5 items-center border-t border-line bg-surface px-1 pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      {tabs(NAV.slice(0, half))}
      <div className="flex justify-center">
        <button type="button" onClick={newLead} aria-label="New lead" className="flex h-11 w-[52px] items-center justify-center rounded-full bg-accent text-accent-ink">
          <Plus className="size-[22px]" strokeWidth={1.5} aria-hidden />
        </button>
      </div>
      {tabs(NAV.slice(half))}
    </nav>
  );
}
