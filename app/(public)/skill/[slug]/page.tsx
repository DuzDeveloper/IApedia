import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  ExternalLink,
  ImageIcon,
  ShieldAlert,
} from "lucide-react";
import { RepoAnalysisButton } from "@/components/public/repo-analysis-button";
import { buttonStyles } from "@/components/ui/button";
import { Chip } from "@/components/ui/chip";
import { Window } from "@/components/ui/window";
import { getPublicSkill } from "@/lib/public-data";
import { getSnykTestUrl } from "@/lib/repo-analysis";

export const instant = false;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const skill = await getPublicSkill(slug);
  if (!skill) return { title: "Skill no encontrada" };
  return {
    title: skill.name,
    description: skill.shortDescription,
  };
}

function formatDate(value: Date): string {
  try {
    return new Intl.DateTimeFormat("es", { dateStyle: "medium" }).format(value);
  } catch {
    return "—";
  }
}

function SectionBlock({
  section,
}: {
  section: {
    id: string;
    type: string;
    title: string | null;
    data: unknown;
  };
}) {
  const data =
    section.data && typeof section.data === "object"
      ? (section.data as Record<string, unknown>)
      : {};
  const text = typeof data.text === "string" ? data.text : "";
  const url = typeof data.url === "string" ? data.url : "";
  const caption = typeof data.caption === "string" ? data.caption : "";
  const language = typeof data.language === "string" ? data.language : "";

  if (section.type === "IMAGE" && url) {
    return (
      <section className="mt-5">
        {section.title ? (
          <h2 className="font-pixel text-[11px] uppercase tracking-wider">
            {section.title}
          </h2>
        ) : null}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={url}
          alt={caption || section.title || "Imagen"}
          className="mt-2 w-full rounded-retro border border-line"
        />
        {caption ? <p className="mt-1 text-xs text-muted">{caption}</p> : null}
      </section>
    );
  }

  if (section.type === "VIDEO" && url) {
    return (
      <section className="mt-5">
        {section.title ? (
          <h2 className="font-pixel text-[11px] uppercase tracking-wider">
            {section.title}
          </h2>
        ) : null}
        <video
          src={url}
          controls
          playsInline
          className="mt-2 w-full rounded-retro border border-line bg-panel-alt"
        />
        {caption ? <p className="mt-1 text-xs text-muted">{caption}</p> : null}
      </section>
    );
  }

  if (section.type === "CODE") {
    return (
      <section className="mt-5">
        {section.title ? (
          <h2 className="font-pixel text-[11px] uppercase tracking-wider">
            {section.title}
          </h2>
        ) : null}
        <div className="mt-2 overflow-hidden rounded-retro border border-line">
          {language ? (
            <div className="border-b border-line bg-panel-alt px-3 py-1 font-mono text-[9px] uppercase tracking-wider text-muted">
              {language}
            </div>
          ) : null}
          <pre className="overflow-x-auto bg-panel p-3 font-mono text-xs leading-relaxed">
            <code>{text}</code>
          </pre>
        </div>
      </section>
    );
  }

  if (section.type === "LINKS") {
    const links = text
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => {
        const [label, href] = line.split("|").map((part) => part.trim());
        return {
          label: href ? label : line,
          href: href || label,
        };
      })
      .filter((link) => /^https?:\/\//i.test(link.href));

    return (
      <section className="mt-5">
        {section.title ? (
          <h2 className="font-pixel text-[11px] uppercase tracking-wider">
            {section.title}
          </h2>
        ) : null}
        <ul className="mt-2 flex flex-col gap-1">
          {links.map((link) => (
            <li key={`${link.href}-${link.label}`}>
              <a
                href={link.href}
                target="_blank"
                rel="noreferrer noopener"
                className="inline-flex items-center gap-1.5 text-sm text-accent underline-offset-2 hover:underline"
              >
                <ExternalLink className="size-3.5" />
                {link.label}
              </a>
            </li>
          ))}
        </ul>
      </section>
    );
  }

  if (!text) return null;

  return (
    <section className="mt-5">
      {section.title ? (
        <h2 className="font-pixel text-[11px] uppercase tracking-wider">
          {section.title}
        </h2>
      ) : null}
      <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-muted">
        {text}
      </p>
    </section>
  );
}

