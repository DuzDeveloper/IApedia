#!/usr/bin/env node
import { createHash } from "node:crypto";
import { createWriteStream } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { extname, join } from "node:path";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { PrismaClient } from "@prisma/client";

const BACKUP_FORMAT = "iapedia-backup";
const BACKUP_VERSION = 1;

async function loadEnvLocal() {
  if (process.env.DATABASE_URL) return;
  try {
    const raw = await readFile(".env.local", "utf8");
    for (const line of raw.split(/\r?\n/)) {
      const match = /^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/.exec(line);
      if (!match) continue;
      let value = match[2].trim();
      if (
        (value.startsWith('"') && value.endsWith('"')) ||
        (value.startsWith("'") && value.endsWith("'"))
      ) {
        value = value.slice(1, -1);
      }
      if (!(match[1] in process.env)) process.env[match[1]] = value;
    }
  } catch {
    // .env.local is optional; DATABASE_URL may come from the shell.
  }
}

function parseArgs(argv) {
  const options = { media: false, out: "backups", help: false };
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === "--media") options.media = true;
    else if (arg === "--help" || arg === "-h") options.help = true;
    else if (arg === "--out") options.out = argv[++index] ?? options.out;
    else if (arg.startsWith("--out=")) options.out = arg.slice("--out=".length);
    else {
      console.error(`Opción desconocida: ${arg}`);
      process.exit(1);
    }
  }
  return options;
}

function timestamp(date = new Date()) {
  return date.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
}

function sectionUrl(data) {
  if (!data || typeof data !== "object") return null;
  return typeof data.url === "string" && data.url.trim() ? data.url.trim() : null;
}

function sectionCaption(data) {
  if (!data || typeof data !== "object") return null;
  return typeof data.caption === "string" && data.caption.trim()
    ? data.caption.trim()
    : null;
}

function attachmentUrl(url) {
  if (!url.includes("/upload/") || url.includes("/upload/fl_attachment")) {
    return url;
  }
  return url.replace("/upload/", "/upload/fl_attachment/");
}

function csvCell(value) {
  const text = value == null ? "" : String(value);
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

function manifestCsv(entries) {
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
      attachmentUrl(entry.url),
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

function safeName(value) {
  const cleaned = value
    .normalize("NFKD")
    .replace(/[^\w.-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 120);
  return cleaned || "archivo";
}

function extensionFor(entry) {
  try {
    const extension = extname(new URL(entry.url).pathname);
    if (extension) return extension;
  } catch {
    // Fall through to the publicId/type defaults.
  }
  if (entry.publicId) {
    const extension = extname(entry.publicId);
    if (extension) return extension;
  }
  return entry.type === "VIDEO" ? ".mp4" : ".bin";
}

async function downloadEntry(entry, directory) {
  const typeDir = entry.type === "VIDEO" ? "videos" : "imagenes";
  const base = entry.publicId
    ? safeName(entry.publicId.replace(/\//g, "__"))
    : `seccion-${createHash("sha1").update(entry.url).digest("hex").slice(0, 12)}`;
  const filename = `${base}${extensionFor(entry)}`;
  const target = join(directory, typeDir, filename);
  await mkdir(join(directory, typeDir), { recursive: true });

  const response = await fetch(entry.url, {
    signal: AbortSignal.timeout(180_000),
  });
  if (!response.ok || !response.body) {
    throw new Error(`HTTP ${response.status}`);
  }

  await pipeline(Readable.fromWeb(response.body), createWriteStream(target));
  return target;
}

async function main() {
  await loadEnvLocal();
  const options = parseArgs(process.argv.slice(2));

  if (options.help) {
    console.log(`Uso: node scripts/backup.mjs [opciones]

  --media        Descarga también imágenes y videos originales.
  --out <dir>    Carpeta de salida (por defecto: backups).

Variables: DATABASE_URL (obligatoria).`);
    return;
  }

  if (!process.env.DATABASE_URL) {
    console.error("Falta DATABASE_URL. Define .env.local o expórtala en el shell.");
    process.exit(1);
  }

  const prisma = new PrismaClient();
  const startedAt = new Date();
  const stamp = timestamp(startedAt);
  const outDir = join(options.out, `iapedia-${stamp}`);
  await mkdir(outDir, { recursive: true });

  try {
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
      prisma.template.findMany({
        orderBy: [{ isBuiltin: "desc" }, { name: "asc" }],
      }),
    ]);

    const skillNames = new Map(skills.map((skill) => [skill.id, skill.name]));
    const mediaManifest = media.map((item) => ({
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

    for (const section of sections) {
      if (section.type !== "IMAGE" && section.type !== "VIDEO") continue;
      const url = sectionUrl(section.data);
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

    const backup = {
      format: BACKUP_FORMAT,
      version: BACKUP_VERSION,
      generatedAt: startedAt.toISOString(),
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

    const jsonPath = join(outDir, `iapedia-backup-${stamp}.json`);
    const csvPath = join(outDir, `media-manifest-${stamp}.csv`);
    await writeFile(jsonPath, `${JSON.stringify(backup, null, 2)}\n`, "utf8");
    await writeFile(csvPath, manifestCsv(mediaManifest), "utf8");

    console.log(`Backup JSON:      ${jsonPath}`);
    console.log(`Manifiesto CSV:   ${csvPath}`);
    console.log(
      `Contenido:        ${backup.summary.skills} skills (${backup.summary.drafts} borradores), ` +
        `${backup.summary.categories} categorías, ${backup.summary.tags} tags, ` +
        `${backup.summary.mediaFiles} archivos de media.`,
    );

    if (!options.media) {
      console.log(
        "\nLos binarios no se han descargado. Usa `npm run backup:media` para bajarlos de Cloudinary.",
      );
      return;
    }

    if (mediaManifest.length === 0) {
      console.log("\nNo hay archivos de media que descargar.");
      return;
    }

    const mediaDir = join(outDir, "media");
    await mkdir(mediaDir, { recursive: true });
    const report = [];
    const seen = new Set();

    for (const [index, entry] of mediaManifest.entries()) {
      const label = `[${index + 1}/${mediaManifest.length}] ${entry.type} ${entry.publicId ?? entry.url}`;
      if (seen.has(entry.url)) {
        report.push({ ...entry, status: "duplicado", path: null });
        continue;
      }
      seen.add(entry.url);
      try {
        const path = await downloadEntry(entry, mediaDir);
        report.push({ ...entry, status: "ok", path });
        console.log(`OK  ${label}`);
      } catch (cause) {
        const message = cause instanceof Error ? cause.message : String(cause);
        report.push({ ...entry, status: "error", path: null, error: message });
        console.warn(`ERR ${label} · ${message}`);
      }
    }

    const reportPath = join(outDir, "media-download-report.json");
    await writeFile(reportPath, `${JSON.stringify(report, null, 2)}\n`, "utf8");
    const failed = report.filter((entry) => entry.status === "error");
    console.log(
      `\nMedia descargada en ${mediaDir} (${report.length - failed.length}/${report.length}).`,
    );
    console.log(`Informe: ${reportPath}`);
    if (failed.length > 0) {
      console.error(`Atención: ${failed.length} archivo(s) no se pudieron descargar.`);
      process.exitCode = 1;
    }
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((cause) => {
  console.error(cause);
  process.exitCode = 1;
});
