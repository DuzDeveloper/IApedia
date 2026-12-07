import { prisma } from "@/lib/db";
import { parseSkillInput, ensureUniqueSkillSlug } from "@/lib/skill-input";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  try {
    const skill = await prisma.skill.findUnique({
      where: { id },
      include: {
        media: { orderBy: { order: "asc" } },
        sections: { orderBy: { order: "asc" } },
        tags: { orderBy: { order: "asc" } },
        category: { select: { id: true, name: true } },
        subcategory: { select: { id: true, name: true } },
      },
    });

    if (!skill) {
      return Response.json({ error: "Skill no encontrada" }, { status: 404 });
    }

    return Response.json({
      skill: {
        ...skill,
        tagIds: skill.tags.map((entry) => entry.tagId),
        coverIndex: skill.media.findIndex(
          (media) => media.id === skill.coverMediaId,
        ),
        tags: undefined,
      },
    });
  } catch {
    return Response.json(
      { error: "No se pudo cargar la skill" },
      { status: 500 },
    );
  }
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const parsed = await parseSkillInput(request);
  if ("error" in parsed) {
    return Response.json({ error: parsed.error }, { status: 400 });
  }
  const { input } = parsed;

  try {
    const current = await prisma.skill.findUnique({
      where: { id },
      select: { id: true },
    });
    if (!current) {
      return Response.json({ error: "Skill no encontrada" }, { status: 404 });
    }

    const category = await prisma.category.findUnique({
      where: { id: input.categoryId },
      select: { id: true },
    });
    if (!category) {
      return Response.json(
        { error: "La categoría seleccionada no existe" },
        { status: 400 },
      );
    }

    if (input.subcategoryId) {
      const subcategory = await prisma.subcategory.findUnique({
        where: { id: input.subcategoryId },
        select: { categoryId: true },
      });
      if (!subcategory || subcategory.categoryId !== input.categoryId) {
        return Response.json(
          { error: "La subcategoría no pertenece a la categoría elegida" },
          { status: 400 },
        );
      }
    }

    const slug = await ensureUniqueSkillSlug(input.slug, id);

    await prisma.$transaction(async (tx) => {
      await tx.skill.update({
        where: { id },
        data: {
          name: input.name,
          slug,
          shortDescription: input.shortDescription,
          longDescription: input.longDescription,
          repoUrl: input.repoUrl,
          status: input.status,
          categoryId: input.categoryId,
          subcategoryId: input.subcategoryId,
          coverMediaId: null,
        },
      });

      await tx.media.deleteMany({ where: { skillId: id } });
      await tx.section.deleteMany({ where: { skillId: id } });
      await tx.skillTag.deleteMany({ where: { skillId: id } });

      if (input.tagIds.length > 0) {
        await tx.skillTag.createMany({
          data: input.tagIds.map((tagId, order) => ({
            skillId: id,
            tagId,
            order,
          })),
        });
      }

      const createdMedia: Array<{ id: string }> = [];
      for (const [order, media] of input.media.entries()) {
        createdMedia.push(
          await tx.media.create({
            data: {
              skillId: id,
              publicId: media.publicId,
              url: media.url,
              thumbUrl: media.thumbUrl ?? null,
              posterUrl: media.posterUrl ?? null,
              type: media.type,
              width: media.width ?? null,
              height: media.height ?? null,
              bytes: media.bytes ?? null,
              caption: media.caption ?? null,
              order,
            },
          }),
        );
      }

      for (const [order, section] of input.sections.entries()) {
        await tx.section.create({
          data: {
            skillId: id,
            type: section.type,
            title: section.title ?? null,
            data: section.data,
            order,
          },
        });
      }

      const cover = createdMedia[input.coverIndex];
      if (cover) {
        await tx.skill.update({
          where: { id },
          data: { coverMediaId: cover.id },
        });
      }
    });

    return Response.json({ ok: true, slug });
  } catch (error) {
    if (
      error instanceof Error &&
      "code" in error &&
      ["P2003", "P2002"].includes((error as { code?: string }).code ?? "")
    ) {
      return Response.json(
        { error: "Algún tag, categoría o slug no es válido o está duplicado" },
        { status: 400 },
      );
    }
    return Response.json(
      { error: "No se pudo actualizar la skill" },
      { status: 500 },
    );
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  try {
    await prisma.skill.delete({ where: { id } });
    return Response.json({ ok: true });
  } catch (error) {
    if (
      error instanceof Error &&
      "code" in error &&
      (error as { code?: string }).code === "P2025"
    ) {
      return Response.json({ error: "Skill no encontrada" }, { status: 404 });
    }
    return Response.json(
      { error: "No se pudo eliminar la skill" },
      { status: 500 },
    );
  }
}
