import type { Category, Skill, Tag } from "@/lib/types";
import { slugify } from "@/lib/utils";

export const mockCategories: Category[] = [
  {
    id: "dev",
    name: "Dev",
    slug: "dev",
    subcategories: [
      { id: "ui-ux", name: "UI/UX", slug: "ui-ux" },
      { id: "front-end", name: "Front-end", slug: "front-end" },
      { id: "back-end", name: "Back-end", slug: "back-end" },
    ],
  },
  {
    id: "edicion",
    name: "Edición",
    slug: "edicion",
    subcategories: [
      { id: "estilos-animacion", name: "Estilos de animación", slug: "estilos-animacion" },
      { id: "motion-graphics", name: "Motion graphics", slug: "motion-graphics" },
      { id: "guiones", name: "Guiones", slug: "guiones" },
    ],
  },
];

const TAG_COLORS: Record<string, string> = {
  IA: "#0078D7",
  IDE: "#7C5CFF",
  Prompts: "#D6409F",
  React: "#0891B2",
  Tailwind: "#38BDF8",
  Componentes: "#0D9488",
  Animación: "#F97316",
  Motion: "#F59E0B",
  Video: "#E11D48",
  Generativo: "#8B5CF6",
  Storytelling: "#DB2777",
  Plantilla: "#16A34A",
  SVG: "#EA580C",
  Web: "#2563EB",
  Postgres: "#4F46E5",
  Auth: "#C026D3",
  BaaS: "#059669",
  Composición: "#EA580C",
};

function tag(name: string): Tag {
  return {
    id: slugify(name),
    name,
    slug: slugify(name),
    color: TAG_COLORS[name] ?? "#0078D7",
  };
}

export const mockSkills: Skill[] = [
  {
    id: "s1",
    slug: "cursor-rules",
    name: "Cursor Rules",
    shortDescription:
      "Plantillas de reglas para que Cursor entienda el stack, los estilos y las convenciones de tu proyecto desde el primer prompt.",
    categoryId: "dev",
    subcategoryId: "front-end",
    tags: ["IA", "IDE", "Prompts"].map(tag),
    repoUrl: "https://github.com/example/cursor-rules",
    media: [{ id: "m1", type: "image" }],
    status: "published",
    createdAt: "2026-11-28",
  },
  {
    id: "s2",
    slug: "shadcn-ui",
    name: "shadcn/ui",
    shortDescription:
      "Colección de componentes accesibles y personalizables que se copian a tu repo. Base sólida para interfaces rápidas y consistentes.",
    categoryId: "dev",
    subcategoryId: "ui-ux",
    tags: ["React", "Tailwind", "Componentes"].map(tag),
    repoUrl: "https://github.com/shadcn-ui/ui",
    media: [
      { id: "m2", type: "image" },
      { id: "m3", type: "video" },
      { id: "m4", type: "image" },
    ],
    status: "published",
    createdAt: "2026-11-25",
  },
  {
    id: "s3",
    slug: "framer-motion",
    name: "Framer Motion",
    shortDescription:
      "Librería de animación para React: transiciones declarativas, gestos y layouts animados sin pelear con el estado.",
    categoryId: "dev",
    subcategoryId: "front-end",
    tags: ["React", "Animación", "Motion"].map(tag),
    repoUrl: "https://github.com/framer/motion",
    media: [{ id: "m5", type: "video" }],
    status: "published",
    createdAt: "2026-11-21",
  },
  {
    id: "s4",
    slug: "runway-gen-3",
    name: "Runway Gen-3",
    shortDescription:
      "Generación de video a partir de texto o imagen. Útil para planos cortos, transiciones y pruebas de concepto rápidas.",
    categoryId: "edicion",
    subcategoryId: "motion-graphics",
    tags: ["Video", "IA", "Generativo"].map(tag),
    media: [
      { id: "m6", type: "video" },
      { id: "m7", type: "image" },
    ],
    status: "published",
    createdAt: "2026-11-18",
  },
  {
    id: "s5",
    slug: "guiones-en-3-actos",
    name: "Guiones en 3 actos",
    shortDescription:
      "Plantilla de estructura narrativa para piezas cortas: gancho, conflicto y resolución en menos de 60 segundos.",
    categoryId: "edicion",
    subcategoryId: "guiones",
    tags: ["Storytelling", "Plantilla"].map(tag),
    media: [{ id: "m8", type: "image" }],
    status: "published",
    createdAt: "2026-11-12",
  },
  {
    id: "s6",
    slug: "lottie-animations",
    name: "Lottie Animations",
    shortDescription:
      "Animaciones vectoriales ligeras para web y apps. Exporta desde After Effects y reproduce con una sola librería.",
    categoryId: "dev",
    subcategoryId: "ui-ux",
    tags: ["Animación", "SVG", "Web"].map(tag),
    repoUrl: "https://github.com/airbnb/lottie-web",
    media: [{ id: "m9", type: "video" }],
    status: "published",
    createdAt: "2026-11-08",
  },
  {
    id: "s7",
    slug: "supabase",
    name: "Supabase",
    shortDescription:
      "Backend como servicio con Postgres, auth y storage. Ideal para prototipos que luego escalan sin reescribir todo.",
    categoryId: "dev",
    subcategoryId: "back-end",
    tags: ["Postgres", "Auth", "BaaS"].map(tag),
    repoUrl: "https://github.com/supabase/supabase",
    media: [{ id: "m10", type: "image" }],
    status: "published",
    createdAt: "2026-11-02",
  },
  {
    id: "s8",
    slug: "after-effects",
    name: "After Effects",
    shortDescription:
      "Estándar para motion graphics y composición. Se combina con IA para generar assets y acelerar el proceso creativo.",
    categoryId: "edicion",
    subcategoryId: "estilos-animacion",
    tags: ["Motion", "Composición"].map(tag),
    media: [{ id: "m11", type: "image" }],
    status: "published",
    createdAt: "2026-10-29",
  },
];
