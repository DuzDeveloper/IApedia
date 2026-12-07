import { prisma } from "@/lib/db";
import type { EditorCategory, EditorTag } from "@/components/admin/skill-editor";

export async function loadEditorOptions(): Promise<{
  categories: EditorCategory[];
  tags: EditorTag[];
}> {
  const [categories, tags] = await Promise.all([
    prisma.category.findMany({
      orderBy: [{ order: "asc" }, { name: "asc" }],
      include: {
        subcategories: {
          orderBy: [{ order: "asc" }, { name: "asc" }],
          select: { id: true, name: true },
        },
      },
    }),
    prisma.tag.findMany({
      orderBy: { name: "asc" },
      select: { id: true, name: true, color: true },
    }),
  ]);

  return {
    categories: categories.map((category) => ({
      id: category.id,
      name: category.name,
      subcategories: category.subcategories.map((subcategory) => ({
        id: subcategory.id,
        name: subcategory.name,
      })),
    })),
    tags,
  };
}
