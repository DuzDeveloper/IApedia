"use client";

import { useEffect, useState } from "react";
import { ImageIcon, X } from "lucide-react";

type GalleryMedia = {
  id: string;
  type: "IMAGE" | "VIDEO";
  url: string;
  thumbUrl: string | null;
  posterUrl: string | null;
  caption: string | null;
};

export function SkillGallery({
  media,
  skillName,
}: {
  media: GalleryMedia[];
  skillName: string;
}) {
  const [activeImage, setActiveImage] = useState<GalleryMedia | null>(null);

  useEffect(() => {
    if (!activeImage) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setActiveImage(null);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [activeImage]);

  if (media.length === 0) {
    return (
      <div className="mt-3 flex aspect-video items-center justify-center rounded-retro border border-dashed border-line bg-panel-alt">
        <div className="flex flex-col items-center gap-2 text-muted">
          <ImageIcon className="size-6" />
          <span className="font-mono text-[9px] uppercase tracking-widest">
            sin media todavía
          </span>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        {media.map((item) => (
          <figure
            key={item.id}
            className="overflow-hidden rounded-retro border border-line bg-panel-alt"
          >
            {item.type === "VIDEO" ? (
              <video
                src={item.url}
                poster={item.posterUrl ?? undefined}
                controls
                playsInline
                preload="metadata"
                className="w-full max-h-[70vh] bg-black object-contain"
              />
            ) : (
              <button
                type="button"
                onClick={() => setActiveImage(item)}
                className="block w-full cursor-zoom-in"
                aria-label={`Ampliar imagen ${item.caption ?? skillName}`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={item.thumbUrl ?? item.url}
                  alt={item.caption ?? skillName}
                  className="w-full max-h-[70vh] object-contain bg-panel-alt"
                  loading="lazy"
                />
              </button>
            )}
            {item.caption ? (
              <figcaption className="border-t border-line px-2.5 py-1.5 text-xs text-muted">
                {item.caption}
              </figcaption>
            ) : null}
          </figure>
        ))}
      </div>

      {activeImage ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4"
          role="dialog"
          aria-modal="true"
          aria-label={activeImage.caption ?? skillName}
          onClick={() => setActiveImage(null)}
        >
          <button
            type="button"
            onClick={() => setActiveImage(null)}
            className="absolute right-4 top-4 inline-flex size-10 items-center justify-center rounded-retro border border-white/30 bg-black/60 text-white hover:bg-black/80"
            aria-label="Cerrar imagen"
          >
            <X className="size-5" />
          </button>
          <figure
            className="max-h-full max-w-full"
            onClick={(event) => event.stopPropagation()}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={activeImage.url}
              alt={activeImage.caption ?? skillName}
              className="max-h-[90vh] max-w-[92vw] rounded-retro object-contain"
            />
            {activeImage.caption ? (
              <figcaption className="mt-2 text-center font-mono text-xs text-white/80">
                {activeImage.caption}
              </figcaption>
            ) : null}
          </figure>
        </div>
      ) : null}
    </>
  );
}
