"use client";

import { useState } from "react";
import {
  ChevronDown,
  ChevronRight,
  FolderPlus,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import { apiRequest } from "@/lib/api-client";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Field, Input } from "@/components/ui/field";
import { Modal } from "@/components/ui/modal";
import { useToast } from "@/components/ui/toast";

export type AdminSubcategory = {
  id: string;
  name: string;
  slug: string;
  order: number;
  skillCount: number;
};

export type AdminCategory = {
  id: string;
  name: string;
  slug: string;
  order: number;
  skillCount: number;
  subcategories: AdminSubcategory[];
};

type NameFormProps = {
  label: string;
  initialName?: string;
  saving: boolean;
  onCancel: () => void;
  onSubmit: (name: string) => void;
};

function NameForm({
  label,
  initialName = "",
  saving,
  onCancel,
  onSubmit,
}: NameFormProps) {
  const [name, setName] = useState(initialName);

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        if (name.trim()) onSubmit(name.trim());
      }}
      className="flex flex-col gap-4"
    >
      <Field label={label} htmlFor="name-field">
        <Input
          id="name-field"
          value={name}
          onChange={(event) => setName(event.target.value)}
          maxLength={60}
          autoFocus
        />
      </Field>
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

export function CategoriesManager({
  initialCategories,
}: {
  initialCategories: AdminCategory[];
}) {
  const { toast } = useToast();
  const [categories, setCategories] = useState(initialCategories);
  const [expanded, setExpanded] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(initialCategories.map((category) => [category.id, true])),
  );
  const [saving, setSaving] = useState(false);

  const [newCategoryOpen, setNewCategoryOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<AdminCategory | null>(
    null,
  );
  const [deletingCategory, setDeletingCategory] =
    useState<AdminCategory | null>(null);

  const [newSubFor, setNewSubFor] = useState<AdminCategory | null>(null);
  const [editingSub, setEditingSub] = useState<{
    categoryId: string;
    subcategory: AdminSubcategory;
  } | null>(null);
  const [deletingSub, setDeletingSub] = useState<{
    categoryId: string;
    subcategory: AdminSubcategory;
  } | null>(null);

  function fail(cause: unknown) {
    toast({
      title: "Operación fallida",
      description: cause instanceof Error ? cause.message : undefined,
      variant: "danger",
    });
  }

  async function createCategory(name: string) {
    setSaving(true);
    try {
      const { category } = await apiRequest<{ category: AdminCategory }>(
        "/api/admin/categories",
        { method: "POST", body: JSON.stringify({ name }) },
      );
      setCategories((current) => [
        ...current,
        { ...category, skillCount: 0, subcategories: [] },
      ]);
      setExpanded((current) => ({ ...current, [category.id]: true }));
      setNewCategoryOpen(false);
      toast({ title: "Categoría creada", variant: "success" });
    } catch (cause) {
      fail(cause);
    } finally {
      setSaving(false);
    }
  }

  async function renameCategory(category: AdminCategory, name: string) {
    setSaving(true);
    try {
      await apiRequest(`/api/admin/categories/${category.id}`, {
        method: "PATCH",
        body: JSON.stringify({ name }),
      });
      setCategories((current) =>
        current.map((item) =>
          item.id === category.id ? { ...item, name } : item,
        ),
      );
      setEditingCategory(null);
      toast({ title: "Categoría actualizada", variant: "success" });
    } catch (cause) {
      fail(cause);
    } finally {
      setSaving(false);
    }
  }

  async function deleteCategory() {
    if (!deletingCategory) return;
    setSaving(true);
    try {
      await apiRequest(`/api/admin/categories/${deletingCategory.id}`, {
        method: "DELETE",
      });
      setCategories((current) =>
        current.filter((item) => item.id !== deletingCategory.id),
      );
      setDeletingCategory(null);
      toast({ title: "Categoría eliminada", variant: "success" });
    } catch (cause) {
      fail(cause);
    } finally {
      setSaving(false);
    }
  }

  async function createSubcategory(category: AdminCategory, name: string) {
    setSaving(true);
    try {
      const { subcategory } = await apiRequest<{
        subcategory: AdminSubcategory;
      }>("/api/admin/subcategories", {
        method: "POST",
        body: JSON.stringify({ name, categoryId: category.id }),
      });
      setCategories((current) =>
        current.map((item) =>
          item.id === category.id
            ? {
                ...item,
                subcategories: [
                  ...item.subcategories,
                  { ...subcategory, skillCount: 0 },
                ],
              }
            : item,
        ),
      );
      setNewSubFor(null);
      toast({ title: "Subcategoría creada", variant: "success" });
    } catch (cause) {
      fail(cause);
    } finally {
      setSaving(false);
    }
  }

  async function renameSubcategory(
    edit: { categoryId: string; subcategory: AdminSubcategory },
    name: string,
  ) {
    setSaving(true);
    try {
      await apiRequest(`/api/admin/subcategories/${edit.subcategory.id}`, {
        method: "PATCH",
        body: JSON.stringify({ name }),
      });
      setCategories((current) =>
        current.map((item) =>
          item.id === edit.categoryId
            ? {
                ...item,
                subcategories: item.subcategories.map((sub) =>
                  sub.id === edit.subcategory.id ? { ...sub, name } : sub,
                ),
              }
            : item,
        ),
      );
      setEditingSub(null);
      toast({ title: "Subcategoría actualizada", variant: "success" });
    } catch (cause) {
      fail(cause);
    } finally {
      setSaving(false);
    }
  }

  async function deleteSubcategory() {
    if (!deletingSub) return;
    setSaving(true);
    try {
      await apiRequest(`/api/admin/subcategories/${deletingSub.subcategory.id}`, {
        method: "DELETE",
      });
      setCategories((current) =>
        current.map((item) =>
          item.id === deletingSub.categoryId
            ? {
                ...item,
                subcategories: item.subcategories.filter(
                  (sub) => sub.id !== deletingSub.subcategory.id,
                ),
              }
            : item,
        ),
      );
      setDeletingSub(null);
      toast({ title: "Subcategoría eliminada", variant: "success" });
    } catch (cause) {
      fail(cause);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="font-mono text-[10px] uppercase tracking-widest text-muted">
            Catálogo · estructura
          </span>
          <h1 className="mt-1 font-pixel text-xl uppercase tracking-wide">
            Categorías
          </h1>
          <p className="mt-1 max-w-xl text-sm text-muted">
            Organiza el catálogo en categorías y subcategorías. Los cambios se
            reflejan en la barra lateral pública.
          </p>
        </div>
        <Button variant="accent" onClick={() => setNewCategoryOpen(true)}>
          <FolderPlus className="size-3.5" />
          Nueva categoría
        </Button>
      </div>

      {categories.length === 0 ? (
        <EmptyState
          icon={<FolderPlus className="size-8" />}
          title="Sin categorías"
          description="Crea categorías como Dev o Edición para empezar a clasificar las skills."
          action={
            <Button
              variant="accent"
              size="sm"
              onClick={() => setNewCategoryOpen(true)}
            >
              <Plus className="size-3.5" />
              Nueva categoría
            </Button>
          }
        />
      ) : (
        <div className="flex flex-col gap-2">
          {categories.map((category) => {
            const isOpen = expanded[category.id] ?? true;
            return (
              <div
                key={category.id}
                className="overflow-hidden rounded-retro border border-line bg-panel"
              >
                <div className="flex items-center gap-1 border-b border-line bg-panel-alt px-2 py-1.5">
                  <Button
                    size="icon"
                    variant="ghost"
                    aria-label={isOpen ? "Contraer" : "Expandir"}
                    onClick={() =>
                      setExpanded((current) => ({
                        ...current,
                        [category.id]: !isOpen,
                      }))
                    }
                  >
                    {isOpen ? (
                      <ChevronDown className="size-4" />
                    ) : (
                      <ChevronRight className="size-4" />
                    )}
                  </Button>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-pixel text-[11px] uppercase tracking-wider">
                      {category.name}
                    </p>
                    <p className="font-mono text-[9px] uppercase tracking-wider text-muted">
                      {category.skillCount} skills · {category.subcategories.length}{" "}
                      subcategorías
                    </p>
                  </div>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => setNewSubFor(category)}
                  >
                    <Plus className="size-3.5" />
                    Sub
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    aria-label={`Editar ${category.name}`}
                    onClick={() => setEditingCategory(category)}
                  >
                    <Pencil className="size-3.5" />
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    aria-label={`Eliminar ${category.name}`}
                    onClick={() => setDeletingCategory(category)}
                  >
                    <Trash2 className="size-3.5" />
                  </Button>
                </div>

                {isOpen ? (
                  <ul className="divide-y divide-line">
                    {category.subcategories.length === 0 ? (
                      <li className="px-4 py-3 font-mono text-[10px] uppercase tracking-wider text-muted">
                        Sin subcategorías
                      </li>
                    ) : (
                      category.subcategories.map((subcategory) => (
                        <li
                          key={subcategory.id}
                          className="flex items-center gap-2 px-4 py-2"
                        >
                          <span className="min-w-0 flex-1 truncate text-sm">
                            {subcategory.name}
                          </span>
                          <span className="font-mono text-[10px] uppercase tracking-wider text-muted">
                            {subcategory.skillCount} skills
                          </span>
                          <Button
                            size="icon"
                            variant="ghost"
                            aria-label={`Editar ${subcategory.name}`}
                            onClick={() =>
                              setEditingSub({
                                categoryId: category.id,
                                subcategory,
                              })
                            }
                          >
                            <Pencil className="size-3.5" />
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            aria-label={`Eliminar ${subcategory.name}`}
                            onClick={() =>
                              setDeletingSub({
                                categoryId: category.id,
                                subcategory,
                              })
                            }
                          >
                            <Trash2 className="size-3.5" />
                          </Button>
                        </li>
                      ))
                    )}
                  </ul>
                ) : null}
              </div>
            );
          })}
        </div>
      )}

      <Modal
        open={newCategoryOpen}
        onClose={() => setNewCategoryOpen(false)}
        title="Nueva categoría"
      >
        <NameForm
          label="Nombre de la categoría"
          saving={saving}
          onCancel={() => setNewCategoryOpen(false)}
          onSubmit={createCategory}
        />
      </Modal>

      <Modal
        open={Boolean(editingCategory)}
        onClose={() => setEditingCategory(null)}
        title="Editar categoría"
      >
        {editingCategory ? (
          <NameForm
            label="Nombre de la categoría"
            initialName={editingCategory.name}
            saving={saving}
            onCancel={() => setEditingCategory(null)}
            onSubmit={(name) => renameCategory(editingCategory, name)}
          />
        ) : null}
      </Modal>

      <Modal
        open={Boolean(newSubFor)}
        onClose={() => setNewSubFor(null)}
        title={`Nueva subcategoría${newSubFor ? ` · ${newSubFor.name}` : ""}`}
      >
        {newSubFor ? (
          <NameForm
            label="Nombre de la subcategoría"
            saving={saving}
            onCancel={() => setNewSubFor(null)}
            onSubmit={(name) => createSubcategory(newSubFor, name)}
          />
        ) : null}
      </Modal>

      <Modal
        open={Boolean(editingSub)}
        onClose={() => setEditingSub(null)}
        title="Editar subcategoría"
      >
        {editingSub ? (
          <NameForm
            label="Nombre de la subcategoría"
            initialName={editingSub.subcategory.name}
            saving={saving}
            onCancel={() => setEditingSub(null)}
            onSubmit={(name) => renameSubcategory(editingSub, name)}
          />
        ) : null}
      </Modal>

      <Modal
        open={Boolean(deletingCategory)}
        onClose={() => setDeletingCategory(null)}
        title="Eliminar categoría"
        footer={
          <>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setDeletingCategory(null)}
            >
              Cancelar
            </Button>
            <Button
              size="sm"
              variant="danger"
              onClick={deleteCategory}
              disabled={saving}
            >
              {saving ? "Eliminando…" : "Eliminar"}
            </Button>
          </>
        }
      >
        <p className="text-sm text-muted">
          ¿Eliminar{" "}
          <strong className="text-ink">{deletingCategory?.name}</strong>? Solo es
          posible si no tiene skills asignadas. Sus subcategorías también se
          eliminarán.
        </p>
      </Modal>

      <Modal
        open={Boolean(deletingSub)}
        onClose={() => setDeletingSub(null)}
        title="Eliminar subcategoría"
        footer={
          <>
            <Button size="sm" variant="ghost" onClick={() => setDeletingSub(null)}>
              Cancelar
            </Button>
            <Button
              size="sm"
              variant="danger"
              onClick={deleteSubcategory}
              disabled={saving}
            >
              {saving ? "Eliminando…" : "Eliminar"}
            </Button>
          </>
        }
      >
        <p className="text-sm text-muted">
          ¿Eliminar{" "}
          <strong className="text-ink">{deletingSub?.subcategory.name}</strong>?
          Las skills que la usen quedarán sin subcategoría.
        </p>
      </Modal>
    </div>
  );
}
