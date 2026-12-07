#!/usr/bin/env node
import { readFile } from "node:fs/promises";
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
  const options = { file: null, wipe: false, yes: false, help: false };
  for (const arg of argv) {
    if (arg === "--wipe") options.wipe = true;
    else if (arg === "--yes") options.yes = true;
    else if (arg === "--help" || arg === "-h") options.help = true;
    else if (arg.startsWith("-")) {
      console.error(`Opción desconocida: ${arg}`);
      process.exit(1);
    } else if (!options.file) options.file = arg;
    else {
      console.error(`Argumento inesperado: ${arg}`);
      process.exit(1);
    }
  }
  return options;
}

function dateOrUndefined(value) {
  return value ? new Date(value) : undefined;
}

function requireArray(data, key) {
  if (!Array.isArray(data[key])) {
    throw new Error(`El backup no contiene la tabla "${key}".`);
  }
  return data[key];
}

async function main() {
  await loadEnvLocal();
  const options = parseArgs(process.argv.slice(2));

  if (options.help) {
    console.log(`Uso: node scripts/restore.mjs <backup.json> [opciones]

  --wipe   Borra todo el contenido actual antes de restaurar.
  --yes    Confirma la operación destructiva de --wipe.

Sin --wipe, la base debe estar vacía.`);
    return;
  }

  if (!options.file) {
    console.error("Indica el archivo JSON: npm run restore -- backups/archivo.json");
    process.exit(1);
  }
  if (options.wipe && !options.yes) {
    console.error("--wipe borra todos los datos. Añade --yes para confirmar.");
    process.exit(1);
  }
  if (!process.env.DATABASE_URL) {
    console.error("Falta DATABASE_URL. Define .env.local o expórtala en el shell.");
    process.exit(1);
  }

  const raw = await readFile(options.file, "utf8");
  const backup = JSON.parse(raw);
  if (backup.format !== BACKUP_FORMAT) {
    console.error(`Formato no reconocido: ${backup.format ?? "(sin format)"}`);
    process.exit(1);
  }
  if (backup.version !== BACKUP_VERSION) {
    console.error(
      `Versión ${backup.version} no soportada (se esperaba ${BACKUP_VERSION}).`,
    );
    process.exit(1);
  }

  const data = backup.data ?? {};
  const categories = requireArray(data, "categories");
  const subcategories = requireArray(data, "subcategories");
  const skills = requireArray(data, "skills");
  const tags = requireArray(data, "tags");
  const skillTags = requireArray(data, "skillTags");
  const media = requireArray(data, "media");
  const sections = requireArray(data, "sections");
  const templates = requireArray(data, "templates");

  const prisma = new PrismaClient();
  try {
    const [skillCount, categoryCount, tagCount, templateCount] =
      await prisma.$transaction([
        prisma.skill.count(),
        prisma.category.count(),
        prisma.tag.count(),
        prisma.template.count(),
      ]);
    const existing = skillCount + categoryCount + tagCount + templateCount;

    if (existing > 0 && !options.wipe) {
      console.error(
        `La base de datos ya tiene contenido (${skillCount} skills, ${categoryCount} categorías, ` +
          `${tagCount} tags, ${templateCount} plantillas).`,
      );
      console.error("Usa --wipe --yes para reemplazarlo por completo.");
      process.exit(1);
    }

    console.log(
      `Restaurando ${skills.length} skills (${backup.summary?.drafts ?? "?"} borradores), ` +
        `${categories.length} categorías, ${tags.length} tags y ${media.length} archivos registrados…`,
    );

    await prisma.$transaction(
      async (tx) => {
        if (options.wipe) {
          await tx.skill.updateMany({ data: { coverMediaId: null } });
          await tx.skillTag.deleteMany();
          await tx.section.deleteMany();
          await tx.media.deleteMany();
          await tx.skill.deleteMany();
          await tx.subcategory.deleteMany();
          await tx.category.deleteMany();
          await tx.tag.deleteMany();
          await tx.template.deleteMany();
        }

        if (categories.length) {
          await tx.category.createMany({
            data: categories.map(({ createdAt, updatedAt, ...row }) => ({
              ...row,
              createdAt: dateOrUndefined(createdAt),
              updatedAt: dateOrUndefined(updatedAt),
            })),
          });
        }

        if (subcategories.length) {
          await tx.subcategory.createMany({
            data: subcategories.map(({ createdAt, updatedAt, ...row }) => ({
              ...row,
              createdAt: dateOrUndefined(createdAt),
              updatedAt: dateOrUndefined(updatedAt),
            })),
          });
        }

        if (tags.length) {
          await tx.tag.createMany({
            data: tags.map(({ createdAt, updatedAt, ...row }) => ({
              ...row,
              createdAt: dateOrUndefined(createdAt),
              updatedAt: dateOrUndefined(updatedAt),
            })),
          });
        }

        if (skills.length) {
          await tx.skill.createMany({
            data: skills.map((skill) => ({
              ...skill,
              coverMediaId: null,
              createdAt: dateOrUndefined(skill.createdAt),
              updatedAt: dateOrUndefined(skill.updatedAt),
            })),
          });
        }

        if (media.length) {
          await tx.media.createMany({
            data: media.map(({ createdAt, ...row }) => ({
              ...row,
              createdAt: dateOrUndefined(createdAt),
            })),
          });
        }

        if (sections.length) {
          await tx.section.createMany({
            data: sections.map(({ createdAt, updatedAt, ...row }) => ({
              ...row,
              createdAt: dateOrUndefined(createdAt),
              updatedAt: dateOrUndefined(updatedAt),
            })),
          });
        }

        if (skillTags.length) {
          await tx.skillTag.createMany({ data: skillTags });
        }

        if (templates.length) {
          await tx.template.createMany({
            data: templates.map(({ createdAt, updatedAt, ...row }) => ({
              ...row,
              createdAt: dateOrUndefined(createdAt),
              updatedAt: dateOrUndefined(updatedAt),
            })),
          });
        }

        for (const skill of skills) {
          if (skill.coverMediaId) {
            await tx.skill.update({
              where: { id: skill.id },
              data: { coverMediaId: skill.coverMediaId },
            });
          }
        }
      },
      { maxWait: 10_000, timeout: 600_000 },
    );

    const [restoredSkills, restoredCategories, restoredTags, restoredTemplates] =
      await prisma.$transaction([
        prisma.skill.count(),
        prisma.category.count(),
        prisma.tag.count(),
        prisma.template.count(),
      ]);

    console.log(
      `Listo: ${restoredSkills} skills, ${restoredCategories} categorías, ` +
        `${restoredTags} tags, ${restoredTemplates} plantillas.`,
    );
    console.log(
      "Recuerda que las imágenes y videos siguen alojados en Cloudinary; " +
        "las URLs se conservan en la restauración.",
    );
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((cause) => {
  console.error(cause);
  process.exitCode = 1;
});