export default async function SkillPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const skill = await getPublicSkill(slug);
  if (!skill) notFound();

  const category = skill.category;
  const subcategory = skill.subcategory;
  const tags = skill.tags.map((entry) => entry.tag);
  const snykUrl = skill.repoUrl ? getSnykTestUrl(skill.repoUrl) : null;

  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-8">
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-muted hover:text-ink"
      >
        <ArrowLeft className="size-3.5" />
        Volver al catálogo
      </Link>

      <div className="mt-4 grid gap-6 lg:grid-cols-[minmax(0,1fr)_290px] lg:items-start">
        <article className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <Chip variant="accent">{category.name}</Chip>
            {subcategory ? <Chip variant="solid">{subcategory.name}</Chip> : null}
          </div>

          <h1 className="mt-3 font-pixel text-2xl uppercase leading-tight tracking-wide sm:text-3xl">
            {skill.name}
          </h1>

          <p className="mt-3 max-w-2xl text-base leading-relaxed text-muted">
            {skill.shortDescription}
          </p>

          {skill.longDescription ? (
            <p className="mt-3 max-w-2xl whitespace-pre-line text-sm leading-relaxed text-muted">
              {skill.longDescription}
            </p>
          ) : null}

          <div className="my-6 h-px w-full bg-line" />

          <h2 className="font-pixel text-[11px] uppercase tracking-wider">
            Galería
          </h2>
          {skill.media.length === 0 ? (
            <div className="mt-3 flex aspect-video items-center justify-center rounded-retro border border-dashed border-line bg-panel-alt">
              <div className="flex flex-col items-center gap-2 text-muted">
                <ImageIcon className="size-6" />
                <span className="font-mono text-[9px] uppercase tracking-widest">
                  sin media todavía
                </span>
              </div>
            </div>
          ) : (
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              {skill.media.map((media) => (
                <figure
                  key={media.id}
                  className="overflow-hidden rounded-retro border border-line bg-panel-alt"
                >
                  {media.type === "VIDEO" ? (
                    <video
                      src={media.url}
                      poster={media.posterUrl ?? undefined}
                      controls
                      playsInline
                      preload="metadata"
                      className="aspect-video w-full bg-black/40 object-cover"
                    />
                  ) : (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={media.thumbUrl ?? media.url}
                      alt={media.caption ?? skill.name}
                      className="aspect-video w-full object-cover"
                    />
                  )}
                  {media.caption ? (
                    <figcaption className="border-t border-line px-2.5 py-1.5 text-xs text-muted">
                      {media.caption}
                    </figcaption>
                  ) : null}
                </figure>
              ))}
            </div>
          )}

          {skill.sections.map((section) => (
            <SectionBlock key={section.id} section={section} />
          ))}

          {skill.sections.length === 0 && skill.media.length === 0 ? (
            <div className="mt-6 rounded-retro border border-dashed border-line bg-panel p-4 text-sm text-muted">
              Esta ficha todavía no tiene contenido adicional. Edítala desde el
              panel de administración para añadir secciones y galería.
            </div>
          ) : null}
        </article>

        <aside className="lg:sticky lg:top-20">
          <Window title="Ficha" bodyClassName="p-0">
            <dl className="divide-y divide-line text-sm">
              <div className="flex items-center justify-between gap-3 px-4 py-3">
                <dt className="font-mono text-[10px] uppercase tracking-wider text-muted">
                  Categoría
                </dt>
                <dd>{category.name}</dd>
              </div>
              <div className="flex items-center justify-between gap-3 px-4 py-3">
                <dt className="font-mono text-[10px] uppercase tracking-wider text-muted">
                  Subcategoría
                </dt>
                <dd className="text-right">{subcategory?.name ?? "—"}</dd>
              </div>
              <div className="flex items-center justify-between gap-3 px-4 py-3">
                <dt className="font-mono text-[10px] uppercase tracking-wider text-muted">
                  Añadido
                </dt>
                <dd className="font-mono text-xs">
                  {formatDate(skill.createdAt)}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3 px-4 py-3">
                <dt className="font-mono text-[10px] uppercase tracking-wider text-muted">
                  Media
                </dt>
                <dd className="font-mono text-xs">{skill.media.length} items</dd>
              </div>
            </dl>

            <div className="border-t border-line p-4">
              {skill.repoUrl ? (
                <div className="flex flex-col gap-2">
                  <a
                    href={skill.repoUrl}
                    target="_blank"
                    rel="noreferrer noopener"
                    className={buttonStyles({
                      variant: "accent",
                      className: "w-full",
                    })}
                  >
                    <ExternalLink className="size-3.5" />
                    Ver repositorio
                  </a>
                  {snykUrl ? (
                    <a
                      href={snykUrl}
                      target="_blank"
                      rel="noreferrer noopener"
                      title="Snyk Test analiza el repositorio automáticamente al abrirse"
                      className={buttonStyles({ className: "w-full" })}
                    >
                      <ShieldAlert className="size-3.5" />
                      Analizar con Snyk
                    </a>
                  ) : null}
                  <RepoAnalysisButton repoUrl={skill.repoUrl} />
                </div>
              ) : (
                <p className="text-center font-mono text-[10px] uppercase tracking-wider text-muted">
                  Sin repositorio
                </p>
              )}

              <div className="mt-3 flex flex-wrap gap-1">
                {tags.map((tag) => (
                  <Chip key={tag.id} color={tag.color} title={tag.color}>
                    {tag.name}
                  </Chip>
                ))}
              </div>
            </div>
          </Window>
        </aside>
      </div>
    </main>
  );
}
