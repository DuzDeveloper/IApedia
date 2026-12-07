import { connection } from "next/server";
import {
  TemplatesManager,
  type AdminTemplate,
} from "@/components/admin/templates-manager";
import { prisma } from "@/lib/db";

export default async function AdminTemplatesPage() {
  await connection();
  let templates: AdminTemplate[] = [];

  try {
    const rows = await prisma.template.findMany({
      orderBy: [{ isBuiltin: "desc" }, { name: "asc" }],
    });
    templates = rows.map((template) => ({
      id: template.id,
      name: template.name,
      description: template.description,
      sectionCount: Array.isArray(template.sections)
        ? template.sections.length
        : 0,
      isBuiltin: template.isBuiltin,
    }));
  } catch {
    templates = [];
  }

  return <TemplatesManager initialTemplates={templates} />;
}
