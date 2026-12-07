"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowDown,
  ArrowUp,
  ExternalLink,
  Plus,
  Save,
  Trash2,
} from "lucide-react";
import { MediaUploader, type MediaDraft } from "@/components/admin/media-uploader";
import { Button, buttonStyles } from "@/components/ui/button";
import { Chip } from "@/components/ui/chip";
import { EmptyState } from "@/components/ui/empty-state";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { Modal } from "@/components/ui/modal";
import { useToast } from "@/components/ui/toast";
import { apiRequest } from "@/lib/api-client";
import { cn, slugify } from "@/lib/utils";

export type EditorCategory = {
  id: string;
  name: string;
  subcategories: Array<{ id: string; name: string }>;
};

export type EditorTag = {
  id: string;
  name: string;
  color: string;
};

const DEFAULT_TAG_COLOR = "#0078D7";

type SectionType =
  | "TEXT"
  | "NOTE"
  | "EXAMPLE"
  | "CODE"
  | "IMAGE"
  | "VIDEO"
  | "LINKS";

export type SectionDraft = {
  key: string;
  type: SectionType;
  title: string;
  text: string;
  language: string;
  url: string;
  caption: string;
};

export type SkillEditorInitial = {
  name: string;
  slug: string;
  shortDescription: string;
  longDescription: string;
  repoUrl: string;
  status: "DRAFT" | "PUBLISHED";
  categoryId: string;
  subcategoryId: string;
  tagIds: string[];
  coverIndex: number;
  media: MediaDraft[];
  sections: SectionDraft[];
};

const SECTION_TYPE_OPTIONS: Array<{ value: SectionType; label: string }> = [
  { value: "TEXT", label: "Texto" },
  { value: "NOTE", label: "Nota" },
  { value: "EXAMPLE", label: "Ejemplo" },
  { value: "CODE", label: "Código" },
  { value: "IMAGE", label: "Imagen" },
  { value: "VIDEO", label: "Video" },
  { value: "LINKS", label: "Enlaces" },
];

function makeKey(prefix = "section"): string {
  return (
    globalThis.crypto?.randomUUID?.() ??
    `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2)}`
  );
}

function newSection(): SectionDraft {
  return {
    key: makeKey(),
    type: "TEXT",
    title: "",
    text: "",
    language: "",
    url: "",
    caption: "",
  };
}

function serializeSection(section: SectionDraft) {
  if (section.type === "CODE") {
    return {
      type: section.type,
      title: section.title,
      data: { text: section.text, language: section.language },
    };
  }
  if (section.type === "IMAGE" || section.type === "VIDEO") {
    return {
      type: section.type,
      title: section.title,
      data: { url: section.url, caption: section.caption },
    };
  }
  return {
    type: section.type,
    title: section.title,
    data: { text: section.text },
  };
}

function QuickTagForm({
  onCancel,
  onCreated,
}: {
  onCancel: () => void;
  onCreated: (tag: EditorTag) => void;
}) {
  const { toast } = useToast();
  const [name, setName] = useState("");
  const [color, setColor] = useState(DEFAULT_TAG_COLOR);
  const [hex, setHex] = useState(DEFAULT_TAG_COLOR);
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
      const { tag } = await apiRequest<{
        tag: { id: string; name: string; color: string };
      }>("/api/admin/tags", {
        method: "POST",
        body: JSON.stringify({ name: name.trim(), color }),
      });
      onCreated({ id: tag.id, name: tag.name, color: tag.color });
      toast({ title: "Tag creado", variant: "success" });
    } catch (cause) {
      toast({
        title: "No se pudo crear el tag",
        description: cause instanceof Error ? cause.message : undefined,
        variant: "danger",
      });
      setSaving(false);
    }
  }

  return (
    <form
      onSubmit={submit}
      className="mb-3 flex flex-col gap-2 rounded-retro-sm border border-dashed border-line bg-panel-alt p-2"
    >
      <div className="flex items-center gap-2">
        <input
          type="color"
          value={color}
          onChange={(event) => {
            setColor(event.target.value.toUpperCase());
            setHex(event.target.value.toUpperCase());
          }}
          aria-label="Color del tag"
          className="h-8 w-10 shrink-0 cursor-pointer rounded-retro-sm border border-line bg-panel p-0.5"
        />
        <Input
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="Nombre del nuevo tag"
          className="h-8 min-w-0 flex-1 text-xs"
          maxLength={60}
          autoFocus
        />
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Input
          value={hex}
          onChange={(event) => updateHex(event.target.value)}
          placeholder="#0078D7"
          aria-label="Color hex del tag"
          className="h-8 w-24 font-mono text-xs"
          maxLength={7}
        />
        <span className="min-w-0 flex-1">
          <Chip color={color}>{name.trim() || "Tag"}</Chip>
        </span>
        <Button type="button" size="sm" variant="ghost" onClick={onCancel}>
          Cancelar
        </Button>
        <Button
          type="submit"
          size="sm"
          variant="accent"
          disabled={saving || !name.trim()}
        >
          {saving ? "Creando…" : "Crear tag"}
        </Button>
      </div>
    </form>
  );
}

