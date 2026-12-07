import { prisma } from "@/lib/db";
import {
  badRequest,
  cleanText,
  makeSlug,
  normalizeColor,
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

  const data: { name?: string; slug?: string; color?: string } = {};
  if (body.name !== undefined) {
    const name = cleanText(body.name, 60);
    if (!name) return badRequest("El nombre del tag es obligatorio");
    data.name = name;
    data.slug = makeSlug(name, "tag");
  }
  if (body.color !== undefined) {
    data.color = normalizeColor(body.color);
  }

  try {
    if (data.slug) {
      let candidate = data.slug;
      let suffix = 1;
      for (;;) {
        const existing = await prisma.tag.findUnique({
          where: { slug: candidate },
          select: { id: true },
        });
        if (!existing || existing.id === id) break;
        suffix += 1;
        candidate = `${data.slug}-${suffix}`;
      }
      data.slug = candidate;
    }

    const tag = await prisma.tag.update({ where: { id }, data });
    return Response.json({ tag });
  } catch (error) {
    if (
      error instanceof Error &&
      "code" in error &&
      (error as { code?: string }).code === "P2025"
    ) {
      return notFound("Tag no encontrado");
    }
    return serverError("No se pudo actualizar el tag");
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  try {
    await prisma.tag.delete({ where: { id } });
    return Response.json({ ok: true });
  } catch (error) {
    if (
      error instanceof Error &&
      "code" in error &&
      (error as { code?: string }).code === "P2025"
    ) {
      return notFound("Tag no encontrado");
    }
    return serverError("No se pudo eliminar el tag");
  }
}
