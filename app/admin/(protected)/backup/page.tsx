import Link from "next/link";
import { connection } from "next/server";
import {
  CloudDownload,
  DatabaseBackup,
  Download,
  FileJson,
  FileSpreadsheet,
  TriangleAlert,
} from "lucide-react";
import { buttonStyles } from "@/components/ui/button";
import { Chip } from "@/components/ui/chip";
import { Window } from "@/components/ui/window";
import { cloudinaryAttachmentUrl } from "@/lib/backup";
import { prisma } from "@/lib/db";

function formatBytes(bytes: number): string {
  if (!bytes) return "0 B";
  const units = ["B", "KB", "MB", "GB", "TB"];
  const index = Math.min(
    Math.floor(Math.log(bytes) / Math.log(1024)),
    units.length - 1,
  );
  const value = bytes / 1024 ** index;
  return `${value.toFixed(index === 0 ? 0 : 1)} ${units[index]}`;
}

function Stat({
  label,
  value,
  hint,
}: {
  label: string;
  value: number | string;
  hint?: string;
}) {
  return (
    <div className="rounded-retro border border-line bg-panel-alt px-3 py-2">
      <div className="font-mono text-[9px] uppercase tracking-wider text-muted">
        {label}
      </div>
      <div className="font-pixel text-lg leading-tight">{value}</div>
      {hint ? <div className="text-[10px] text-muted">{hint}</div> : null}
    </div>
  );
}

function Command({ children }: { children: string }) {
  return (
    <pre className="overflow-x-auto rounded-retro border border-line bg-panel-alt px-3 py-2 font-mono text-[11px] leading-relaxed text-ink">
      <code>{children}</code>
    </pre>
  );
}

