"use client";

import Link from "next/link";
import { useState } from "react";
import { Pencil, Plus, Search, Trash2 } from "lucide-react";
import { apiRequest } from "@/lib/api-client";
import { Button, buttonStyles } from "@/components/ui/button";
import { Chip } from "@/components/ui/chip";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/field";
import { Modal } from "@/components/ui/modal";
import { useToast } from "@/components/ui/toast";

export type AdminSkillRow = {
  id: string;
  name: string;
  slug: string;
  status: "DRAFT" | "PUBLISHED";
  category: string;
  subcategory: string | null;
  tags: Array<{ id: string; name: string; color: string }>;
  mediaCount: number;
  updatedAt: string;
};

function formatDate(value: string): string {
  try {
    return new Intl.DateTimeFormat("es", { dateStyle: "medium" }).format(
      new Date(value),
    );
  } catch {
    return "—";
  }
}

export function SkillsList({ initialSkills }: { initialSkills: AdminSkillRow[] }) {
  const { toast } = useToast();
  const [skills, setSkills] = useState(initialSkills);
  const [query, setQuery] = useState("");
  const [deleting, setDeleting] = useState<AdminSkillRow | null>(null);
  const [busy, setBusy] = useState(false);

  const filtered = skills.filter((skill) => {
    const haystack = [skill.name, skill.category, skill.subcategory ?? "", ...skill.tags.map((tag) => tag.name)]
      .join(" ")
      .toLowerCase();
    return haystack.includes(query.trim().toLowerCase());
  });

  async function confirmDelete() {
    if (!deleting || busy) return;
    setBusy(true);
    try {
      await apiRequest(`/api/admin/skills/${deleting.id}`, { method: "DELETE" });
      setSkills((current) => current.filter((skill) => skill.id !== deleting.id));
      toast({ title: "Skill eliminada", variant: "success" });
      setDeleting(null);
    } catch (cause) {
      toast({
        title: "No se pudo eliminar",
        description: cause instanceof Error ? cause.message : undefined,
        variant: "danger",
      });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <span className="font-mono text-[10px] uppercase tracking-widest text-muted">
            Catálogo · entradas
          </span>
          <h1 className="mt-1 font-pixel text-xl uppercase tracking-wide">
            Skills
          </h1>
          <p className="mt-1 max-w-xl text-sm text-muted">
            Crea, edita y publica las entradas del catálogo, con su galería y
            secciones.
          </p>
        </div>
        <Link href="/admin/skills/new" className={buttonStyles({ variant: "accent" })}>
          <Plus className="size-3.5" />
          Nueva skill
        </Link>
      </div>

      <div className="relative max-w-sm">
        <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted" />
        <Input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Buscar por nombre, categoría o tag…"
          className="pl-8"
        />
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title={skills.length === 0 ? "Sin skills todavía" : "Sin resultados"}
          description={
            skills.length === 0
              ? "Crea la primera entrada del catálogo."
              : "Prueba con otro término de búsqueda."
          }
          action={
            skills.length === 0 ? (
              <Link href="/admin/skills/new" className={buttonStyles({ size: "sm", variant: "accent" })}>
                <Plus className="size-3.5" />
                Nueva skill
              </Link>
            ) : null
          }
        />
      ) : (
        <div className="overflow-hidden rounded-retro border border-line bg-panel">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="border-b border-line bg-panel-alt text-left font-mono text-[9px] uppercase tracking-wider text-muted">
                <th className="px-3 py-2 font-medium">Skill</th>
                <th className="hidden px-3 py-2 font-medium md:table-cell">Categoría</th>
                <th className="hidden px-3 py-2 font-medium lg:table-cell">Tags</th>
                <th className="px-3 py-2 font-medium">Estado</th>
                <th className="hidden px-3 py-2 font-medium sm:table-cell">Media</th>
                <th className="hidden px-3 py-2 font-medium xl:table-cell">Actualizada</th>
                <th className="px-3 py-2 text-right font-medium">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((skill) => (
                <tr key={skill.id} className="border-b border-line last:border-b-0">
                  <td className="px-3 py-2">
                    <Link
                      href={`/admin/skills/${skill.id}`}
                      className="font-medium underline-offset-2 hover:underline"
                    >
                      {skill.name}
                    </Link>
                    <p className="font-mono text-[10px] text-muted">/{skill.slug}</p>
                  </td>
                  <td className="hidden px-3 py-2 md:table-cell">
                    <span className="text-xs text-muted">
                      {skill.category}
                      {skill.subcategory ? ` · ${skill.subcategory}` : ""}
                    </span>
                  </td>
                  <td className="hidden px-3 py-2 lg:table-cell">
                    <div className="flex max-w-56 flex-wrap gap-1">
                      {skill.tags.slice(0, 3).map((tag) => (
                        <Chip key={tag.id} color={tag.color}>
                          {tag.name}
                        </Chip>
                      ))}
                    </div>
                  </td>
                  <td className="px-3 py-2">
                    <Chip variant={skill.status === "PUBLISHED" ? "accent" : "solid"}>
                      {skill.status === "PUBLISHED" ? "Publicada" : "Borrador"}
                    </Chip>
                  </td>
                  <td className="hidden px-3 py-2 font-mono text-xs text-muted sm:table-cell">
                    {skill.mediaCount}
                  </td>
                  <td className="hidden px-3 py-2 font-mono text-[10px] uppercase tracking-wider text-muted xl:table-cell">
                    {formatDate(skill.updatedAt)}
                  </td>
                  <td className="px-3 py-2">
                    <div className="flex items-center justify-end gap-1">
                      <Link
                        href={`/admin/skills/${skill.id}`}
                        className={buttonStyles({ size: "icon", variant: "ghost" })}
                        aria-label={`Editar ${skill.name}`}
                      >
                        <Pencil className="size-3.5" />
                      </Link>
                      <Button
                        size="icon"
                        variant="ghost"
                        aria-label={`Eliminar ${skill.name}`}
                        onClick={() => setDeleting(skill)}
                      >
                        <Trash2 className="size-3.5" />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        title="Eliminar skill"
        footer={
          <>
            <Button size="sm" variant="ghost" onClick={() => setDeleting(null)}>
              Cancelar
            </Button>
            <Button size="sm" variant="danger" onClick={confirmDelete} disabled={busy}>
              {busy ? "Eliminando…" : "Eliminar"}
            </Button>
          </>
        }
      >
        <p className="text-sm text-muted">
          ¿Eliminar <strong className="text-ink">{deleting?.name}</strong>? Se
          borrarán también su galería y secciones. Esta acción no se puede
          deshacer.
        </p>
      </Modal>
    </div>
  );
}
