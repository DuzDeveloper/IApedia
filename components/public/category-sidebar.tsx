"use client";

import { useState } from "react";
import {
  ChevronDown,
  ChevronRight,
  Folder,
  FolderOpen,
  LayoutGrid,
} from "lucide-react";
import type { Category } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Window } from "@/components/ui/window";

export type CategoryFilter = {
  categoryId: string | null;
  subcategoryId: string | null;
};

function ItemButton({
  active,
  depth = 0,
  onClick,
  icon,
  label,
  count,
  expandable,
  expanded,
  onToggleExpand,
}: {
  active: boolean;
  depth?: number;
  onClick: () => void;
  icon: React.ReactNode;
  label: string;
  count?: number;
  expandable?: boolean;
  expanded?: boolean;
  onToggleExpand?: () => void;
}) {
  return (
    <div
      className={cn(
        "flex items-center rounded-retro-sm border",
        active
          ? "border-line bg-accent text-accent-ink"
          : "border-transparent text-ink hover:bg-panel-alt",
      )}
    >
      <button
        type="button"
        onClick={onClick}
        className={cn(
          "flex min-w-0 flex-1 items-center gap-2 px-2 py-1.5 text-left font-mono text-[11px] uppercase tracking-wide",
          depth > 0 && "pl-7",
        )}
        aria-current={active ? "page" : undefined}
      >
        {icon}
        <span className="truncate">{label}</span>
        {typeof count === "number" ? (
          <span
            className={cn(
              "ml-auto pl-2 font-mono text-[10px]",
              active ? "text-accent-ink/80" : "text-muted",
            )}
          >
            {count}
          </span>
        ) : null}
      </button>
      {expandable ? (
        <button
          type="button"
          onClick={onToggleExpand}
          aria-label={expanded ? "Contraer" : "Expandir"}
          aria-expanded={expanded}
          className={cn(
            "mr-1 inline-flex size-6 shrink-0 items-center justify-center rounded-retro-sm border border-transparent",
            active ? "hover:bg-black/10" : "hover:border-line",
          )}
        >
          {expanded ? (
            <ChevronDown className="size-3.5" />
          ) : (
            <ChevronRight className="size-3.5" />
          )}
        </button>
      ) : null}
    </div>
  );
}

export function CategorySidebar({
  categories,
  value,
  onChange,
  counts,
}: {
  categories: Category[];
  value: CategoryFilter;
  onChange: (next: CategoryFilter) => void;
  counts: Record<string, number>;
}) {
  const [expanded, setExpanded] = useState<Set<string>>(
    () => new Set(categories.map((category) => category.id)),
  );

  function toggleExpanded(categoryId: string) {
    setExpanded((current) => {
      const next = new Set(current);
      if (next.has(categoryId)) next.delete(categoryId);
      else next.add(categoryId);
      return next;
    });
  }

  return (
    <Window title="Categorías" bodyClassName="p-2">
      <nav className="flex flex-col gap-0.5">
        <ItemButton
          active={!value.categoryId}
          label="Todos"
          count={counts.all ?? 0}
          icon={<LayoutGrid className="size-3.5 shrink-0" />}
          onClick={() => onChange({ categoryId: null, subcategoryId: null })}
        />

        {categories.map((category) => {
          const isExpanded = expanded.has(category.id);
          const isActive =
            value.categoryId === category.id && !value.subcategoryId;
          return (
            <div key={category.id} className="flex flex-col gap-0.5">
              <ItemButton
                active={isActive}
                label={category.name}
                count={counts[category.id] ?? 0}
                icon={
                  isExpanded ? (
                    <FolderOpen className="size-3.5 shrink-0" />
                  ) : (
                    <Folder className="size-3.5 shrink-0" />
                  )
                }
                expandable
                expanded={isExpanded}
                onToggleExpand={() => toggleExpanded(category.id)}
                onClick={() => {
                  onChange({ categoryId: category.id, subcategoryId: null });
                  if (!isExpanded) toggleExpanded(category.id);
                }}
              />

              {isExpanded
                ? category.subcategories.map((subcategory) => (
                    <ItemButton
                      key={subcategory.id}
                      depth={1}
                      active={value.subcategoryId === subcategory.id}
                      label={subcategory.name}
                      count={counts[subcategory.id] ?? 0}
                      icon={<span aria-hidden="true">›</span>}
                      onClick={() =>
                        onChange({
                          categoryId: category.id,
                          subcategoryId: subcategory.id,
                        })
                      }
                    />
                  ))
                : null}
            </div>
          );
        })}
      </nav>

      <p className="mt-3 border-t border-dashed border-line px-1 pt-2 font-mono text-[9px] uppercase tracking-widest text-muted">
        {categories.length} categorías ·{" "}
        {categories.reduce((sum, c) => sum + c.subcategories.length, 0)}{" "}
        subcategorías
      </p>
    </Window>
  );
}
