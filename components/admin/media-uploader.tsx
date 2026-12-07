"use client";

import { useRef, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  ImageIcon,
  Loader2,
  Plus,
  Star,
  Trash2,
  UploadCloud,
  Video,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/field";
import { ProgressBar } from "@/components/ui/progress";
import { cn } from "@/lib/utils";

export type MediaDraft = {
  key: string;
  publicId: string;
  url: string;
  thumbUrl?: string | null;
  posterUrl?: string | null;
  type: "IMAGE" | "VIDEO";
  width?: number | null;
  height?: number | null;
  bytes?: number | null;
  caption?: string | null;
};

type SignResponse = {
  cloudName: string;
  apiKey: string;
  timestamp: number;
  folder: string;
  signature: string;
  resourceType: "image" | "video";
  uploadUrl: string;
  maxBytes: number;
};

type CloudinaryUpload = {
  secure_url?: string;
  public_id?: string;
  width?: number;
  height?: number;
  bytes?: number;
  resource_type?: string;
  error?: { message?: string };
};

type UploadTask = {
  id: string;
  name: string;
  progress: number;
  error?: string;
};

function makeKey(): string {
  return (
    globalThis.crypto?.randomUUID?.() ??
    `media-${Date.now()}-${Math.random().toString(36).slice(2)}`
  );
}

function formatBytes(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function buildThumb(kind: "IMAGE" | "VIDEO", url: string): string {
  if (kind === "VIDEO") {
    const jpg = url.replace(/\.(mp4|webm|mov|m4v|ogv)(\?.*)?$/i, ".jpg");
    return jpg.replace("/upload/", "/upload/so_0,w_480,h_270,c_fill/");
  }
  return url.replace("/upload/", "/upload/c_fill,w_480,h_270/");
}

function uploadFile(
  file: File,
  sign: SignResponse,
  onProgress: (percent: number) => void,
): Promise<MediaDraft> {
  return new Promise((resolve, reject) => {
    const form = new FormData();
    form.append("file", file);
    form.append("api_key", sign.apiKey);
    form.append("timestamp", String(sign.timestamp));
    form.append("folder", sign.folder);
    form.append("signature", sign.signature);

    const xhr = new XMLHttpRequest();
    xhr.open("POST", sign.uploadUrl);
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) {
        onProgress(Math.round((event.loaded / event.total) * 100));
      }
    };
    xhr.onerror = () => reject(new Error("Error de red al subir el archivo"));
    xhr.onload = () => {
      let payload: CloudinaryUpload = {};
      try {
        payload = JSON.parse(xhr.responseText) as CloudinaryUpload;
      } catch {
        reject(new Error("Respuesta inválida de Cloudinary"));
        return;
      }

      if (xhr.status < 200 || xhr.status >= 300 || !payload.secure_url) {
        reject(
          new Error(
            payload.error?.message ?? `Cloudinary respondió ${xhr.status}`,
          ),
        );
        return;
      }

      const type = sign.resourceType === "video" ? "VIDEO" : "IMAGE";
      const url = payload.secure_url;
      resolve({
        key: makeKey(),
        publicId: payload.public_id ?? "",
        url,
        type,
        thumbUrl: buildThumb(type, url),
        posterUrl: type === "VIDEO" ? buildThumb("VIDEO", url) : null,
        width: payload.width ?? null,
        height: payload.height ?? null,
        bytes: payload.bytes ?? null,
        caption: null,
      });
    };
    xhr.send(form);
  });
}

