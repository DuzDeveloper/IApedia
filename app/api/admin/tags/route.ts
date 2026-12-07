import { prisma } from "@/lib/db";
import {
  badRequest,
  cleanText,
  makeSlug,
  normalizeColor,
  readJson,
  serverError,
} from "@/lib/validation";

async function uniqueTagSlug(base: string, ignoreId?: string): Promise<string> {
  let candidate = base;
  let suffix = 1;
  for (;;) {
    const existing = await prisma.tag.findUnique({
      where: { slug: candidate },
      select: { id: true },
    });
    if (!existing || existing.id === ignoreId) return candidate;
    suffix += 1;
    candidate = `${base}-${suffix}`;
  }
}

export async function GET() {
  try {
    const tags = await prisma.tag.findMany({
      orderBy: { name: "asc" },
      include: { _count: { select: { skills: true } } },
    });
    return Response.json({
      tags: tags.map((tag) => ({
        id: tag.id,
        name: tag.name,
        slug: tag.slug,
        color: tag.color,
        skillCount: tag._count.skills,
      })),
    });
  } catch {
    return serverError("No se pudieron cargar los tags");
  }
}

export async function POST(request: Request) {
  const body = await readJson(request);
  const name = cleanText(body.name, 60);
  if (!name) return badRequest("El nombre del tag es obligatorio");

  try {
    const slug = await uniqueTagSlug(makeSlug(name, "tag"));
    const tag = await prisma.tag.create({
      data: { name, slug, color: normalizeColor(body.color) },
    });
    return Response.json({ tag }, { status: 201 });
  } catch {
    return serverError("No se pudo crear el tag");
  }
}
