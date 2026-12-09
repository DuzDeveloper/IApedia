import { connection } from "next/server";
import { Catalog } from "@/components/public/catalog";
import { getPublicCatalog } from "@/lib/public-data";

export const instant = false;

export default async function HomePage() {
  await connection();
  const { categories, skills } = await getPublicCatalog();

  return (
    <main className="mx-auto w-[90%] max-w-[1800px] py-6">
      {skills.length === 0 ? (
        <div className="rounded-retro border border-dashed border-line bg-panel p-8 text-center">
          <p className="font-pixel text-xs uppercase tracking-wider">
            Catálogo vacío
          </p>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted">
            Todavía no hay skills publicadas. Entra al panel de administración
            para crear la primera o ejecuta el seed de datos de ejemplo.
          </p>
        </div>
      ) : (
        <Catalog categories={categories} skills={skills} />
      )}
    </main>
  );
}