export function MediaUploader({
  value,
  onChange,
  coverKey,
  onCoverChange,
  onUploadingChange,
  disabled,
}: {
  value: MediaDraft[];
  onChange: (next: MediaDraft[]) => void;
  coverKey?: string | null;
  onCoverChange: (key: string) => void;
  onUploadingChange?: (uploading: boolean) => void;
  disabled?: boolean;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [tasks, setTasks] = useState<UploadTask[]>([]);
  const [dragging, setDragging] = useState(false);

  function updateTasks(updater: (current: UploadTask[]) => UploadTask[]) {
    setTasks((current) => {
      const next = updater(current);
      onUploadingChange?.(next.some((task) => !task.error && task.progress < 100));
      return next;
    });
  }

  async function handleFiles(files: FileList | File[]) {
    const list = Array.from(files);
    if (list.length === 0) return;

    const media: MediaDraft[] = [];

    for (const file of list) {
      const isVideo = file.type.startsWith("video/");
      const isImage = file.type.startsWith("image/");
      if (!isVideo && !isImage) {
        const id = makeKey();
        updateTasks((current) => [
          ...current,
          {
            id,
            name: file.name,
            progress: 0,
            error: "Formato no soportado (usa imagen o video)",
          },
        ]);
        continue;
      }

      const id = makeKey();
      updateTasks((current) => [
        ...current,
        { id, name: file.name, progress: 0 },
      ]);

      try {
        const signResponse = await fetch(
          `/api/admin/uploads/sign?type=${isVideo ? "video" : "image"}`,
          { method: "POST" },
        );
        const sign = (await signResponse.json()) as SignResponse & {
          error?: string;
        };
        if (!signResponse.ok) {
          throw new Error(sign.error ?? "No se pudo firmar la subida");
        }
        if (file.size > sign.maxBytes) {
          throw new Error(
            `El archivo supera el máximo de ${formatBytes(sign.maxBytes)}`,
          );
        }

        const uploaded = await uploadFile(file, sign, (progress) => {
          updateTasks((current) =>
            current.map((task) =>
              task.id === id ? { ...task, progress } : task,
            ),
          );
        });

        media.push(uploaded);
        updateTasks((current) =>
          current.map((task) =>
            task.id === id ? { ...task, progress: 100 } : task,
          ),
        );
      } catch (cause) {
        updateTasks((current) =>
          current.map((task) =>
            task.id === id
              ? {
                  ...task,
                  error:
                    cause instanceof Error ? cause.message : "Error al subir",
                }
              : task,
          ),
        );
      }
    }

    if (media.length > 0) {
      const next = [...value, ...media];
      onChange(next);
      if (!coverKey && next[0]) onCoverChange(next[0].key);
    }
  }

  function remove(key: string) {
    onChange(value.filter((item) => item.key !== key));
    if (coverKey === key && value.length > 1) {
      const fallback = value.find((item) => item.key !== key);
      if (fallback) onCoverChange(fallback.key);
    }
  }

  function move(key: string, direction: -1 | 1) {
    const index = value.findIndex((item) => item.key === key);
    const target = index + direction;
    if (index < 0 || target < 0 || target >= value.length) return;
    const next = [...value];
    [next[index], next[target]] = [next[target], next[index]];
    onChange(next);
  }

  function setCaption(key: string, caption: string) {
    onChange(
      value.map((item) => (item.key === key ? { ...item, caption } : item)),
    );
  }

  const busy = tasks.some((task) => !task.error && task.progress < 100);

  return (
    <div className="flex flex-col gap-3">
      <div
        onDragOver={(event) => {
          event.preventDefault();
          if (!disabled) setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          if (!disabled && event.dataTransfer.files.length > 0) {
            void handleFiles(event.dataTransfer.files);
          }
        }}
        className={cn(
          "flex flex-col items-center justify-center gap-2 rounded-retro border border-dashed border-line bg-panel-alt px-4 py-6 text-center transition-colors",
          dragging && "border-accent bg-panel",
        )}
      >
        <UploadCloud className="size-6 text-muted" />
        <p className="text-sm text-muted">
          Arrastra imágenes o videos aquí, o{" "}
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={disabled}
            className="font-semibold text-ink underline underline-offset-2 disabled:opacity-50"
          >
            selecciona archivos
          </button>
          .
        </p>
        <p className="font-mono text-[9px] uppercase tracking-wider text-muted">
          Imágenes ≤ 10 MB · videos ≤ 100 MB
        </p>
        <Button
          type="button"
          size="sm"
          variant="accent"
          disabled={disabled || busy}
          onClick={() => inputRef.current?.click()}
        >
          <Plus className="size-3.5" />
          Añadir media
        </Button>
        <input
          ref={inputRef}
          type="file"
          accept="image/*,video/*"
          multiple
          hidden
          onChange={(event) => {
            if (event.target.files) void handleFiles(event.target.files);
            event.target.value = "";
          }}
        />
      </div>

      {tasks.length > 0 ? (
        <ul className="flex flex-col gap-1.5">
          {tasks.map((task) => (
            <li
              key={task.id}
              className="rounded-retro-sm border border-line bg-panel px-2.5 py-2"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="flex min-w-0 items-center gap-1.5 font-mono text-[10px] text-muted">
                  {task.error ? (
                    <span className="size-1.5 rounded-full bg-danger" />
                  ) : task.progress < 100 ? (
                    <Loader2 className="size-3 animate-spin" />
                  ) : (
                    <span className="size-1.5 rounded-full bg-success" />
                  )}
                  <span className="truncate">{task.name}</span>
                </span>
                <button
                  type="button"
                  onClick={() =>
                    updateTasks((current) =>
                      current.filter((entry) => entry.id !== task.id),
                    )
                  }
                  aria-label="Quitar de la lista"
                  className="text-muted hover:text-ink"
                >
                  <Trash2 className="size-3" />
                </button>
              </div>
              {task.error ? (
                <p className="mt-1 text-[11px] text-danger">{task.error}</p>
              ) : (
                <ProgressBar value={task.progress} className="mt-1.5" />
              )}
            </li>
          ))}
        </ul>
      ) : null}

      {value.length > 0 ? (
        <ul className="grid gap-2 sm:grid-cols-2">
          {value.map((item, index) => {
            const isCover = item.key === coverKey;
            return (
              <li
                key={item.key}
                className={cn(
                  "flex flex-col gap-2 rounded-retro border bg-panel p-2",
                  isCover ? "border-accent" : "border-line",
                )}
              >
                <div className="relative aspect-video overflow-hidden rounded-retro-sm border border-line bg-panel-alt">
                  {item.type === "VIDEO" ? (
                    <video
                      src={item.url}
                      poster={item.posterUrl ?? undefined}
                      muted
                      playsInline
                      preload="metadata"
                      className="size-full object-cover"
                    />
                  ) : (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={item.thumbUrl ?? item.url}
                      alt={item.caption ?? `Media ${index + 1}`}
                      className="size-full object-cover"
                    />
                  )}
                  <span className="absolute left-1.5 top-1.5 inline-flex items-center gap-1 rounded-retro-sm border border-line bg-panel/90 px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-wider">
                    {item.type === "VIDEO" ? (
                      <Video className="size-3" />
                    ) : (
                      <ImageIcon className="size-3" />
                    )}
                    {item.type}
                  </span>
                  {isCover ? (
                    <span className="absolute right-1.5 top-1.5 rounded-retro-sm border border-accent bg-accent px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-wider text-accent-ink">
                      Portada
                    </span>
                  ) : null}
                </div>

                <Input
                  value={item.caption ?? ""}
                  onChange={(event) => setCaption(item.key, event.target.value)}
                  placeholder="Pie de foto (opcional)"
                  className="h-8 text-xs"
                  maxLength={300}
                />

                <div className="flex items-center justify-between gap-1">
                  <div className="flex items-center gap-0.5">
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      aria-label="Mover antes"
                      disabled={index === 0}
                      onClick={() => move(item.key, -1)}
                    >
                      <ArrowUp className="size-3.5" />
                    </Button>
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      aria-label="Mover después"
                      disabled={index === value.length - 1}
                      onClick={() => move(item.key, 1)}
                    >
                      <ArrowDown className="size-3.5" />
                    </Button>
                  </div>
                  <div className="flex items-center gap-0.5">
                    {!isCover ? (
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => onCoverChange(item.key)}
                      >
                        <Star className="size-3.5" />
                        Portada
                      </Button>
                    ) : null}
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      aria-label="Eliminar media"
                      onClick={() => remove(item.key)}
                    >
                      <Trash2 className="size-3.5" />
                    </Button>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}
