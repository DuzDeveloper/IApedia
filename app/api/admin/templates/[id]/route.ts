import { prisma } from "@/lib/db";
import { notFound, serverError } from "@/lib/validation";

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  try {
    const template = await prisma.template.findUnique({
      where: { id },
      select: { isBuiltin: true },
    });
    if (!template) return notFound("Plantilla no encontrada");
    if (template.isBuiltin) {
      return Response.json(
        { error: "Las plantillas integradas no se pueden eliminar" },
        { status: 400 },
      );
    }
    await prisma.template.delete({ where: { id } });
    return Response.json({ ok: true });
  } catch {
    return serverError("No se pudo eliminar la plantilla");
  }
}
