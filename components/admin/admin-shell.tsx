"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import {
  Boxes,
  DatabaseBackup,
  ExternalLink,
  FolderTree,
  LayoutDashboard,
  LayoutTemplate,
  LogOut,
  Tags,
} from "lucide-react";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button, buttonStyles } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const navItems = [
  { href: "/admin", label: "Panel", icon: LayoutDashboard, exact: true },
  { href: "/admin/skills", label: "Skills", icon: Boxes },
  { href: "/admin/categories", label: "Categorías", icon: FolderTree },
  { href: "/admin/tags", label: "Tags", icon: Tags },
  { href: "/admin/templates", label: "Plantillas", icon: LayoutTemplate },
  { href: "/admin/backup", label: "Backup", icon: DatabaseBackup },
];

export function AdminShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [loggingOut, setLoggingOut] = useState(false);

  async function logout() {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } finally {
      router.replace("/admin/login");
      router.refresh();
    }
  }

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-7xl flex-col">
      <header className="sticky top-0 z-40 border-b border-line bg-panel">
        <div className="flex h-14 items-center justify-between gap-3 px-4">
          <Link href="/admin" className="flex items-center gap-2.5">
            <span className="grid size-9 place-items-center overflow-hidden rounded-retro border border-line bg-panel retro-bevel">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/iapedia-logo.svg"
                alt=""
                width={36}
                height={36}
                className="size-full"
              />
            </span>
            <span className="flex flex-col leading-none">
              <span className="font-pixel text-sm uppercase tracking-[0.18em]">
                IApedia
              </span>
              <span className="mt-1 font-mono text-[9px] uppercase tracking-[0.18em] text-muted">
                consola admin
              </span>
            </span>
          </Link>

          <div className="flex items-center gap-2">
            <Link
              href="/"
              target="_blank"
              className={buttonStyles({ size: "sm", variant: "ghost" })}
            >
              <ExternalLink className="size-3.5" />
              <span className="hidden sm:inline">Ver sitio</span>
            </Link>
            <ThemeToggle />
            <Button
              size="sm"
              variant="danger"
              onClick={logout}
              disabled={loggingOut}
            >
              <LogOut className="size-3.5" />
              <span className="hidden sm:inline">
                {loggingOut ? "Saliendo…" : "Salir"}
              </span>
            </Button>
          </div>
        </div>
      </header>

      <div className="flex flex-1 flex-col md:flex-row">
        <nav className="border-b border-line bg-panel md:w-52 md:shrink-0 md:border-b-0 md:border-r">
          <ul className="flex gap-1 overflow-x-auto p-2 md:flex-col md:overflow-visible md:p-3">
            {navItems.map((item) => {
              const active = item.exact
                ? pathname === item.href
                : pathname.startsWith(item.href);
              const Icon = item.icon;
              return (
                <li key={item.href} className="shrink-0 md:w-full">
                  <Link
                    href={item.href}
                    className={cn(
                      "flex h-8 items-center gap-2 rounded-retro border px-2.5 font-pixel text-[10px] uppercase tracking-wider transition-colors",
                      active
                        ? "border-line bg-accent text-accent-ink retro-bevel"
                        : "border-transparent text-muted hover:bg-panel-alt hover:text-ink",
                    )}
                  >
                    <Icon className="size-3.5 shrink-0" />
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <main className="min-w-0 flex-1 p-4 sm:p-6">{children}</main>
      </div>
    </div>
  );
}
