import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, Lock } from "lucide-react";
import { LoginForm } from "@/components/admin/login-form";
import { Window } from "@/components/ui/window";

export const metadata: Metadata = {
  title: "Acceso admin",
  robots: { index: false, follow: false },
};

export const instant = false;

export default async function AdminLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const { next } = await searchParams;
  const safeNext = next && next.startsWith("/admin") ? next : "/admin";

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center px-4 py-10">
      <Window
        title="IApedia · acceso restringido"
        tone="accent"
        bodyClassName="flex flex-col gap-4 p-6"
      >
        <div className="flex flex-col items-center gap-2 text-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/iapedia-logo.svg"
            alt="IApedia"
            width={72}
            height={72}
            className="size-18 rounded-retro border border-line"
          />
          <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-widest text-muted">
            <Lock className="size-3.5" />
            Módulo de administración
          </div>
        </div>
        <h1 className="text-center font-pixel text-lg uppercase leading-tight">
          Identifícate para gestionar el catálogo
        </h1>
        <LoginForm next={safeNext} />
      </Window>

      <Link
        href="/"
        className="mt-4 inline-flex items-center justify-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-muted hover:text-ink"
      >
        <ArrowLeft className="size-3.5" />
        Volver al catálogo
      </Link>
    </main>
  );
}
