"use client";

import Link from "next/link";
import { useState } from "react";
import { ExternalLink, Play } from "lucide-react";
import { buttonStyles } from "@/components/ui/button";
import { Chip } from "@/components/ui/chip";
import { DividerMuesca } from "@/components/ui/divider-muesca";
import type { Skill } from "@/lib/types";
import { cn } from "@/lib/utils";

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0])
    .join("")
    .toUpperCase();
}

function MediaPlaceholder({ name }: { name: string }) {
  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-panel-alt retro-dither">
      <span className="grid size-12 place-items-center rounded-retro border border-line bg-panel font-pixel text-sm">
        {initials(name)}
      </span>
      <span className="font-mono text-[9px] uppercase tracking-widest text-muted">
        sin preview
      </span>
    </div>
  );
}

export function SkillCard({
  skill,
  className,
}: {
  skill: Skill;
  className?: string;
}) {
  const [showAllTags, setShowAllTags] = useState(false);
  const firstMedia = skill.media[0];
  const extra = Math.max(0, skill.media.length - 1);
  const isVideo = firstMedia?.type === "video";
  const visibleTags = showAllTags ? skill.tags : skill.tags.slice(0, 3);
  const hiddenTagsCount = Math.max(0, skill.tags.length - 3);

  return (
    <article
      className={cn(
        "group flex h-full flex-col overflow-hidden rounded-retro border border-line bg-panel transition-[transform,box-shadow] duration-100 hover:-translate-y-0.5 hover:shadow-[3px_3px_0_0_var(--line)]",
        className,
      )}
    >
      <Link
        href={`/skill/${skill.slug}`}
        className="relative block aspect-[4/3] overflow-hidden border-b border-line bg-panel-alt"
        aria-label={`Ver ${skill.name}`}
      >
        {skill.coverUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={skill.coverUrl}
            alt={skill.name}
            className="h-full w-full object-cover"
          />
        ) : (
          <MediaPlaceholder name={skill.name} />
        )}
        {isVideo ? (
          <span className="absolute inset-0 grid place-items-center">
            <span className="grid size-10 place-items-center rounded-full border border-line bg-panel/90 text-ink">
              <Play className="size-4 fill-current" />
            </span>
          </span>
        ) : null}
        {extra > 0 ? (
          <span className="absolute right-2 top-2 rounded-retro-sm border border-line bg-panel px-1.5 py-0.5 font-mono text-[10px] text-ink">
            +{extra}
          </span>
        ) : null}
      </Link>

      <DividerMuesca />

      <div className="flex flex-1 flex-col gap-2.5 px-4 pb-4 pt-1">
        <h3 className="font-pixel text-[13px] uppercase leading-tight tracking-wide">
          <Link href={`/skill/${skill.slug}`} className="hover:underline">
            {skill.name}
          </Link>
        </h3>
        <p className="line-clamp-3 text-sm leading-snug text-muted">
          {skill.shortDescription}
        </p>

        <div className="mt-auto flex items-end justify-between gap-2 pt-1">
          <div className="flex min-w-0 flex-wrap items-center gap-1">
            {visibleTags.map((tag) => (
              <Chip key={tag.id} color={tag.color} title={tag.color}>
                {tag.name}
              </Chip>
            ))}
            {hiddenTagsCount > 0 && !showAllTags ? (
              <button
                type="button"
                onClick={() => setShowAllTags(true)}
                className="inline-flex items-center rounded-retro-sm border border-line bg-panel-alt px-1.5 py-0.5 font-mono text-[10px] uppercase leading-none tracking-wide text-ink hover:bg-panel"
                aria-label={`Mostrar ${hiddenTagsCount} etiquetas más`}
                title="Mostrar más etiquetas"
              >
                +{hiddenTagsCount}
              </button>
            ) : null}
          </div>
          {skill.repoUrl ? (
            <a
              href={skill.repoUrl}
              target="_blank"
              rel="noreferrer noopener"
              className={buttonStyles({ size: "sm", className: "shrink-0" })}
            >
              <ExternalLink className="size-3" />
              Repo
            </a>
          ) : (
            <Link
              href={`/skill/${skill.slug}`}
              className={buttonStyles({
                size: "sm",
                variant: "accent",
                className: "shrink-0",
              })}
            >
              Ver
            </Link>
          )}
        </div>
      </div>
    </article>
  );
}
