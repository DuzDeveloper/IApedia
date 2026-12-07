import { prisma } from "@/lib/db";
import {
  badRequest,
  cleanText,
  makeSlug,
  readJson,
  serverError,
} from "@/lib/validation";

async function uniqueCategorySlug(base: string): Promise<string> {
  let candidate = base;
  let suffix = 1;
  for (;;) {
    const existing = await prisma.category.findUnique({
      where: { slug: candidate },
      select: { id: true },
    });
    if (!existing) return candidate;
    suffix += 1;
    candidate = `${base}-${suffix}`;
  }
}

export async function GET() {
  try {
    const categories = await prisma.category.findMany({
      orderBy: [{ order: "asc" }, { name: "asc" }],
      include: {
        subcategories: {
          orderBy: [{ order: "asc" }, { name: "asc" }],
          include: { _count: { select: { skills: true } } },
        },
        _count: { select: { skills: true } },
      },
    });

    return Response.json({
      categories: categories.map((category) => ({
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
      })),
    });
  } catch {
    return serverError("No se pudieron cargar las categorías");
  }
}

export async function POST(request: Request) {
  const body = await readJson(request);
  const name = cleanText(body.name, 60);
  if (!name) return badRequest("El nombre de la categoría es obligatorio");

  try {
    const last = await prisma.category.findFirst({
      orderBy: { order: "desc" },
      select: { order: true },
    });
    const category = await prisma.category.create({
      data: {
        name,
        slug: await uniqueCategorySlug(makeSlug(name, "categoria")),
        order: (last?.order ?? 0) + 1,
      },
    });
    return Response.json({ category }, { status: 201 });
  } catch {
    return serverError("No se pudo crear la categoría");
  }
}