function SectionEditor({
  section,
  index,
  total,
  onChange,
  onRemove,
  onMove,
}: {
  section: SectionDraft;
  index: number;
  total: number;
  onChange: (next: SectionDraft) => void;
  onRemove: () => void;
  onMove: (direction: -1 | 1) => void;
}) {
  return (
    <div className="rounded-retro border border-line bg-panel p-3">
      <div className="flex items-center gap-2">
        <span className="grid size-6 shrink-0 place-items-center rounded-retro-sm border border-line bg-panel-alt font-mono text-[10px] text-muted">
          {index + 1}
        </span>
        <Select
          value={section.type}
          onChange={(event) =>
            onChange({ ...section, type: event.target.value as SectionType })
          }
          className="h-8 w-40 text-xs"
          aria-label="Tipo de sección"
        >
          {SECTION_TYPE_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </Select>
        <Input
          value={section.title}
          onChange={(event) => onChange({ ...section, title: event.target.value })}
          placeholder="Título (opcional)"
          className="h-8 min-w-0 flex-1 text-xs"
          maxLength={120}
        />
        <div className="flex shrink-0 items-center gap-0.5">
          <Button
            type="button"
            size="icon"
            variant="ghost"
            aria-label="Subir sección"
            disabled={index === 0}
            onClick={() => onMove(-1)}
          >
            <ArrowUp className="size-3.5" />
          </Button>
          <Button
            type="button"
            size="icon"
            variant="ghost"
            aria-label="Bajar sección"
            disabled={index === total - 1}
            onClick={() => onMove(1)}
          >
            <ArrowDown className="size-3.5" />
          </Button>
          <Button
            type="button"
            size="icon"
            variant="ghost"
            aria-label="Eliminar sección"
            onClick={onRemove}
          >
            <Trash2 className="size-3.5" />
          </Button>
        </div>
      </div>

      <div className="mt-2">
        {section.type === "CODE" ? (
          <div className="flex flex-col gap-2">
            <Input
              value={section.language}
              onChange={(event) =>
                onChange({ ...section, language: event.target.value })
              }
              placeholder="Lenguaje (ej. tsx, bash)"
              className="h-8 text-xs"
              maxLength={40}
            />
            <Textarea
              value={section.text}
              onChange={(event) => onChange({ ...section, text: event.target.value })}
              placeholder="Código…"
              className="min-h-28 font-mono text-xs"
            />
          </div>
        ) : section.type === "IMAGE" || section.type === "VIDEO" ? (
          <div className="flex flex-col gap-2">
            <Input
              value={section.url}
              onChange={(event) => onChange({ ...section, url: event.target.value })}
              placeholder="URL del archivo (Cloudinary u otra)"
              className="h-8 text-xs"
            />
            <Input
              value={section.caption}
              onChange={(event) =>
                onChange({ ...section, caption: event.target.value })
              }
              placeholder="Pie de contenido (opcional)"
              className="h-8 text-xs"
              maxLength={300}
            />
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            <Textarea
              value={section.text}
              onChange={(event) => onChange({ ...section, text: event.target.value })}
              placeholder={
                section.type === "LINKS"
                  ? "Un enlace por línea: Texto | https://ejemplo.com"
                  : "Contenido de la sección…"
              }
              className="min-h-24 text-sm"
            />
          </div>
        )}
      </div>
    </div>
  );
}

export function SkillEditor({
  mode,
  skillId,
  initial,
  categories,
  tags,
}: {
  mode: "create" | "edit";
  skillId?: string;
  initial: SkillEditorInitial;
  categories: EditorCategory[];
  tags: EditorTag[];
}) {
  const router = useRouter();
  const { toast } = useToast();

  const [name, setName] = useState(initial.name);
  const [slug, setSlug] = useState(initial.slug);
  const [slugTouched, setSlugTouched] = useState(mode === "edit");
  const [shortDescription, setShortDescription] = useState(
    initial.shortDescription,
  );
  const [longDescription, setLongDescription] = useState(
    initial.longDescription,
  );
  const [repoUrl, setRepoUrl] = useState(initial.repoUrl);
  const [status, setStatus] = useState(initial.status);
  const [categoryId, setCategoryId] = useState(initial.categoryId);
  const [subcategoryId, setSubcategoryId] = useState(initial.subcategoryId);
  const [tagIds, setTagIds] = useState<string[]>(initial.tagIds);
  const [tagList, setTagList] = useState<EditorTag[]>(tags);
  const [newTagOpen, setNewTagOpen] = useState(false);
  const [media, setMedia] = useState<MediaDraft[]>(initial.media);
  const [coverKey, setCoverKey] = useState<string | null>(
    initial.media[initial.coverIndex]?.key ?? initial.media[0]?.key ?? null,
  );
  const [sections, setSections] = useState<SectionDraft[]>(initial.sections);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const selectedCategory = useMemo(
    () => categories.find((category) => category.id === categoryId),
    [categories, categoryId],
  );

  const canSave =
    name.trim().length > 0 &&
    shortDescription.trim().length > 0 &&
    Boolean(categoryId) &&
    !uploading &&
    !saving;

  function changeName(value: string) {
    setName(value);
    if (!slugTouched) setSlug(slugify(value));
  }

  function changeCategory(value: string) {
    setCategoryId(value);
    const nextCategory = categories.find((category) => category.id === value);
    if (
      subcategoryId &&
      !nextCategory?.subcategories.some((sub) => sub.id === subcategoryId)
    ) {
      setSubcategoryId("");
    }
  }

  function toggleTag(tagId: string) {
    setTagIds((current) =>
      current.includes(tagId)
        ? current.filter((id) => id !== tagId)
        : [...current, tagId],
    );
  }

  function updateSection(key: string, next: SectionDraft) {
    setSections((current) =>
      current.map((section) => (section.key === key ? next : section)),
    );
  }

  function moveSection(key: string, direction: -1 | 1) {
    setSections((current) => {
      const index = current.findIndex((section) => section.key === key);
      const target = index + direction;
      if (index < 0 || target < 0 || target >= current.length) return current;
      const next = [...current];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  }

  async function save() {
    if (!canSave) return;
    setSaving(true);
    try {
      const coverIndex = Math.max(
        0,
        media.findIndex((item) => item.key === coverKey),
      );
      const payload = {
        name,
        slug,
        shortDescription,
        longDescription,
        repoUrl,
        status,
        categoryId,
        subcategoryId: subcategoryId || null,
        tagIds,
        coverIndex,
        media: media.map((item) => ({
          publicId: item.publicId,
          url: item.url,
          thumbUrl: item.thumbUrl ?? null,
          posterUrl: item.posterUrl ?? null,
          type: item.type,
          width: item.width ?? null,
          height: item.height ?? null,
          bytes: item.bytes ?? null,
          caption: item.caption ?? null,
        })),
        sections: sections.map(serializeSection),
      };

      if (mode === "create") {
        const result = await apiRequest<{ skill: { id: string; slug: string } }>(
          "/api/admin/skills",
          { method: "POST", body: JSON.stringify(payload) },
        );
        toast({ title: "Skill creada", variant: "success" });
        router.push(`/admin/skills/${result.skill.id}`);
        router.refresh();
      } else {
        await apiRequest(`/api/admin/skills/${skillId}`, {
          method: "PATCH",
          body: JSON.stringify(payload),
        });
        toast({ title: "Cambios guardados", variant: "success" });
        router.refresh();
      }
    } catch (cause) {
      toast({
        title: "No se pudo guardar",
        description: cause instanceof Error ? cause.message : undefined,
        variant: "danger",
      });
    } finally {
      setSaving(false);
    }
  }

  async function remove() {
    if (!skillId) return;
    setDeleting(true);
    try {
      await apiRequest(`/api/admin/skills/${skillId}`, { method: "DELETE" });
      toast({ title: "Skill eliminada", variant: "success" });
      router.push("/admin/skills");
      router.refresh();
    } catch (cause) {
      toast({
        title: "No se pudo eliminar",
        description: cause instanceof Error ? cause.message : undefined,
        variant: "danger",
      });
      setDeleting(false);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <span className="font-mono text-[10px] uppercase tracking-widest text-muted">
            {mode === "create" ? "Nueva entrada" : "Editando"}
          </span>
          <h1 className="mt-1 font-pixel text-xl uppercase tracking-wide">
            {mode === "create" ? "Crear skill" : name || "Skill"}
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            onClick={() => router.push("/admin/skills")}
          >
            Cancelar
          </Button>
          <Button variant="accent" onClick={save} disabled={!canSave}>
            <Save className="size-3.5" />
            {saving ? "Guardando…" : "Guardar"}
          </Button>
        </div>
      </div>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_300px]">
        <div className="flex min-w-0 flex-col gap-4">
          <section className="rounded-retro border border-line bg-panel">
            <header className="border-b border-line bg-panel-alt px-3 py-2">
              <h2 className="font-pixel text-[10px] uppercase tracking-wider">
                Información básica
              </h2>
            </header>
            <div className="flex flex-col gap-3 p-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Nombre" htmlFor="skill-name">
                  <Input
                    id="skill-name"
                    value={name}
                    onChange={(event) => changeName(event.target.value)}
                    maxLength={120}
                    placeholder="Ej. Framer Motion"
                  />
                </Field>
                <Field label="Slug" htmlFor="skill-slug" hint="URL pública: /skill/slug">
                  <Input
                    id="skill-slug"
                    value={slug}
                    onChange={(event) => {
                      setSlugTouched(true);
                      setSlug(slugify(event.target.value));
                    }}
                    maxLength={140}
                    className="font-mono"
                  />
                </Field>
              </div>

              <Field
                label="Descripción corta"
                htmlFor="skill-short"
                hint="Aparece en la tarjeta del catálogo."
              >
                <Textarea
                  id="skill-short"
                  value={shortDescription}
                  onChange={(event) => setShortDescription(event.target.value)}
                  maxLength={320}
                  className="min-h-20"
                />
              </Field>

              <Field
                label="Descripción larga"
                htmlFor="skill-long"
                hint="Texto libre para la ficha (opcional)."
              >
                <Textarea
                  id="skill-long"
                  value={longDescription}
                  onChange={(event) => setLongDescription(event.target.value)}
                  className="min-h-28"
                />
              </Field>

              <Field label="Repositorio GitHub" htmlFor="skill-repo">
                <Input
                  id="skill-repo"
                  value={repoUrl}
                  onChange={(event) => setRepoUrl(event.target.value)}
                  placeholder="https://github.com/usuario/repo"
                  className="font-mono text-xs"
                />
              </Field>
            </div>
          </section>

          <section className="rounded-retro border border-line bg-panel">
            <header className="border-b border-line bg-panel-alt px-3 py-2">
              <h2 className="font-pixel text-[10px] uppercase tracking-wider">
                Media · portada y galería
              </h2>
            </header>
            <div className="p-3">
              <MediaUploader
                value={media}
                onChange={setMedia}
                coverKey={coverKey}
                onCoverChange={setCoverKey}
                onUploadingChange={setUploading}
                disabled={saving}
              />
            </div>
          </section>

          <section className="rounded-retro border border-line bg-panel">
            <header className="flex items-center justify-between gap-2 border-b border-line bg-panel-alt px-3 py-2">
              <h2 className="font-pixel text-[10px] uppercase tracking-wider">
                Secciones
              </h2>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => setSections((current) => [...current, newSection()])}
              >
                <Plus className="size-3.5" />
                Añadir sección
              </Button>
            </header>
            <div className="flex flex-col gap-2 p-3">
              {sections.length === 0 ? (
                <EmptyState
                  title="Sin secciones"
                  description="Añade bloques de texto, notas, ejemplos, código o enlaces para completar la ficha."
                  className="py-8"
                />
              ) : (
                sections.map((section, index) => (
                  <SectionEditor
                    key={section.key}
                    section={section}
                    index={index}
                    total={sections.length}
                    onChange={(next) => updateSection(section.key, next)}
                    onRemove={() =>
                      setSections((current) =>
                        current.filter((entry) => entry.key !== section.key),
                      )
                    }
                    onMove={(direction) => moveSection(section.key, direction)}
                  />
                ))
              )}
            </div>
          </section>
        </div>

        <aside className="flex flex-col gap-4">
          <section className="rounded-retro border border-line bg-panel">
            <header className="border-b border-line bg-panel-alt px-3 py-2">
              <h2 className="font-pixel text-[10px] uppercase tracking-wider">
                Publicación
              </h2>
            </header>
            <div className="flex flex-col gap-3 p-3">
              <Field label="Estado" htmlFor="skill-status">
                <Select
                  id="skill-status"
                  value={status}
                  onChange={(event) =>
                    setStatus(event.target.value as "DRAFT" | "PUBLISHED")
                  }
                >
                  <option value="DRAFT">Borrador</option>
                  <option value="PUBLISHED">Publicada</option>
                </Select>
              </Field>

              <Field label="Categoría" htmlFor="skill-category">
                <Select
                  id="skill-category"
                  value={categoryId}
                  onChange={(event) => changeCategory(event.target.value)}
                >
                  <option value="">Selecciona…</option>
                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </Select>
              </Field>

              <Field label="Subcategoría" htmlFor="skill-subcategory">
                <Select
                  id="skill-subcategory"
                  value={subcategoryId}
                  onChange={(event) => setSubcategoryId(event.target.value)}
                  disabled={!selectedCategory}
                >
                  <option value="">Sin subcategoría</option>
                  {selectedCategory?.subcategories.map((subcategory) => (
                    <option key={subcategory.id} value={subcategory.id}>
                      {subcategory.name}
                    </option>
                  ))}
                </Select>
              </Field>

              {slug ? (
                <a
                  href={`/skill/${slug}`}
                  target="_blank"
                  rel="noreferrer noopener"
                  className={buttonStyles({ size: "sm", variant: "ghost", className: "w-full" })}
                >
                  <ExternalLink className="size-3.5" />
                  Ver ficha pública
                </a>
              ) : null}
            </div>
          </section>

          <section className="rounded-retro border border-line bg-panel">
            <header className="flex items-center justify-between gap-2 border-b border-line bg-panel-alt px-3 py-2">
              <h2 className="font-pixel text-[10px] uppercase tracking-wider">
                Tags
              </h2>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => setNewTagOpen((open) => !open)}
                aria-expanded={newTagOpen}
              >
                <Plus className="size-3.5" />
                {newTagOpen ? "Cerrar" : "Nuevo tag"}
              </Button>
            </header>
            <div className="p-3">
              {newTagOpen ? (
                <QuickTagForm
                  onCancel={() => setNewTagOpen(false)}
                  onCreated={(tag) => {
                    setTagList((current) =>
                      [...current, tag].sort((a, b) =>
                        a.name.localeCompare(b.name, "es"),
                      ),
                    );
                    setTagIds((current) =>
                      current.includes(tag.id) ? current : [...current, tag.id],
                    );
                    setNewTagOpen(false);
                  }}
                />
              ) : null}

              {tagList.length === 0 ? (
                <p className="text-xs text-muted">
                  Todavía no hay tags.{" "}
                  <button
                    type="button"
                    onClick={() => setNewTagOpen(true)}
                    className="font-semibold text-ink underline underline-offset-2"
                  >
                    Crea el primero
                  </button>
                  .
                </p>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {tagList.map((tag) => {
                    const active = tagIds.includes(tag.id);
                    return (
                      <button
                        key={tag.id}
                        type="button"
                        onClick={() => toggleTag(tag.id)}
                        aria-pressed={active}
                        className={cn(
                          "rounded-retro-sm border px-1.5 py-1 transition-colors",
                          active ? "border-ink bg-panel-alt" : "border-transparent",
                        )}
                        title={tag.color}
                      >
                        <Chip color={tag.color}>{tag.name}</Chip>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </section>

          {mode === "edit" && skillId ? (
            <section className="rounded-retro border border-line bg-panel p-3">
              <h2 className="font-pixel text-[10px] uppercase tracking-wider">
                Zona de riesgo
              </h2>
              <p className="mt-1 text-xs text-muted">
                Eliminar la skill borra también su galería y secciones de la base
                de datos.
              </p>
              <Button
                variant="danger"
                size="sm"
                className="mt-2 w-full"
                onClick={() => setConfirmDelete(true)}
              >
                <Trash2 className="size-3.5" />
                Eliminar skill
              </Button>
            </section>
          ) : null}
        </aside>
      </div>

      <Modal
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        title="Eliminar skill"
        footer={
          <>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setConfirmDelete(false)}
            >
              Cancelar
            </Button>
            <Button
              size="sm"
              variant="danger"
              onClick={remove}
              disabled={deleting}
            >
              {deleting ? "Eliminando…" : "Eliminar"}
            </Button>
          </>
        }
      >
        <p className="text-sm text-muted">
          ¿Eliminar <strong className="text-ink">{name}</strong>? Esta acción no
          se puede deshacer.
        </p>
      </Modal>
    </div>
  );
}