export default async function AdminBackupPage() {
  await connection();

  let dbError: string | null = null;
  let stats = {
    skills: 0,
    drafts: 0,
    categories: 0,
    tags: 0,
    templates: 0,
    sections: 0,
    media: 0,
    mediaBytes: 0,
    sectionMedia: 0,
  };
  let media: Array<{
    id: string;
    type: "IMAGE" | "VIDEO";
    publicId: string;
    url: string;
    bytes: number | null;
    caption: string | null;
    skill: { name: string };
  }> = [];

  try {
    const [
      skills,
      drafts,
      categories,
      tags,
      templates,
      sections,
      mediaAggregate,
      sectionMedia,
      mediaRows,
    ] = await Promise.all([
      prisma.skill.count(),
      prisma.skill.count({ where: { status: "DRAFT" } }),
      prisma.category.count(),
      prisma.tag.count(),
      prisma.template.count(),
      prisma.section.count(),
      prisma.media.aggregate({ _count: true, _sum: { bytes: true } }),
      prisma.section.findMany({
        where: { type: { in: ["IMAGE", "VIDEO"] } },
        select: { data: true },
      }),
      prisma.media.findMany({
        orderBy: [{ skillId: "asc" }, { order: "asc" }],
        take: 100,
        select: {
          id: true,
          type: true,
          publicId: true,
          url: true,
          bytes: true,
          caption: true,
          skill: { select: { name: true } },
        },
      }),
    ]);

    const sectionMediaCount = sectionMedia.filter((section) => {
      const data = section.data as { url?: unknown } | null;
      return typeof data?.url === "string" && data.url.trim().length > 0;
    }).length;

    stats = {
      skills,
      drafts,
      categories,
      tags,
      templates,
      sections,
      media: mediaAggregate._count,
      mediaBytes: mediaAggregate._sum.bytes ?? 0,
      sectionMedia: sectionMediaCount,
    };
    media = mediaRows;
  } catch {
    dbError =
      "No se pudo consultar la base de datos. Revisa DATABASE_URL antes de generar el backup.";
  }

  const totalMediaFiles = stats.media + stats.sectionMedia;

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-1">
        <span className="font-mono text-[10px] uppercase tracking-widest text-muted">
          Consola · copias de seguridad
        </span>
        <h1 className="font-pixel text-xl uppercase tracking-wide">
          Exportar y restaurar
        </h1>
        <p className="max-w-2xl text-sm text-muted">
          Descarga todos los datos del catálogo en un único JSON. Incluye
          borradores, relaciones, secciones y plantillas. Las imágenes y videos
          viven en Cloudinary y se descargan aparte.
        </p>
      </header>

      {dbError ? (
        <div className="rounded-retro border border-danger bg-panel px-4 py-3 text-sm text-danger">
          {dbError}
        </div>
      ) : null}

      <Window
        title="Descargar backup"
        actions={<Chip>{stats.skills} skills</Chip>}
        bodyClassName="flex flex-col gap-4"
      >
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          <Stat label="Skills" value={stats.skills} hint={`${stats.drafts} borradores`} />
          <Stat label="Categorías" value={stats.categories} />
          <Stat label="Tags" value={stats.tags} />
          <Stat label="Secciones" value={stats.sections} />
          <Stat label="Plantillas" value={stats.templates} />
          <Stat
            label="Archivos de media"
            value={totalMediaFiles}
            hint={`${stats.media} en galería · ${stats.sectionMedia} en secciones`}
          />
          <Stat
            label="Tamaño estimado"
            value={formatBytes(stats.mediaBytes)}
            hint="Solo binarios registrados"
          />
          <Stat label="Formato" value="JSON v1" hint="Restaurable con el script" />
        </div>

        <div className="flex flex-wrap gap-2">
          <a
            href="/api/admin/backup"
            className={buttonStyles({ variant: "accent" })}
            download
          >
            <FileJson className="size-4" />
            Descargar backup JSON
          </a>
          <a
            href="/api/admin/backup?format=csv"
            className={buttonStyles()}
            download
          >
            <FileSpreadsheet className="size-4" />
            Manifiesto de media (CSV)
          </a>
        </div>

        <p className="text-xs text-muted">
          El JSON contiene las tablas completas: categorías, subcategorías,
          skills (publicadas y borradores), tags, relaciones, media, secciones y
          plantillas. El CSV solo lista los archivos para descargarlos o
          migrarlos a otro cloud.
        </p>
      </Window>

      <Window
        title="Archivos en Cloudinary"
        actions={<Chip>{stats.media} en galería</Chip>}
        bodyClassName="flex flex-col gap-4"
      >
        <div className="flex items-start gap-2 rounded-retro border border-line bg-panel-alt px-3 py-2 text-xs text-muted">
          <CloudDownload className="mt-0.5 size-4 shrink-0" />
          <p>
            El backup JSON guarda las URLs, no los binarios. Para tener una copia
            completa descarga los originales con la CLI o desde esta tabla. El
            enlace de descarga usa <code className="font-mono">fl_attachment</code>{" "}
            de Cloudinary para forzar la descarga del archivo original.
          </p>
        </div>

        {media.length === 0 ? (
          <p className="text-sm text-muted">
            Todavía no hay archivos subidos en la galería.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-line font-mono text-[9px] uppercase tracking-wider text-muted">
                  <th className="py-2 pr-3">Tipo</th>
                  <th className="py-2 pr-3">Skill</th>
                  <th className="py-2 pr-3">Public ID</th>
                  <th className="py-2 pr-3">Tamaño</th>
                  <th className="py-2 text-right">Archivo</th>
                </tr>
              </thead>
              <tbody>
                {media.map((item) => (
                  <tr
                    key={item.id}
                    className="border-b border-line/60 last:border-0"
                  >
                    <td className="py-2 pr-3 font-mono text-[10px] uppercase">
                      {item.type === "IMAGE" ? "Imagen" : "Video"}
                    </td>
                    <td className="max-w-40 truncate py-2 pr-3">
                      {item.skill.name}
                    </td>
                    <td className="max-w-56 truncate py-2 pr-3 font-mono text-[10px] text-muted">
                      {item.publicId}
                    </td>
                    <td className="py-2 pr-3 font-mono text-[10px] text-muted">
                      {item.bytes ? formatBytes(item.bytes) : "—"}
                    </td>
                    <td className="py-2 text-right">
                      <a
                        href={cloudinaryAttachmentUrl(item.url)}
                        target="_blank"
                        rel="noreferrer"
                        download
                        className={buttonStyles({
                          size: "sm",
                          variant: "ghost",
                        })}
                      >
                        <Download className="size-3.5" />
                        Descargar
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {stats.media > media.length ? (
              <p className="mt-2 text-[10px] text-muted">
                Mostrando {media.length} de {stats.media}. El manifiesto CSV y el
                script incluyen todos.
              </p>
            ) : null}
          </div>
        )}

        <div className="flex flex-col gap-2">
          <h3 className="font-pixel text-[10px] uppercase tracking-wider">
            Descarga masiva desde la terminal
          </h3>
          <Command>{`# JSON + manifiesto CSV en ./backups
npm run backup

# además descarga imágenes y videos originales
npm run backup:media`}</Command>
          <p className="text-xs text-muted">
            Los scripts leen <code className="font-mono">.env.local</code> y
            guardan todo en <code className="font-mono">./backups</code>, que
            está ignorado por Git.
          </p>
        </div>
      </Window>

      <Window
        title="Restaurar una copia"
        actions={
          <span className="flex items-center gap-1 font-mono text-[9px] uppercase tracking-wider text-muted">
            <TriangleAlert className="size-3.5" />
            destructivo
          </span>
        }
        bodyClassName="flex flex-col gap-3"
      >
        <p className="text-sm">
          El script de restauración vuelca el JSON en la base de datos. Con{" "}
          <code className="font-mono">--wipe</code> borra primero todo el
          contenido actual; por seguridad exige también{" "}
          <code className="font-mono">--yes</code>.
        </p>
        <Command>{`# Sobre una base vacía
npm run restore -- backups/iapedia-FECHA/iapedia-backup-FECHA.json

# Reemplazando todo el contenido (¡cuidado!)
npm run restore -- backups/iapedia-FECHA/iapedia-backup-FECHA.json --wipe --yes`}</Command>
        <p className="text-xs text-muted">
          Las URLs de Cloudinary se conservan. Si restauras en el mismo cloud y
          carpeta, las imágenes y videos seguirán funcionando; si cambias de
          cloud, habrá que reescribir las URLs.
        </p>
      </Window>

      <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
        <DatabaseBackup className="size-4" />
        <span>
          Programa una copia periódica: el backup JSON + los binarios de
          Cloudinary son la copia completa.
        </span>
        <Link href="/admin" className="underline underline-offset-2">
          Volver al panel
        </Link>
      </div>
    </div>
  );
}
