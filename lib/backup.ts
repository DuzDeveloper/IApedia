import { prisma } from "@/lib/db";

export const BACKUP_FORMAT = "iapedia-backup";
export const BACKUP_VERSION = 1;

export type BackupMediaEntry = {
  type: "IMAGE" | "VIDEO";
  source: "media" | "section";
  skillId: string | null;
  skillName: string | null;
  publicId: string | null;
  url: string;
  thumbUrl: string | null;
  posterUrl: string | null;
  bytes: number | null;
  width: number | null;
  height: number | null;
  caption: string | null;
};

type SectionLike = {
  skillId: string;
  type: string;
  data: unknown;
};

function sectionMediaUrl(data: unknown): string | null {
  if (!data || typeof data !== "object") return null;
  const url = (data as { url?: unknown }).url;
  return typeof url === "string" && url.trim() ? url.trim() : null;
}

function sectionCaption(data: unknown): string | null {
  if (!data || typeof data !== "object") return null;
  const caption = (data as { caption?: unknown }).caption;
  return typeof caption === "string" && caption.trim() ? caption.trim() : null;
}

export function cloudinaryAttachmentUrl(url: string): string {
  if (!url.includes("/upload/") || url.includes("/upload/fl_attachment")) {
    return url;
  }
  return url.replace("/upload/", "/upload/fl_attachment/");
}

export async function collectBackup() {
  const generatedAt = new Date();
  const [
    categories,
    subcategories,
    skills,
    tags,
    skillTags,
    media,
    sections,
    templates,
  ] = await prisma.$transaction([
    prisma.category.findMany({ orderBy: [{ order: "asc" }, { name: "asc" }] }),
    prisma.subcategory.findMany({
      orderBy: [{ categoryId: "asc" }, { order: "asc" }, { name: "asc" }],
    }),
    prisma.skill.findMany({ orderBy: [{ createdAt: "asc" }, { name: "asc" }] }),
    prisma.tag.findMany({ orderBy: { name: "asc" } }),
    prisma.skillTag.findMany({ orderBy: [{ skillId: "asc" }, { order: "asc" }] }),
    prisma.media.findMany({ orderBy: [{ skillId: "asc" }, { order: "asc" }] }),
    prisma.section.findMany({ orderBy: [{ skillId: "asc" }, { order: "asc" }] }),
    prisma.template.findMany({ orderBy: [{ isBuiltin: "desc" }, { name: "asc" }] }),
  ]);

  const skillNames = new Map(skills.map((skill) => [skill.id, skill.name]));

  const mediaManifest: BackupMediaEntry[] = media.map((item) => ({
    type: item.type,
    source: "media",
    skillId: item.skillId,
    skillName: skillNames.get(item.skillId) ?? null,
    publicId: item.publicId,
    url: item.url,
    thumbUrl: item.thumbUrl,
    posterUrl: item.posterUrl,
    bytes: item.bytes,
    width: item.width,
    height: item.height,
    caption: item.caption,
  }));

  for (const section of sections as SectionLike[]) {
    if (section.type !== "IMAGE" && section.type !== "VIDEO") continue;
    const url = sectionMediaUrl(section.data);
    if (!url) continue;
    mediaManifest.push({
      type: section.type,
      source: "section",
      skillId: section.skillId,
      skillName: skillNames.get(section.skillId) ?? null,
      publicId: null,
      url,
      thumbUrl: null,
      posterUrl: null,
      bytes: null,
      width: null,
      height: null,
      caption: sectionCaption(section.data),
    });
  }

  return {
    format: BACKUP_FORMAT,
    version: BACKUP_VERSION,
    generatedAt: generatedAt.toISOString(),
    summary: {
      categories: categories.length,
      subcategories: subcategories.length,
      skills: skills.length,
      drafts: skills.filter((skill) => skill.status === "DRAFT").length,
      tags: tags.length,
      skillTags: skillTags.length,
      media: media.length,
      sections: sections.length,
      templates: templates.length,
      mediaFiles: mediaManifest.length,
      mediaBytes: media.reduce((total, item) => total + (item.bytes ?? 0), 0),
    },
    data: {
      categories,
      subcategories,
      skills,
      tags,
      skillTags,
      media,
      sections,
      templates,
    },
    mediaManifest,
  };
}

export type BackupPayload = Awaited<ReturnType<typeof collectBackup>>;

function csvCell(value: unknown): string {
  const text = value == null ? "" : String(value);
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export function buildMediaManifestCsv(entries: BackupMediaEntry[]): string {
  const header = [
    "type",
    "source",
    "skill",
    "public_id",
    "url",
    "download_url",
    "thumb_url",
    "poster_url",
    "bytes",
    "width",
    "height",
    "caption",
  ];
  const rows = entries.map((entry) =>
    [
      entry.type,
      entry.source,
      entry.skillName,
      entry.publicId,
      entry.url,
      cloudinaryAttachmentUrl(entry.url),
      entry.thumbUrl,
      entry.posterUrl,
      entry.bytes,
      entry.width,
      entry.height,
      entry.caption,
    ]
      .map(csvCell)
      .join(","),
  );
  return `${header.join(",")}\n${rows.join("\n")}\n`;
}

export function backupFilename(
  generatedAt: Date | string,
  extension: "json" | "csv",
): string {
  const date = new Date(generatedAt);
  const stamp = date
    .toISOString()
    .replace(/\.\d{3}Z$/, "Z")
    .replace(/[:]/g, "-");
  return `iapedia-backup-${stamp}.${extension}`;
}
