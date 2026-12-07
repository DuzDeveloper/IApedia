import { prisma } from "@/lib/db";
import type { Prisma } from "@prisma/client";
import { makeSlug } from "@/lib/validation";

const SECTION_TYPES = [
  "TEXT",
  "IMAGE",
  "VIDEO",
  "CODE",
  "NOTE",
  "EXAMPLE",
  "LINKS",
] as const;

type SectionType = (typeof SECTION_TYPES)[number];

export type MediaInput = {
  publicId: string;
  url: string;
  thumbUrl?: string | null;
  posterUrl?: string | null;
  type: "IMAGE" | "VIDEO";
  width?: number | null;
  height?: number | null;
  bytes?: number | null;
  caption?: string | null;
};

export type SectionInput = {
  type: SectionType;
  title?: string | null;
  data: Prisma.InputJsonValue;
};

export type SkillInput = {
  name: string;
  slug: string;
  shortDescription: string;
  longDescription?: string | null;
  repoUrl?: string | null;
  status: "DRAFT" | "PUBLISHED";
  categoryId: string;
  subcategoryId?: string | null;
  tagIds: string[];
  coverIndex: number;
  media: MediaInput[];
  sections: SectionInput[];
};

function asString(value: unknown, max = 500): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function optionalString(value: unknown, max = 500): string | null {
  const text = asString(value, max);
  return text || null;
}

function parseMedia(raw: unknown): MediaInput[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((entry): MediaInput | null => {
      if (!entry || typeof entry !== "object") return null;
      const item = entry as Record<string, unknown>;
      const url = asString(item.url, 1000);
      const publicId = asString(item.publicId, 300);
      if (!url || !publicId) return null;
      const type = item.type === "VIDEO" ? "VIDEO" : "IMAGE";
      return {
        publicId,
        url,
        thumbUrl: optionalString(item.thumbUrl, 1000),
        posterUrl: optionalString(item.posterUrl, 1000),
        type,
        width:
          typeof item.width === "number" && Number.isFinite(item.width)
            ? Math.trunc(item.width)
            : null,
        height:
          typeof item.height === "number" && Number.isFinite(item.height)
            ? Math.trunc(item.height)
            : null,
        bytes:
          typeof item.bytes === "number" && Number.isFinite(item.bytes)
            ? Math.trunc(item.bytes)
            : null,
        caption: optionalString(item.caption, 300),
      };
    })
    .filter((entry): entry is MediaInput => entry !== null);
}

function parseSections(raw: unknown): SectionInput[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((entry): SectionInput | null => {
      if (!entry || typeof entry !== "object") return null;
      const item = entry as Record<string, unknown>;
      const type = SECTION_TYPES.includes(item.type as SectionType)
        ? (item.type as SectionType)
        : null;
      if (!type) return null;
      const data =
        item.data && typeof item.data === "object"
          ? (item.data as Prisma.InputJsonValue)
          : { text: "" };
      return {
        type,
        title: optionalString(item.title, 120),
        data,
      };
    })
    .filter((entry): entry is SectionInput => entry !== null);
}

export async function parseSkillInput(
  request: Request,
): Promise<{ input: SkillInput } | { error: string }> {
  const body = (await request.json().catch(() => null)) as Record<
    string,
    unknown
  > | null;

  if (!body) return { error: "Cuerpo de la petición inválido" };

  const name = asString(body.name, 120);
  const shortDescription = asString(body.shortDescription, 320);
  const categoryId = asString(body.categoryId, 40);

  if (!name) return { error: "El nombre es obligatorio" };
  if (!shortDescription)
    return { error: "La descripción corta es obligatoria" };
  if (!categoryId) return { error: "Selecciona una categoría" };

  const status = body.status === "PUBLISHED" ? "PUBLISHED" : "DRAFT";
  const rawSlug = asString(body.slug, 140);
  const slug = makeSlug(rawSlug || name, "skill");

  const tagIds = Array.isArray(body.tagIds)
    ? body.tagIds.filter(
        (value): value is string => typeof value === "string" && value.length > 0,
      )
    : [];

  const media = parseMedia(body.media);
  const sections = parseSections(body.sections);
  const coverIndex =
    typeof body.coverIndex === "number" &&
    Number.isInteger(body.coverIndex) &&
    body.coverIndex >= 0 &&
    body.coverIndex < media.length
      ? body.coverIndex
      : 0;

  return {
    input: {
      name,
      slug,
      shortDescription,
      longDescription: optionalString(body.longDescription, 20000),
      repoUrl: optionalString(body.repoUrl, 500),
      status,
      categoryId,
      subcategoryId: optionalString(body.subcategoryId, 40),
      tagIds,
      coverIndex,
      media,
      sections,
    },
  };
}

export async function ensureUniqueSkillSlug(
  base: string,
  ignoreId?: string,
): Promise<string> {
  let candidate = base;
  let suffix = 1;
  for (;;) {
    const existing = await prisma.skill.findUnique({
      where: { slug: candidate },
      select: { id: true },
    });
    if (!existing || existing.id === ignoreId) return candidate;
    suffix += 1;
    candidate = `${base}-${suffix}`;
  }
}
