"use client";

import { useState } from "react";
import { LayoutTemplate, Plus, Trash2 } from "lucide-react";
import { apiRequest } from "@/lib/api-client";
import { Button } from "@/components/ui/button";
import { Chip } from "@/components/ui/chip";
import { EmptyState } from "@/components/ui/empty-state";
import { Field, Input, Textarea } from "@/components/ui/field";
import { Modal } from "@/components/ui/modal";
import { useToast } from "@/components/ui/toast";

export type AdminTemplate = {
  id: string;
  name: string;
  description: string | null;
  sectionCount: number;
  isBuiltin: boolean;
};

function CreateTemplateForm({
  onCancel,
  onCreated,
}: {
  onCancel: () => void;
  onCreated: (template: AdminTemplate) => void;
}) {
  const { toast } = useToast();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [saving, setSaving] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!name.trim() || saving) return;
    setSaving(true);
    try {
      const { template } = await apiRequest<{
        template: { id: string; name: string; description: string | null };
      }>("/api/admin/templates", {
        method: "POST",
        body: JSON.stringify({
          name,
          description,
          sections: [
            { type: "TEXT", title: "Introducción", data: { text: "" } },
            { type: "TEXT", title: "Ejemplo", data: { text: "" } },
          ],
        }),
      });
      onCreated({
        id: template.id,
        name: template.name,
        description: template.description,
        sectionCount: 2,
        isBuiltin: false,
      });
      toast({ title: "Plantilla creada", variant: "success" });
    } catch (cause) {
      toast({
        title: "No se pudo crear",
        description: cause instanceof Error ? cause.message : undefined,
        variant: "danger",
      });
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <Field label="Nombre" htmlFor="template-name">
        <Input
          id="template-name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="Ej. Ficha de herramienta"
          maxLength={80}
          autoFocus
        />
      </Field>
      <Field label="Descripción" htmlFor="template-description">
        <Textarea
          id="template-description"
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          maxLength={300}
          className="min-h-20"
          placeholder="Para qué sirve esta plantilla…"
        />
      </Field>
      <div className="flex justify-end gap-2 border-t border-line pt-3">
        <Button type="button" size="sm" variant="ghost" onClick={onCancel}>
          Cancelar
        </Button>
        <Button type="submit" size="sm" variant="accent" disabled={saving || !name.trim()}>
          {saving ? "Guardando…" : "Crear"}
        </Button>
      </div>
    </form>
  );
}

export function TemplatesManager({
  initialTemplates,
}: {
  initialTemplates: AdminTemplate[];
}) {
  const { toast } = useToast();
  const [templates, setTemplates] = useState(initialTemplates);
  const [creating, setCreating] = useState(false);
  const [deleting, setDeleting] = useState<AdminTemplate | null>(null);
  const [busy, setBusy] = useState(false);

  async function confirmDelete() {
    if (!deleting || busy) return;
    setBusy(true);
    try {
      await apiRequest(`/api/admin/templates/${deleting.id}`, { method: "DELETE" });
      setTemplates((current) => current.filter((item) => item.id !== deleting.id));
      setDeleting(null);
      toast({ title: "Plantilla eliminada", variant: "success" });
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
            Editor · estructura
          </span>
          <h1 className="mt-1 font-pixel text-xl uppercase tracking-wide">
            Plantillas
          </h1>
          <p className="mt-1 max-w-xl text-sm text-muted">
            Plantillas de secciones reutilizables al crear una skill. Las
            integradas no se pueden eliminar.
          </p>
        </div>
        <Button variant="accent" onClick={() => setCreating(true)}>
          <Plus className="size-3.5" />
          Nueva plantilla
        </Button>
      </div>

      {templates.length === 0 ? (
        <EmptyState
          icon={<LayoutTemplate className="size-8" />}
          title="Sin plantillas"
          description="Crea una plantilla con secciones base para reutilizarla en tus skills."
          action={
            <Button variant="accent" size="sm" onClick={() => setCreating(true)}>
              <Plus className="size-3.5" />
              Nueva plantilla
            </Button>
          }
        />
      ) : (
        <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
          {templates.map((template) => (
            <div
              key={template.id}
              className="flex flex-col gap-2 rounded-retro border border-line bg-panel p-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{template.name}</p>
                  <p className="mt-0.5 font-mono text-[10px] uppercase tracking-wider text-muted">
                    {template.sectionCount} secciones
                  </p>
                </div>
                {template.isBuiltin ? (
                  <Chip variant="solid">Integrada</Chip>
                ) : (
                  <Button
                    size="icon"
                    variant="ghost"
                    aria-label={`Eliminar ${template.name}`}
                    onClick={() => setDeleting(template)}
                  >
                    <Trash2 className="size-3.5" />
                  </Button>
                )}
              </div>
              {template.description ? (
                <p className="line-clamp-2 text-xs text-muted">
                  {template.description}
                </p>
              ) : null}
            </div>
          ))}
        </div>
      )}

      <Modal
        open={creating}
        onClose={() => setCreating(false)}
        title="Nueva plantilla"
      >
        <CreateTemplateForm
          onCancel={() => setCreating(false)}
          onCreated={(template) => {
            setTemplates((current) => [...current, template]);
            setCreating(false);
          }}
        />
      </Modal>

      <Modal
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        title="Eliminar plantilla"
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
          ¿Eliminar{" "}
          <strong className="text-ink">{deleting?.name}</strong>? Esta acción no
          se puede deshacer.
        </p>
      </Modal>
    </div>
  );
}
