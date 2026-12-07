"use client";

import { useState } from "react";
import { Pencil, Plus, Tag as TagIcon, Trash2 } from "lucide-react";
import { apiRequest } from "@/lib/api-client";
import { Button } from "@/components/ui/button";
import { Chip } from "@/components/ui/chip";
import { EmptyState } from "@/components/ui/empty-state";
import { Field, Input } from "@/components/ui/field";
import { Modal } from "@/components/ui/modal";
import { useToast } from "@/components/ui/toast";

export type AdminTag = {
  id: string;
  name: string;
  slug: string;
  color: string;
  skillCount: number;
};

const DEFAULT_COLOR = "#0078D7";

function TagForm({
  initial,
  onCancel,
  onSaved,
}: {
  initial?: AdminTag;
  onCancel: () => void;
  onSaved: (tag: AdminTag, created: boolean) => void;
}) {
  const { toast } = useToast();
  const [name, setName] = useState(initial?.name ?? "");
  const [color, setColor] = useState(initial?.color ?? DEFAULT_COLOR);
  const [hex, setHex] = useState(initial?.color ?? DEFAULT_COLOR);
  const [saving, setSaving] = useState(false);

  function updateHex(next: string) {
    setHex(next);
    if (/^#[0-9a-fA-F]{6}$/.test(next.trim())) {
      setColor(next.trim().toUpperCase());
    }
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!name.trim() || saving) return;

    setSaving(true);
    try {
      if (initial) {
        const { tag } = await apiRequest<{ tag: AdminTag }>(
          `/api/admin/tags/${initial.id}`,
          {
            method: "PATCH",
            body: JSON.stringify({ name, color }),
          },
        );
        onSaved({ ...tag, skillCount: initial.skillCount }, false);
        toast({ title: "Tag actualizado", variant: "success" });
      } else {
        const { tag } = await apiRequest<{ tag: AdminTag }>("/api/admin/tags", {
          method: "POST",
          body: JSON.stringify({ name, color }),
        });
        onSaved({ ...tag, skillCount: 0 }, true);
        toast({ title: "Tag creado", variant: "success" });
      }
    } catch (cause) {
      toast({
        title: "No se pudo guardar",
        description: cause instanceof Error ? cause.message : undefined,
        variant: "danger",
      });
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <Field label="Nombre" htmlFor="tag-name">
        <Input
          id="tag-name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="Ej. Animación"
          maxLength={60}
          autoFocus
        />
      </Field>

      <Field
        label="Color del borde inferior"
        htmlFor="tag-color"
        hint="Se pinta el borde inferior completo del chip en la vista pública."
      >
        <div className="flex items-center gap-2">
          <input
            id="tag-color"
            type="color"
            value={color}
            onChange={(event) => {
              setColor(event.target.value.toUpperCase());
              setHex(event.target.value.toUpperCase());
            }}
            className="h-9 w-12 cursor-pointer rounded-retro border border-line bg-panel p-1"
          />
          <Input
            value={hex}
            onChange={(event) => updateHex(event.target.value)}
            placeholder="#0078D7"
            className="font-mono"
            maxLength={7}
          />
        </div>
      </Field>

      <div className="flex items-center gap-2">
        <span className="font-mono text-[10px] uppercase tracking-wider text-muted">
          Vista previa:
        </span>
        <Chip color={color}>{name || "Tag"}</Chip>
      </div>

      <div className="flex justify-end gap-2 border-t border-line pt-3">
        <Button type="button" size="sm" variant="ghost" onClick={onCancel}>
          Cancelar
        </Button>
        <Button type="submit" size="sm" variant="accent" disabled={saving || !name.trim()}>
          {saving ? "Guardando…" : "Guardar"}
        </Button>
      </div>
    </form>
  );
}

