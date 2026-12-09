import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import type { Category, Skill, Tag } from "@/lib/types";

export const publicSkillInclude = {
  category: { select: { id: true, name: true, slug: true } },
  subcategory: { select: { id: true, name: true, slug: true } },
  tags: {
    orderBy: { order: "asc" },
    include: { tag: true },
  },
  media: { orderBy: { order: "asc" } },
  coverMedia: true,
  sections: { orderBy: { order: "asc" } },
} satisfies Prisma.SkillInclude;

export type PublicSkill = Prisma.SkillGetPayload<{
  include: typeof publicSkillInclude;
}>;

export async function getPublicCatalog(): Promise<{
  categories: Category[];
  skills: Skill[];
}> {
  try {
    const [categories, skills] = await Promise.all([
      prisma.category.findMany({
        orderBy: { name: "asc" },
        include: {
          subcategories: {
            orderBy: { name: "asc" },
          },
        },
      }),
      prisma.skill.findMany({
        where: { status: "PUBLISHED" },
        orderBy: { createdAt: "desc" },
        include: publicSkillInclude,
      }),
    ]);

    return {
      categories: categories.map((category) => ({
        id: category.id,
        name: category.name,
        slug: category.slug,
        subcategories: category.subcategories.map((subcategory) => ({
          id: subcategory.id,
          name: subcategory.name,
          slug: subcategory.slug,
        })),
      })),
      skills: skills.map(toCatalogSkill),
    };
  } catch {
    return { categories: [], skills: [] };
  }
}

export async function getPublicSkill(slug: string): Promise<PublicSkill | null> {
  try {
    return await prisma.skill.findFirst({
      where: { slug, status: "PUBLISHED" },
      include: publicSkillInclude,
    });
  } catch {
    return null;
  }
}

export async function getPublicCounts(): Promise<{
  skills: number;
  categories: number;
  subcategories: number;
}> {
  try {
    const [skills, categories, subcategories] = await Promise.all([
      prisma.skill.count({ where: { status: "PUBLISHED" } }),
      prisma.category.count(),
      prisma.subcategory.count(),
    ]);
    return { skills, categories, subcategories };
  } catch {
    return { skills: 0, categories: 0, subcategories: 0 };
  }
}

function toTag(tag: {
  id: string;
  name: string;
  slug: string;
  color: string;
}): Tag {
  return {
    id: tag.id,
    name: tag.name,
    slug: tag.slug,
    color: tag.color,
  };
}

export function toCatalogSkill(skill: PublicSkill): Skill {
  const cover = skill.coverMedia ?? skill.media[0];
  return {
    id: skill.id,
    slug: skill.slug,
    name: skill.name,
    shortDescription: skill.shortDescription,
    longDescription: skill.longDescription ?? undefined,
    categoryId: skill.categoryId,
    subcategoryId: skill.subcategoryId ?? undefined,
    tags: skill.tags.map((entry) => toTag(entry.tag)),
    repoUrl: skill.repoUrl ?? undefined,
    coverUrl: cover?.thumbUrl ?? cover?.url ?? undefined,
    media: skill.media.map((media) => ({
      id: media.id,
      type: media.type === "VIDEO" ? "video" : "image",
      url: media.url,
      posterUrl: media.posterUrl ?? undefined,
      caption: media.caption ?? undefined,
    })),
    status: skill.status === "PUBLISHED" ? "published" : "draft",
    createdAt: skill.createdAt.toISOString(),
  };
}
