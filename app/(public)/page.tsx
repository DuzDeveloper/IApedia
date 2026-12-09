import { connection } from "next/server";
import { Chip } from "@/components/ui/chip";
import { Catalog } from "@/components/public/catalog";
import { getPublicCatalog } from "@/lib/public-data";

export const instant = false;

export default async function HomePage() {
  await connection();
  const { categories, skills } = await getPublicCatalog();
  const subcategoryCount = categories.reduce(
    (total, category) => total + category.subcategories.length,
    0,
  );

  return (
    <main className="mx-auto w-[90%] max-w-[1800px] py-6">
      <section className="mb-6 overflow-hidden rounded-retro border border-line bg-panel">
        <div className="flex flex-col gap-3 p-4 sm:p-5">
          <h1 className="max-w-2xl font-pixel text-lg uppercase leading-[1.2] tracking-wide sm:text-2xl">
            Biblioteca de skills <span className="text-accent">IA</span> y sus
            repositorios
          </h1>
          <p className="max-w-2xl text-[13px] leading-relaxed text-muted">
            Un archivo curado de herramientas, flujos y repositorios para
            desarrollo y edición. Filtra por categoría o busca por nombre, tag o
            repo.
          </p>
          <div className="flex flex-wrap items-center gap-2 pt-0.5">
            <Chip variant="accent">{skills.length} skills</Chip>
            <Chip variant="solid">{categories.length} categorías</Chip>
            <Chip>{subcategoryCount} subcategorías</Chip>
          </div>
        </div>
      </section>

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
