import Link from "next/link";
import { connection } from "next/server";
import {
  ArrowUpRight,
  Boxes,
  CircleDashed,
  FolderTree,
  Tags,
} from "lucide-react";
import { buttonStyles } from "@/components/ui/button";
import { Chip } from "@/components/ui/chip";
import { Window } from "@/components/ui/window";
import { prisma } from "@/lib/db";


function StatCard({
  label,
  value,
  href,
  icon,
}: {
  label: string;
  value: number | string;
  href: string;
  icon: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      className="group flex flex-col gap-2 rounded-retro border border-line bg-panel p-4 transition-colors hover:bg-panel-alt"
    >
      <div className="flex items-center justify-between gap-2 text-muted">
        <span className="font-mono text-[10px] uppercase tracking-wider">
          {label}
        </span>
        {icon}
      </div>
      <div className="flex items-end justify-between gap-2">
        <span className="font-pixel text-3xl leading-none">{value}</span>
        <ArrowUpRight className="size-4 text-muted transition-colors group-hover:text-ink" />
      </div>
    </Link>
  );
}

export default async function AdminDashboardPage() {
  await connection();
  let counts = { skills: 0, published: 0, drafts: 0, categories: 0, tags: 0 };
  let recent: Awaited<ReturnType<typeof loadRecent>> = [];
  let dbError: string | null = null;

  try {
    const [skills, published, categories, tags, lastSkills] = await Promise.all([
      prisma.skill.count(),
      prisma.skill.count({ where: { status: "PUBLISHED" } }),
      prisma.category.count(),
      prisma.tag.count(),
      loadRecent(),
    ]);
    counts = {
      skills,
      published,
      drafts: skills - published,
      categories,
      tags,
    };
    recent = lastSkills;
  } catch {
    dbError =
      "No se pudo conectar con la base de datos. Revisa DATABASE_URL y que Postgres esté en marcha.";
  }

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-1">
        <span className="font-mono text-[10px] uppercase tracking-widest text-muted">
          Consola · resumen
        </span>
        <h1 className="font-pixel text-xl uppercase tracking-wide">
          Panel de administración
        </h1>
      </header>

      {dbError ? (
        <div className="rounded-retro border border-danger bg-panel px-4 py-3 text-sm text-danger">
          {dbError}
        </div>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Skills"
          value={counts.skills}
          href="/admin/skills"
          icon={<Boxes className="size-4" />}
        />
        <StatCard
          label="Publicadas"
          value={counts.published}
          href="/admin/skills"
          icon={<CircleDashed className="size-4" />}
        />
        <StatCard
          label="Categorías"
          value={counts.categories}
          href="/admin/categories"
          icon={<FolderTree className="size-4" />}
        />
        <StatCard
          label="Tags"
          value={counts.tags}
          href="/admin/tags"
          icon={<Tags className="size-4" />}
        />
      </div>

      <Window
        title="Últimas skills"
        actions={
          <Link href="/admin/skills/new" className={buttonStyles({ size: "sm" })}>
            Nueva skill
          </Link>
        }
        bodyClassName="p-0"
      >
        {recent.length === 0 ? (
          <p className="px-4 py-8 text-center text-sm text-muted">
            Todavía no hay skills. Crea la primera para empezar.
          </p>
        ) : (
          <ul className="divide-y divide-line">
            {recent.map((skill) => (
              <li key={skill.id}>
                <Link
                  href={`/admin/skills/${skill.id}`}
                  className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-panel-alt"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{skill.name}</p>
                    <p className="mt-0.5 font-mono text-[10px] uppercase tracking-wider text-muted">
                      {skill.category.name}
                      {skill.subcategory ? ` · ${skill.subcategory.name}` : ""}
                    </p>
                  </div>
                  <Chip
                    variant={skill.status === "PUBLISHED" ? "accent" : "solid"}
                  >
                    {skill.status === "PUBLISHED" ? "Publicada" : "Borrador"}
                  </Chip>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Window>
    </div>
  );
}

function loadRecent() {
  return prisma.skill.findMany({
    orderBy: { updatedAt: "desc" },
    take: 6,
    include: {
      category: { select: { name: true } },
      subcategory: { select: { name: true } },
    },
  });
}
