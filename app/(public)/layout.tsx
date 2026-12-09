import { SiteHeader } from "@/components/public/site-header";
import { getPublicCounts } from "@/lib/public-data";

export default async function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const counts = await getPublicCounts();

  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader counts={counts} />
      <div className="flex-1">{children}</div>
      <footer className="mt-10 border-t border-line bg-panel">
        <div className="mx-auto flex w-[90%] max-w-[1800px] flex-col items-center justify-between gap-2 py-5 text-center sm:flex-row sm:text-left">
          <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted">
            IApedia — archivo de skills IA
          </p>
          <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted">
            v1.0 · 2026
          </p>
        </div>
      </footer>
    </div>
  );
}
