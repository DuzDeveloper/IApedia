"use client";

import { useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  GitFork,
  MinusCircle,
  ShieldCheck,
} from "lucide-react";
import { Button, buttonStyles } from "@/components/ui/button";
import { Chip } from "@/components/ui/chip";
import { Modal } from "@/components/ui/modal";
import type { RepoAnalysis } from "@/lib/repo-analysis";
import { cn } from "@/lib/utils";

function formatDate(iso: string): string {
  if (!iso) return "—";
  try {
    return new Intl.DateTimeFormat("es", { dateStyle: "medium" }).format(
      new Date(iso),
    );
  } catch {
    return "—";
  }
}

function CheckIcon({ score }: { score: number }) {
  if (score >= 7) {
    return <CheckCircle2 className="size-4 shrink-0 text-success" />;
  }
  if (score >= 4) {
    return <AlertTriangle className="size-4 shrink-0 text-warning" />;
  }
  return <MinusCircle className="size-4 shrink-0 text-danger" />;
}

function Signal({
  label,
  value,
}: {
  label: string;
  value: string | number;
}) {
  return (
    <div className="flex flex-col gap-0.5 rounded-retro-sm border border-line bg-panel-alt px-2.5 py-2">
      <span className="font-mono text-[9px] uppercase tracking-wider text-muted">
        {label}
      </span>
      <span className="font-mono text-xs text-ink">{value}</span>
    </div>
  );
}

function LoadingSkeleton() {
  return (
    <div className="flex flex-col gap-3" aria-label="Analizando repositorio">
      <div className="h-16 animate-pulse rounded-retro border border-line bg-panel-alt" />
      {[0, 1, 2, 3].map((row) => (
        <div
          key={row}
          className="h-9 animate-pulse rounded-retro border border-line bg-panel-alt"
        />
      ))}
      <p className="font-mono text-[10px] uppercase tracking-wider text-muted">
        Consultando GitHub + OpenSSF Scorecard…
      </p>
    </div>
  );
}

export function RepoAnalysisButton({
  repoUrl,
  className,
}: {
  repoUrl: string;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<RepoAnalysis | null>(null);

  async function analyze() {
    setOpen(true);
    if (data || loading) return;

    setLoading(true);
    setError(null);
    try {
      const response = await fetch(
        `/api/repo-analysis?url=${encodeURIComponent(repoUrl)}`,
      );
      const payload = (await response.json()) as RepoAnalysis & {
        error?: string;
      };
      if (!response.ok) {
        throw new Error(payload.error ?? "No se pudo analizar el repositorio");
      }
      setData(payload);
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Error inesperado al analizar",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <Button
        variant="default"
        size="sm"
        className={cn("w-full", className)}
        onClick={analyze}
      >
        <ShieldCheck className="size-3.5" />
        Analizar repo
      </Button>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Análisis de repositorio"
        className="max-w-2xl"
      >
        {loading ? <LoadingSkeleton /> : null}

        {!loading && error ? (
          <div className="flex flex-col items-start gap-3 rounded-retro border border-line bg-panel-alt p-4">
            <p className="flex items-center gap-2 text-sm text-danger">
              <AlertTriangle className="size-4" />
              {error}
            </p>
            <Button
              size="sm"
              onClick={() => {
                setError(null);
                setData(null);
                void analyze();
              }}
            >
              Reintentar
            </Button>
          </div>
        ) : null}

        {!loading && !error && data ? (
          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-1">
              <div className="flex flex-wrap items-center gap-2">
                <a
                  href={data.links.repo}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="font-pixel text-sm uppercase tracking-wider underline-offset-4 hover:underline"
                >
                  {data.repo.fullName}
                </a>
                {data.repo.archived ? (
                  <Chip variant="danger">Archivado</Chip>
                ) : (
                  <Chip variant="solid">Activo</Chip>
                )}
              </div>
              {data.repo.description ? (
                <p className="text-sm text-muted">{data.repo.description}</p>
              ) : null}
            </div>

            {data.scorecard ? (
              <div className="rounded-retro border border-line bg-panel-alt p-3">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-baseline gap-2">
                    <span className="font-pixel text-3xl leading-none">
                      {data.scorecard.score.toFixed(1)}
                    </span>
                    <span className="font-mono text-[10px] uppercase tracking-wider text-muted">
                      / 10 Scorecard
                    </span>
                  </div>
                  <span className="font-mono text-[9px] uppercase tracking-wider text-muted">
                    {formatDate(data.scorecard.date)}
                  </span>
                </div>

                <div className="mt-3 max-h-56 overflow-y-auto rounded-retro-sm border border-line bg-panel">
                  {data.scorecard.checks.map((check) => (
                    <div
                      key={check.name}
                      className="flex items-start gap-2 border-b border-line px-2.5 py-1.5 last:border-b-0"
                    >
                      <CheckIcon score={check.score} />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-[11px] text-ink">
                            {check.name}
                          </span>
                          <span className="font-mono text-[10px] text-muted">
                            {check.score}/10
                          </span>
                        </div>
                        {check.reason ? (
                          <p className="line-clamp-2 text-[11px] leading-snug text-muted">
                            {check.reason}
                          </p>
                        ) : null}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="rounded-retro border border-dashed border-line bg-panel-alt p-3 text-sm text-muted">
                OpenSSF Scorecard todavía no tiene un análisis para este
                repositorio. Puedes ver el detalle en Snyk y en la pestaña de
                seguridad de GitHub.
              </div>
            )}

            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              <Signal label="Estrellas" value={data.repo.stars} />
              <Signal label="Forks" value={data.repo.forks} />
              <Signal label="Issues" value={data.repo.openIssues} />
              <Signal label="Lenguaje" value={data.repo.language ?? "—"} />
              <Signal label="Licencia" value={data.repo.license ?? "—"} />
              <Signal label="Último push" value={formatDate(data.repo.pushedAt)} />
            </div>

            <div className="flex flex-wrap gap-2">
              <a
                href={data.links.snyk}
                target="_blank"
                rel="noreferrer noopener"
                className={buttonStyles({ size: "sm", variant: "accent" })}
              >
                <ExternalLink className="size-3.5" />
                Analizar en Snyk
              </a>
              <a
                href={data.links.security}
                target="_blank"
                rel="noreferrer noopener"
                className={buttonStyles({ size: "sm" })}
              >
                <ShieldCheck className="size-3.5" />
                Seguridad en GitHub
              </a>
              <a
                href={data.links.repo}
                target="_blank"
                rel="noreferrer noopener"
                className={buttonStyles({ size: "sm" })}
              >
                <GitFork className="size-3.5" />
                Repositorio
              </a>
            </div>

            <p className="border-t border-dashed border-line pt-3 text-[11px] leading-snug text-muted">
              Análisis heurístico basado en señales públicas (GitHub + OpenSSF
              Scorecard). No garantiza que el repositorio esté libre de malware:
              revisa siempre el código y las dependencias antes de ejecutarlo.
            </p>
          </div>
        ) : null}
      </Modal>
    </>
  );
}
