import { prisma } from "@/lib/db";
import { badRequest, cleanText, readJson, serverError } from "@/lib/validation";

export async function GET() {
  try {
    const templates = await prisma.template.findMany({
      orderBy: [{ isBuiltin: "desc" }, { name: "asc" }],
    });
    return Response.json({ templates });
  } catch {
    return serverError("No se pudieron cargar las plantillas");
  }
}

export async function POST(request: Request) {
  const body = await readJson(request);
  const name = cleanText(body.name, 80);
  if (!name) return badRequest("El nombre de la plantilla es obligatorio");

  try {
    const sections = Array.isArray(body.sections) ? body.sections : [];
    const template = await prisma.template.create({
      data: {
        name,
        description: cleanText(body.description, 300) || null,
        sections: sections as object[],
      },
    });
    return Response.json({ template }, { status: 201 });
  } catch {
    return serverError("No se pudo crear la plantilla");
  }
}
