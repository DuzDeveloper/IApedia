import { connection } from "next/server";
import { TagsManager, type AdminTag } from "@/components/admin/tags-manager";
import { prisma } from "@/lib/db";

export default async function AdminTagsPage() {
  await connection();
  let tags: AdminTag[] = [];

  try {
    const rows = await prisma.tag.findMany({
      orderBy: { name: "asc" },
      include: { _count: { select: { skills: true } } },
    });
    tags = rows.map((tag) => ({
      id: tag.id,
      name: tag.name,
      slug: tag.slug,
      color: tag.color,
      skillCount: tag._count.skills,
    }));
  } catch {
    tags = [];
  }

  return <TagsManager initialTags={tags} />;
}
