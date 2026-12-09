import Link from "next/link";
import { ThemeToggle } from "@/components/theme-toggle";
import { buttonStyles } from "@/components/ui/button";
import { Chip } from "@/components/ui/chip";
import { HeaderSearch } from "@/components/public/header-search";

type SiteHeaderProps = {
  counts?: {
    skills: number;
    categories: number;
    subcategories: number;
  };
};

export function SiteHeader({ counts }: SiteHeaderProps) {
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-panel">
      <div className="mx-auto flex min-h-14 w-[90%] max-w-[1800px] items-center gap-3 py-2">
        <Link href="/" className="flex min-w-0 shrink-0 items-center gap-2.5">
          <span className="grid size-9 shrink-0 place-items-center overflow-hidden rounded-retro border border-line bg-panel retro-bevel">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/iapedia-logo.svg"
              alt=""
              width={36}
              height={36}
              className="size-full"
            />
          </span>
          <span className="flex min-w-0 flex-col leading-none">
            <span className="font-pixel text-sm uppercase tracking-[0.18em]">
              IApedia
            </span>
            <span className="mt-1 hidden truncate font-mono text-[9px] uppercase tracking-[0.14em] text-muted lg:block">
              Biblioteca de skills IA y sus repositorios
            </span>
          </span>
        </Link>

        <div className="hidden flex-1 justify-center px-2 md:flex">
          <HeaderSearch />
        </div>

        <nav className="ml-auto flex flex-wrap items-center justify-end gap-2">
          {counts ? (
            <div className="flex flex-wrap items-center justify-end gap-1.5">
              <Chip variant="accent">{counts.skills} skills</Chip>
              <Chip variant="solid">{counts.categories} categorías</Chip>
              <Chip>{counts.subcategories} subcategorías</Chip>
            </div>
          ) : null}
          <Link href="/admin" className={buttonStyles({ size: "sm" })}>
            Admin
          </Link>
          <ThemeToggle />
        </nav>
      </div>
      <div className="mx-auto w-[90%] max-w-[1800px] pb-2 md:hidden">
        <HeaderSearch />
      </div>
    </header>
  );
}
