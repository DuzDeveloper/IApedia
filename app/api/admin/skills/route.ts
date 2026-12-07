import { prisma } from "@/lib/db";
import { parseSkillInput, ensureUniqueSkillSlug } from "@/lib/skill-input";

export async function GET() {
  try {
    const skills = await prisma.skill.findMany({
      orderBy: { updatedAt: "desc" },
      include: {
        category: { select: { name: true } },
        subcategory: { select: { name: true } },
        tags: {
          orderBy: { order: "asc" },
          include: { tag: { select: { id: true, name: true, color: true } } },
        },
        _count: { select: { media: true } },
      },
    });

    return Response.json({
      skills: skills.map((skill) => ({
        id: skill.id,
        name: skill.name,
        slug: skill.slug,
        status: skill.status,
        category: skill.category.name,
        subcategory: skill.subcategory?.name ?? null,
        tags: skill.tags.map((entry) => entry.tag),
        mediaCount: skill._count.media,
        updatedAt: skill.updatedAt,
      })),
    });
  } catch {
    return Response.json(
      { error: "No se pudieron cargar las skills" },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  const parsed = await parseSkillInput(request);
  if ("error" in parsed) {
    return Response.json({ error: parsed.error }, { status: 400 });
  }
  const { input } = parsed;

  try {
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

    const slug = await ensureUniqueSkillSlug(input.slug);

    const skill = await prisma.skill.create({
      data: {
        name: input.name,
        slug,
        shortDescription: input.shortDescription,
        longDescription: input.longDescription,
        repoUrl: input.repoUrl,
        status: input.status,
        categoryId: input.categoryId,
        subcategoryId: input.subcategoryId,
        tags: {
          create: input.tagIds.map((tagId, order) => ({ tagId, order })),
        },
        media: {
          create: input.media.map((media, order) => ({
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
          })),
        },
        sections: {
          create: input.sections.map((section, order) => ({
            type: section.type,
            title: section.title ?? null,
            data: section.data,
            order,
          })),
        },
      },
      include: { media: { orderBy: { order: "asc" } } },
    });

    const cover = skill.media[input.coverIndex];
    if (cover) {
      await prisma.skill.update({
        where: { id: skill.id },
        data: { coverMediaId: cover.id },
      });
    }

    return Response.json({ skill: { id: skill.id, slug: skill.slug } }, { status: 201 });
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
    return Response.json({ error: "No se pudo crear la skill" }, { status: 500 });
  }
}
