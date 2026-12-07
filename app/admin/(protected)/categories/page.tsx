import { connection } from "next/server";
import {
  CategoriesManager,
  type AdminCategory,
} from "@/components/admin/categories-manager";
import { prisma } from "@/lib/db";

export default async function AdminCategoriesPage() {
  await connection();
  let categories: AdminCategory[] = [];

  try {
    const rows = await prisma.category.findMany({
      orderBy: [{ order: "asc" }, { name: "asc" }],
      include: {
        subcategories: {
          orderBy: [{ order: "asc" }, { name: "asc" }],
          include: { _count: { select: { skills: true } } },
        },
        _count: { select: { skills: true } },
      },
    });
    categories = rows.map((category) => ({
      id: category.id,
      name: category.name,
      slug: category.slug,
      order: category.order,
      skillCount: category._count.skills,
      subcategories: category.subcategories.map((subcategory) => ({
        id: subcategory.id,
        name: subcategory.name,
        slug: subcategory.slug,
        order: subcategory.order,
        skillCount: subcategory._count.skills,
      })),
    }));
  } catch {
    categories = [];
  }

  return <CategoriesManager initialCategories={categories} />;
}
