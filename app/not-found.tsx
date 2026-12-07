import Link from "next/link";
import { Home } from "lucide-react";
import { buttonStyles } from "@/components/ui/button";
import { Window } from "@/components/ui/window";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-lg items-center px-4 py-16">
      <Window
        title="error 404"
        tone="accent"
        className="w-full"
        bodyClassName="p-0"
      >
        <div className="p-7 text-center">
          <p className="font-pixel text-4xl uppercase tracking-widest text-accent">
            404
          </p>
          <h1 className="mt-3 font-pixel text-base uppercase leading-tight tracking-wide">
            Página no encontrada
          </h1>
          <p className="mx-auto mt-3 max-w-sm text-sm leading-relaxed text-muted">
            La página que buscas no existe, cambió de dirección o todavía es un
            borrador sin publicar.
          </p>
          <Link
            href="/"
            className={buttonStyles({
              variant: "accent",
              className: "mt-6",
            })}
          >
            <Home className="size-3.5" />
            Volver al catálogo
          </Link>
        </div>
      </Window>
    </main>
  );
}
