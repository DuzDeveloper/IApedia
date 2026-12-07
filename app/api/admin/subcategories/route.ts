import { prisma } from "@/lib/db";
import {
  badRequest,
  cleanText,
  makeSlug,
  readJson,
  serverError,
} from "@/lib/validation";

export async function POST(request: Request) {
  const body = await readJson(request);
  const name = cleanText(body.name, 60);
  const categoryId = cleanText(body.categoryId, 40);
  if (!name) return badRequest("El nombre de la subcategoría es obligatorio");
  if (!categoryId) return badRequest("Falta la categoría");

  try {
    const base = makeSlug(name, "subcategoria");
    let candidate = base;
    let suffix = 1;
    for (;;) {
      const existing = await prisma.subcategory.findUnique({
        where: { categoryId_slug: { categoryId, slug: candidate } },
        select: { id: true },
      });
      if (!existing) break;
      suffix += 1;
      candidate = `${base}-${suffix}`;
    }

    const last = await prisma.subcategory.findFirst({
      where: { categoryId },
      orderBy: { order: "desc" },
      select: { order: true },
    });

    const subcategory = await prisma.subcategory.create({
      data: {
        name,
        slug: candidate,
        categoryId,
        order: (last?.order ?? 0) + 1,
      },
    });
    return Response.json({ subcategory }, { status: 201 });
  } catch {
    return serverError("No se pudo crear la subcategoría");
  }
}
