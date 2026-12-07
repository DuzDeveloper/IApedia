"use client";

import { useMemo, useState } from "react";
import { Search, SearchX } from "lucide-react";
import { Input } from "@/components/ui/field";
import { EmptyState } from "@/components/ui/empty-state";
import { Button } from "@/components/ui/button";
import type { Category, Skill } from "@/lib/types";
import {
  CategorySidebar,
  type CategoryFilter,
} from "@/components/public/category-sidebar";
import { SkillCard } from "@/components/public/skill-card";

export function Catalog({
  categories,
  skills,
}: {
  categories: Category[];
  skills: Skill[];
}) {
  const [filter, setFilter] = useState<CategoryFilter>({
    categoryId: null,
    subcategoryId: null,
  });
  const [query, setQuery] = useState("");

  const counts = useMemo(() => {
    const map: Record<string, number> = { all: skills.length };
    for (const skill of skills) {
      map[skill.categoryId] = (map[skill.categoryId] ?? 0) + 1;
      if (skill.subcategoryId) {
        map[skill.subcategoryId] = (map[skill.subcategoryId] ?? 0) + 1;
      }
    }
    return map;
  }, [skills]);

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    return skills.filter((skill) => {
      if (filter.categoryId && skill.categoryId !== filter.categoryId) {
        return false;
      }
      if (filter.subcategoryId && skill.subcategoryId !== filter.subcategoryId) {
        return false;
      }
      if (!term) return true;
      const haystack = [
        skill.name,
        skill.shortDescription,
        ...skill.tags.map((tag) => tag.name),
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(term);
    });
  }, [skills, filter, query]);

  const activeLabel = useMemo(() => {
    if (!filter.categoryId) return "Todos";
    const category = categories.find((c) => c.id === filter.categoryId);
    if (!category) return "Todos";
    if (!filter.subcategoryId) return category.name;
    const sub = category.subcategories.find(
      (s) => s.id === filter.subcategoryId,
    );
    return sub ? `${category.name} / ${sub.name}` : category.name;
  }, [categories, filter]);

  return (
    <div className="grid gap-6 lg:grid-cols-[248px_minmax(0,1fr)] lg:items-start">
      <aside className="lg:sticky lg:top-20">
        <CategorySidebar
          categories={categories}
          value={filter}
          onChange={setFilter}
          counts={counts}
        />
      </aside>

      <section className="flex min-w-0 flex-col gap-4">
        <div className="flex flex-col gap-3 rounded-retro border border-line bg-panel p-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full sm:max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
            <Input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Buscar skill, tag o repo…"
              className="pl-9"
              aria-label="Buscar skills"
            />
          </div>
          <div className="flex items-center justify-between gap-3 sm:justify-end">
            <span className="font-mono text-[10px] uppercase tracking-wider text-muted">
              {activeLabel}
            </span>
            <span className="rounded-retro-sm border border-line bg-panel-alt px-2 py-1 font-mono text-[10px] text-ink">
              {filtered.length} / {skills.length}
            </span>
          </div>
        </div>

        {filtered.length === 0 ? (
          <EmptyState
            icon={<SearchX className="size-8" />}
            title="Sin resultados"
            description="No hay skills que coincidan con la categoría o la búsqueda. Prueba con otro filtro."
            action={
              <Button
                size="sm"
                onClick={() => {
                  setFilter({ categoryId: null, subcategoryId: null });
                  setQuery("");
                }}
              >
                Limpiar filtros
              </Button>
            }
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {filtered.map((skill) => (
              <SkillCard key={skill.id} skill={skill} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
