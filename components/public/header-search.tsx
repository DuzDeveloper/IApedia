"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/field";

export function HeaderSearch() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const value = pathname === "/" ? (searchParams.get("q") ?? "") : "";

  function setQuery(next: string) {
    const params = new URLSearchParams(searchParams.toString());
    if (next.trim()) params.set("q", next);
    else params.delete("q");
    params.delete("page");
    const qs = params.toString();
    router.replace(`/${qs ? `?${qs}` : ""}`);
  }

  return (
    <div className="relative w-full max-w-md">
      <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
      <Input
        value={value}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="Buscar skill, tag o repo…"
        className="h-8 pl-9 text-[12px]"
        aria-label="Buscar skills"
      />
    </div>
  );
}
