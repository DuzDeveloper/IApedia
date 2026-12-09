import Link from "next/link";
import { ThemeToggle } from "@/components/theme-toggle";
import { buttonStyles } from "@/components/ui/button";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-panel">
      <div className="mx-auto flex h-14 w-[90%] max-w-[1800px] items-center justify-between gap-3">
        <Link href="/" className="flex items-center gap-2.5">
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
              skills · repos
            </span>
          </span>
        </Link>

        <nav className="flex items-center gap-2">
          <Link
            href="/"
            className="hidden font-pixel text-[10px] uppercase tracking-wider text-muted hover:text-ink sm:inline-flex"
          >
            Catálogo
          </Link>
          <Link href="/admin" className={buttonStyles({ size: "sm" })}>
            Admin
          </Link>
          <ThemeToggle />
        </nav>
      </div>
    </header>
  );
}
