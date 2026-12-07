import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const TAG_COLORS = {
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

const CATEGORIES = [
  {
    name: "Dev",
    slug: "dev",
    order: 0,
    subcategories: [
      { name: "UI/UX", slug: "ui-ux" },
      { name: "Front-end", slug: "front-end" },
      { name: "Back-end", slug: "back-end" },
    ],
  },
  {
    name: "Edición",
    slug: "edicion",
    order: 1,
    subcategories: [
      { name: "Estilos de animación", slug: "estilos-animacion" },
      { name: "Motion graphics", slug: "motion-graphics" },
      { name: "Guiones", slug: "guiones" },
    ],
  },
];

const SKILLS = [
  {
    slug: "cursor-rules",
    name: "Cursor Rules",
    shortDescription:
      "Plantillas de reglas para que Cursor entienda el stack, los estilos y las convenciones de tu proyecto desde el primer prompt.",
    category: "dev",
    subcategory: "front-end",
    tags: ["IA", "IDE", "Prompts"],
    repoUrl: "https://github.com/example/cursor-rules",
    sections: [
      {
        type: "EXAMPLE",
        title: "Ejemplo de regla",
        data: {
          text: "Usa TypeScript estricto, componentes funcionales y Tailwind. Nunca uses `any` sin justificarlo.",
        },
      },
    ],
  },
  {
    slug: "shadcn-ui",
    name: "shadcn/ui",
    shortDescription:
      "Colección de componentes accesibles y personalizables que se copian a tu repo. Base sólida para interfaces rápidas y consistentes.",
    category: "dev",
    subcategory: "ui-ux",
    tags: ["React", "Tailwind", "Componentes"],
    repoUrl: "https://github.com/shadcn-ui/ui",
    sections: [
      {
        type: "TEXT",
        title: "Por qué usarlo",
        data: {
          text: "Los componentes viven en tu repositorio: puedes adaptarlos sin pelearte con overrides ni dependencias cerradas.",
        },
      },
      {
        type: "LINKS",
        title: "Recursos",
        data: {
          text: "Documentación | https://ui.shadcn.com\nRepositorio | https://github.com/shadcn-ui/ui",
        },
      },
    ],
  },
  {
    slug: "framer-motion",
    name: "Framer Motion",
    shortDescription:
      "Librería de animación para React: transiciones declarativas, gestos y layouts animados sin pelear con el estado.",
    category: "dev",
    subcategory: "front-end",
    tags: ["React", "Animación", "Motion"],
    repoUrl: "https://github.com/framer/motion",
    sections: [
      {
        type: "CODE",
        title: "Transición básica",
        data: {
          language: "tsx",
          text: '<motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} />',
        },
      },
    ],
  },
  {
    slug: "runway-gen-3",
    name: "Runway Gen-3",
    shortDescription:
      "Generación de video a partir de texto o imagen. Útil para planos cortos, transiciones y pruebas de concepto rápidas.",
    category: "edicion",
    subcategory: "motion-graphics",
    tags: ["Video", "IA", "Generativo"],
    sections: [
      {
        type: "NOTE",
        title: "Consejo",
        data: {
          text: "Describe cámara, luz y movimiento en el prompt. Los planos de 3–5 segundos suelen dar mejores resultados.",
        },
      },
    ],
  },
  {
    slug: "guiones-en-3-actos",
    name: "Guiones en 3 actos",
    shortDescription:
      "Plantilla de estructura narrativa para piezas cortas: gancho, conflicto y resolución en menos de 60 segundos.",
    category: "edicion",
    subcategory: "guiones",
    tags: ["Storytelling", "Plantilla"],
    sections: [
      {
        type: "EXAMPLE",
        title: "Estructura",
        data: {
          text: "1. Gancho (0–5 s)\n2. Conflicto (5–35 s)\n3. Resolución + CTA (35–60 s)",
        },
      },
    ],
  },
  {
    slug: "lottie-animations",
    name: "Lottie Animations",
    shortDescription:
      "Animaciones vectoriales ligeras para web y apps. Exporta desde After Effects y reproduce con una sola librería.",
    category: "dev",
    subcategory: "ui-ux",
    tags: ["Animación", "SVG", "Web"],
    repoUrl: "https://github.com/airbnb/lottie-web",
    sections: [],
  },
  {
    slug: "supabase",
    name: "Supabase",
    shortDescription:
      "Backend como servicio con Postgres, auth y storage. Ideal para prototipos que luego escalan sin reescribir todo.",
    category: "dev",
    subcategory: "back-end",
    tags: ["Postgres", "Auth", "BaaS"],
    repoUrl: "https://github.com/supabase/supabase",
    sections: [],
  },
  {
    slug: "after-effects",
    name: "After Effects",
    shortDescription:
      "Estándar para motion graphics y composición. Se combina con IA para generar assets y acelerar el proceso creativo.",
    category: "edicion",
    subcategory: "estilos-animacion",
    tags: ["Motion", "Composición"],
    sections: [],
  },
];

const TEMPLATES = [
  {
    name: "Ficha de herramienta",
    description:
      "Estructura base para documentar una herramienta: introducción, ejemplo y enlaces.",
    isBuiltin: true,
    sections: [
      { type: "TEXT", title: "Introducción", data: { text: "" } },
      { type: "EXAMPLE", title: "Ejemplo", data: { text: "" } },
      { type: "LINKS", title: "Enlaces", data: { text: "" } },
    ],
  },
  {
    name: "Tutorial paso a paso",
    description: "Secciones para explicar un flujo de trabajo de principio a fin.",
    isBuiltin: true,
    sections: [
      { type: "TEXT", title: "Qué vas a conseguir", data: { text: "" } },
      { type: "TEXT", title: "Requisitos", data: { text: "" } },
      { type: "CODE", title: "Paso 1", data: { text: "", language: "" } },
      { type: "NOTE", title: "Notas", data: { text: "" } },
    ],
  },
];

async function main() {
  const categoryIds = new Map();
  const subcategoryIds = new Map();

  for (const category of CATEGORIES) {
    const row = await prisma.category.upsert({
      where: { slug: category.slug },
      update: { name: category.name, order: category.order },
      create: {
        name: category.name,
        slug: category.slug,
        order: category.order,
      },
    });
    categoryIds.set(category.slug, row.id);

    for (const [index, subcategory] of category.subcategories.entries()) {
      const subRow = await prisma.subcategory.upsert({
        where: {
          categoryId_slug: { categoryId: row.id, slug: subcategory.slug },
        },
        update: { name: subcategory.name, order: index },
        create: {
          name: subcategory.name,
          slug: subcategory.slug,
          order: index,
          categoryId: row.id,
        },
      });
      subcategoryIds.set(subcategory.slug, subRow.id);
    }
  }

  const tagIds = new Map();
  for (const [name, color] of Object.entries(TAG_COLORS)) {
    const slug = name
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
    const tag = await prisma.tag.upsert({
      where: { slug },
      update: { name, color },
      create: { name, slug, color },
    });
    tagIds.set(name, tag.id);
  }

  for (const template of TEMPLATES) {
    const existing = await prisma.template.findFirst({
      where: { name: template.name },
    });
    if (!existing) {
      await prisma.template.create({
        data: {
          name: template.name,
          description: template.description,
          isBuiltin: template.isBuiltin,
          sections: template.sections,
        },
      });
    }
  }

  for (const skill of SKILLS) {
    const categoryId = categoryIds.get(skill.category);
    const subcategoryId = skill.subcategory
      ? subcategoryIds.get(skill.subcategory)
      : undefined;

    if (!categoryId) continue;

    const row = await prisma.skill.upsert({
      where: { slug: skill.slug },
      update: {
        name: skill.name,
        shortDescription: skill.shortDescription,
        categoryId,
        subcategoryId: subcategoryId ?? null,
        repoUrl: skill.repoUrl ?? null,
        status: "PUBLISHED",
      },
      create: {
        name: skill.name,
        slug: skill.slug,
        shortDescription: skill.shortDescription,
        categoryId,
        subcategoryId: subcategoryId ?? null,
        repoUrl: skill.repoUrl ?? null,
        status: "PUBLISHED",
      },
    });

    await prisma.skillTag.deleteMany({ where: { skillId: row.id } });
    const tagEntries = skill.tags
      .map((name, order) => ({ tagId: tagIds.get(name), order }))
      .filter((entry) => Boolean(entry.tagId));
    if (tagEntries.length > 0) {
      await prisma.skillTag.createMany({
        data: tagEntries.map((entry) => ({
          skillId: row.id,
          tagId: entry.tagId,
          order: entry.order,
        })),
      });
    }

    const sectionCount = await prisma.section.count({
      where: { skillId: row.id },
    });
    if (sectionCount === 0 && skill.sections.length > 0) {
      await prisma.section.createMany({
        data: skill.sections.map((section, order) => ({
          skillId: row.id,
          type: section.type,
          title: section.title,
          data: section.data,
          order,
        })),
      });
    }
  }

  console.log(
    `Seed listo: ${CATEGORIES.length} categorías, ${Object.keys(TAG_COLORS).length} tags, ${SKILLS.length} skills, ${TEMPLATES.length} plantillas.`,
  );
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
