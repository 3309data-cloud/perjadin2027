"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Menu, X } from "lucide-react";
import { cn } from "../ui/cn";
import type { Role } from "@/lib/auth/permissions";
import { adminNav, type NavItem } from "./nav";

function NavList({ items, onNavigate }: { items: NavItem[]; onNavigate?: () => void }) {
  const path = usePathname();
  return (
    <nav aria-label="Menu admin" className="flex flex-col gap-0.5 p-3">
      {items.map(({ href, label, icon: Icon }) => {
        const active = path === href || path.startsWith(href + "/");
        return (
          <Link key={href} href={href} onClick={onNavigate} aria-current={active ? "page" : undefined}
            className={cn("flex min-h-11 items-center gap-3 rounded-control px-3 text-[0.9375rem] transition-colors",
              active ? "bg-primary-soft font-bold text-primary-strong" : "text-ink hover:bg-ground")}>
            <Icon aria-hidden className="size-5 shrink-0" />{label}
          </Link>
        );
      })}
    </nav>
  );
}

/** Kerangka admin: sidebar tetap di layar lebar, laci geser di HP. */
export function AdminShell({ children, userSlot, role = "admin" }: { children: React.ReactNode; userSlot?: React.ReactNode; role?: Role }) {
  const [open, setOpen] = useState(false);
  const items = adminNav.filter((i) => !i.adminOnly || role === "admin");
  const path = usePathname();

  useEffect(() => { setOpen(false); }, [path]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <div className="min-h-dvh lg:pl-64">
      <aside className="fixed inset-y-0 left-0 z-20 hidden w-64 flex-col border-r border-line bg-surface lg:flex">
        <div className="flex h-14 items-center border-b border-line px-5 text-heading font-bold">Laporan Perjadin</div>
        <div className="flex-1 overflow-y-auto"><NavList items={items} /></div>
      </aside>

      <header className="sticky top-0 z-10 border-b border-line bg-surface pt-[env(safe-area-inset-top)]">
        <div className="flex h-14 items-center gap-2 px-3 lg:px-6">
          <button type="button" onClick={() => setOpen(true)} aria-label="Buka menu" aria-expanded={open} aria-controls="admin-drawer"
            className="grid size-11 place-items-center rounded-control hover:bg-ground lg:hidden"><Menu aria-hidden className="size-6" /></button>
          <span className="text-heading font-bold lg:hidden">Perjadin</span>
          <div className="ml-auto">{userSlot}</div>
        </div>
      </header>

      <div className={cn("fixed inset-0 z-40 lg:hidden", !open && "pointer-events-none invisible")} aria-hidden={!open}>
        <div onClick={() => setOpen(false)} className={cn("absolute inset-0 bg-ink/55 transition-opacity", open ? "opacity-100" : "opacity-0")} />
        <aside id="admin-drawer" className={cn("absolute inset-y-0 left-0 w-72 max-w-[85%] bg-surface pt-[env(safe-area-inset-top)] transition-transform", open ? "translate-x-0" : "-translate-x-full")}>
          <div className="flex h-14 items-center justify-between border-b border-line pl-5 pr-2">
            <span className="text-heading font-bold">Laporan Perjadin</span>
            <button type="button" onClick={() => setOpen(false)} aria-label="Tutup menu" className="grid size-11 place-items-center rounded-control hover:bg-ground"><X aria-hidden className="size-6" /></button>
          </div>
          <NavList items={items} onNavigate={() => setOpen(false)} />
        </aside>
      </div>

      <main className="mx-auto max-w-6xl px-4 py-6 lg:px-6">{children}</main>
    </div>
  );
}
