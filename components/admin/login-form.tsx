"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, LogIn } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";

export function LoginForm({ next }: { next: string }) {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [visible, setVisible] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!password || loading) return;

    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const payload = (await response.json()) as { error?: string };
      if (!response.ok) {
        throw new Error(payload.error ?? "No se pudo iniciar sesión.");
      }
      router.replace(next);
      router.refresh();
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Error inesperado al entrar.",
      );
      setLoading(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4">
      <Field label="Contraseña" htmlFor="admin-password">
        <div className="relative">
          <Input
            id="admin-password"
            name="password"
            type={visible ? "text" : "password"}
            autoComplete="current-password"
            autoFocus
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="••••••••••"
            className="pr-10"
          />
          <button
            type="button"
            onClick={() => setVisible((value) => !value)}
            aria-label={visible ? "Ocultar contraseña" : "Mostrar contraseña"}
            className="absolute right-1 top-1 inline-flex size-7 items-center justify-center rounded-retro-sm text-muted hover:bg-panel-alt hover:text-ink"
          >
            {visible ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
          </button>
        </div>
      </Field>

      {error ? (
        <p
          role="alert"
          className="rounded-retro border border-danger bg-panel-alt px-3 py-2 text-xs text-danger"
        >
          {error}
        </p>
      ) : null}

      <Button
        type="submit"
        variant="accent"
        disabled={loading || !password}
        className="w-full"
      >
        <LogIn className="size-3.5" />
        {loading ? "Comprobando…" : "Entrar"}
      </Button>
    </form>
  );
}