export function TagsManager({ initialTags }: { initialTags: AdminTag[] }) {
  const { toast } = useToast();
  const [tags, setTags] = useState<AdminTag[]>(initialTags);
  const [editing, setEditing] = useState<AdminTag | null>(null);
  const [creating, setCreating] = useState(false);
  const [deleting, setDeleting] = useState<AdminTag | null>(null);
  const [busy, setBusy] = useState(false);

  function upsert(tag: AdminTag, created: boolean) {
    setTags((current) => {
      const next = created
        ? [...current, tag]
        : current.map((item) => (item.id === tag.id ? tag : item));
      return next.sort((a, b) => a.name.localeCompare(b.name, "es"));
    });
    setCreating(false);
    setEditing(null);
  }

  async function confirmDelete() {
    if (!deleting || busy) return;
    setBusy(true);
    try {
      await apiRequest(`/api/admin/tags/${deleting.id}`, { method: "DELETE" });
      setTags((current) => current.filter((tag) => tag.id !== deleting.id));
      toast({ title: "Tag eliminado", variant: "success" });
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
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="font-mono text-[10px] uppercase tracking-widest text-muted">
            Catálogo · etiquetas
          </span>
          <h1 className="mt-1 font-pixel text-xl uppercase tracking-wide">Tags</h1>
          <p className="mt-1 max-w-xl text-sm text-muted">
            Cada tag tiene un color hex que se usa como borde inferior en las
            tarjetas y fichas públicas.
          </p>
        </div>
        <Button variant="accent" onClick={() => setCreating(true)}>
          <Plus className="size-3.5" />
          Nuevo tag
        </Button>
      </div>

      {tags.length === 0 ? (
        <EmptyState
          icon={<TagIcon className="size-8" />}
          title="Sin tags todavía"
          description="Crea el primer tag y asígnale un color para usarlo en tus skills."
          action={
            <Button variant="accent" size="sm" onClick={() => setCreating(true)}>
              <Plus className="size-3.5" />
              Nuevo tag
            </Button>
          }
        />
      ) : (
        <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
          {tags.map((tag) => (
            <div
              key={tag.id}
              className="flex items-center justify-between gap-3 rounded-retro border border-line bg-panel p-3"
            >
              <div className="flex min-w-0 flex-col gap-1.5">
                <Chip color={tag.color} title={tag.color}>
                  {tag.name}
                </Chip>
                <span className="font-mono text-[10px] uppercase tracking-wider text-muted">
                  {tag.color} · {tag.skillCount}{" "}
                  {tag.skillCount === 1 ? "skill" : "skills"}
                </span>
              </div>
              <div className="flex shrink-0 items-center gap-1">
                <Button
                  size="icon"
                  variant="ghost"
                  aria-label={`Editar ${tag.name}`}
                  onClick={() => setEditing(tag)}
                >
                  <Pencil className="size-3.5" />
                </Button>
                <Button
                  size="icon"
                  variant="ghost"
                  aria-label={`Eliminar ${tag.name}`}
                  onClick={() => setDeleting(tag)}
                >
                  <Trash2 className="size-3.5" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={creating || Boolean(editing)}
        onClose={() => {
          setCreating(false);
          setEditing(null);
        }}
        title={editing ? "Editar tag" : "Nuevo tag"}
      >
        <TagForm
          initial={editing ?? undefined}
          onCancel={() => {
            setCreating(false);
            setEditing(null);
          }}
          onSaved={upsert}
        />
      </Modal>

      <Modal
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        title="Eliminar tag"
        footer={
          <>
            <Button size="sm" variant="ghost" onClick={() => setDeleting(null)}>
              Cancelar
            </Button>
            <Button
              size="sm"
              variant="danger"
              onClick={confirmDelete}
              disabled={busy}
            >
              {busy ? "Eliminando…" : "Eliminar"}
            </Button>
          </>
        }
      >
        <p className="text-sm text-muted">
          ¿Eliminar <strong className="text-ink">{deleting?.name}</strong>? Se
          quitará de todas las skills que lo usen. Esta acción no se puede
          deshacer.
        </p>
      </Modal>
    </div>
  );
}
