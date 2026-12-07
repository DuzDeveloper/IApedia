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
    if (!name) return badRequest("El nombre de la categoría es obligatorio");
    data.name = name;
    data.slug = makeSlug(name, "categoria");
  }
  if (typeof body.order === "number" && Number.isFinite(body.order)) {
    data.order = Math.trunc(body.order);
  }

  try {
    if (data.slug) {
      let candidate = data.slug;
      let suffix = 1;
      for (;;) {
        const existing = await prisma.category.findUnique({
          where: { slug: candidate },
          select: { id: true },
        });
        if (!existing || existing.id === id) break;
        suffix += 1;
        candidate = `${data.slug}-${suffix}`;
      }
      data.slug = candidate;
    }

    const category = await prisma.category.update({ where: { id }, data });
    return Response.json({ category });
  } catch (error) {
    if (
      error instanceof Error &&
      "code" in error &&
      (error as { code?: string }).code === "P2025"
    ) {
      return notFound("Categoría no encontrada");
    }
    return serverError("No se pudo actualizar la categoría");
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  try {
    const skillCount = await prisma.skill.count({ where: { categoryId: id } });
    if (skillCount > 0) {
      return badRequest(
        "No puedes eliminar una categoría con skills. Muévelas o bórralas primero.",
      );
    }
    await prisma.category.delete({ where: { id } });
    return Response.json({ ok: true });
  } catch (error) {
    if (
      error instanceof Error &&
      "code" in error &&
      (error as { code?: string }).code === "P2025"
    ) {
      return notFound("Categoría no encontrada");
    }
    return serverError("No se pudo eliminar la categoría");
  }
}
