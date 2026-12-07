import { connection } from "next/server";
import { SkillsList, type AdminSkillRow } from "@/components/admin/skills-list";
import { prisma } from "@/lib/db";

export default async function AdminSkillsPage() {
  await connection();

  let skills: AdminSkillRow[] = [];

  try {
    const rows = await prisma.skill.findMany({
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

    skills = rows.map((skill) => ({
      id: skill.id,
      name: skill.name,
      slug: skill.slug,
      status: skill.status,
      category: skill.category.name,
      subcategory: skill.subcategory?.name ?? null,
      tags: skill.tags.map((entry) => entry.tag),
      mediaCount: skill._count.media,
      updatedAt: skill.updatedAt.toISOString(),
    }));
  } catch {
    skills = [];
  }

  return <SkillsList initialSkills={skills} />;
}
