import { getRepoAnalysis, parseGitHubRepo } from "@/lib/repo-analysis";

export async function GET(request: Request) {
  const url = new URL(request.url).searchParams.get("url")?.trim() ?? "";

  if (!parseGitHubRepo(url)) {
    return Response.json(
      { error: "Introduce una URL válida de github.com" },
      { status: 400 },
    );
  }

  try {
    const analysis = await getRepoAnalysis(url);
    if (!analysis) {
      return Response.json(
        { error: "Repositorio no encontrado o no accesible" },
        { status: 404 },
      );
    }

    return Response.json(analysis, {
      headers: {
        "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=604800",
      },
    });
  } catch {
    return Response.json(
      { error: "No se pudo completar el análisis. Inténtalo más tarde." },
      { status: 502 },
    );
  }
}
