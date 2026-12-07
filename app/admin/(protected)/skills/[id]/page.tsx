import { connection } from "next/server";
import { notFound } from "next/navigation";
import {
  SkillEditor,
  type SectionDraft,
  type SkillEditorInitial,
} from "@/components/admin/skill-editor";
import type { MediaDraft } from "@/components/admin/media-uploader";
import { loadEditorOptions } from "@/lib/admin-options";
import { prisma } from "@/lib/db";

function mapSection(section: {
  id: string;
  type: string;
  title: string | null;
  data: unknown;
}): SectionDraft {
  const data =
    section.data && typeof section.data === "object"
      ? (section.data as Record<string, unknown>)
      : {};

  return {
    key: section.id,
    type: section.type as SectionDraft["type"],
    title: section.title ?? "",
    text: typeof data.text === "string" ? data.text : "",
    language: typeof data.language === "string" ? data.language : "",
    url: typeof data.url === "string" ? data.url : "",
    caption: typeof data.caption === "string" ? data.caption : "",
  };
}

export default async function EditSkillPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  await connection();

  const [skill, options] = await Promise.all([
    prisma.skill.findUnique({
      where: { id },
      include: {
        media: { orderBy: { order: "asc" } },
        sections: { orderBy: { order: "asc" } },
        tags: { orderBy: { order: "asc" } },
      },
    }),
    loadEditorOptions(),
  ]);

  if (!skill) notFound();

  const media: MediaDraft[] = skill.media.map((item) => ({
    key: item.id,
    publicId: item.publicId,
    url: item.url,
    thumbUrl: item.thumbUrl,
    posterUrl: item.posterUrl,
    type: item.type,
    width: item.width,
    height: item.height,
    bytes: item.bytes,
    caption: item.caption,
  }));

  const coverIndex = Math.max(
    0,
    skill.media.findIndex((item) => item.id === skill.coverMediaId),
  );

  const initial: SkillEditorInitial = {
    name: skill.name,
    slug: skill.slug,
    shortDescription: skill.shortDescription,
    longDescription: skill.longDescription ?? "",
    repoUrl: skill.repoUrl ?? "",
    status: skill.status,
    categoryId: skill.categoryId,
    subcategoryId: skill.subcategoryId ?? "",
    tagIds: skill.tags.map((entry) => entry.tagId),
    coverIndex,
    media,
    sections: skill.sections.map(mapSection),
  };

  return (
    <SkillEditor
      mode="edit"
      skillId={skill.id}
      initial={initial}
      categories={options.categories}
      tags={options.tags}
    />
  );
}
