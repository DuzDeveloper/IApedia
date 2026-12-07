import { prisma } from "@/lib/db";
import {
  badRequest,
  cleanText,
  makeSlug,
  notFound,
  readJson,
  serverError,
} from "@/lib/validation";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const body = await readJson(request);

  const data: { name?: string; slug?: string; order?: number } = {};
  if (body.name !== undefined) {
    const name = cleanText(body.name, 60);
    if (!name) return badRequest("El nombre de la subcategoría es obligatorio");
    data.name = name;
    data.slug = makeSlug(name, "subcategoria");
  }
  if (typeof body.order === "number" && Number.isFinite(body.order)) {
    data.order = Math.trunc(body.order);
  }

  try {
    const current = await prisma.subcategory.findUnique({
      where: { id },
      select: { categoryId: true },
    });
    if (!current) return notFound("Subcategoría no encontrada");

    if (data.slug) {
      let candidate = data.slug;
      let suffix = 1;
      for (;;) {
        const existing = await prisma.subcategory.findUnique({
          where: {
            categoryId_slug: { categoryId: current.categoryId, slug: candidate },
          },
          select: { id: true },
        });
        if (!existing || existing.id === id) break;
        suffix += 1;
        candidate = `${data.slug}-${suffix}`;
      }
      data.slug = candidate;
    }

    const subcategory = await prisma.subcategory.update({ where: { id }, data });
    return Response.json({ subcategory });
  } catch {
    return serverError("No se pudo actualizar la subcategoría");
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  try {
    await prisma.subcategory.delete({ where: { id } });
    return Response.json({ ok: true });
  } catch (error) {
    if (
      error instanceof Error &&
      "code" in error &&
      (error as { code?: string }).code === "P2025"
    ) {
      return notFound("Subcategoría no encontrada");
    }
    return serverError("No se pudo eliminar la subcategoría");
  }
}
