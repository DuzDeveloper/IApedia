import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import {
  SESSION_COOKIE,
  verifySessionToken,
} from "@/lib/auth-token";

async function isSkillPublished(slug: string): Promise<boolean | null> {
  try {
    const skill = await prisma.skill.findFirst({
      where: { slug, status: "PUBLISHED" },
      select: { id: true },
    });
    return Boolean(skill);
  } catch {
    // If the database check fails, let the page render and decide.
    return null;
  }
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname.startsWith("/skill/")) {
    const slug = decodeURIComponent(pathname.slice("/skill/".length))
      .split("/")[0]
      ?.trim();
    if (slug) {
      const published = await isSkillPublished(slug);
      if (published === false) {
        // Rewrite to a missing route so Next renders the not-found UI with a
        // real 404 status instead of a streamed soft 404.
        return NextResponse.rewrite(
          new URL("/__skill_not_found__", request.url),
          { status: 404 },
        );
      }
    }
    return NextResponse.next();
  }

  const secret = process.env.AUTH_SECRET;
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  const authenticated = Boolean(
    secret && token && (await verifySessionToken(token, secret)),
  );

  if (pathname.startsWith("/api/admin")) {
    if (!authenticated) {
      return NextResponse.json({ error: "No autorizado" }, { status: 401 });
    }
    return NextResponse.next();
  }

  if (pathname === "/admin/login") {
    if (authenticated) {
      return NextResponse.redirect(new URL("/admin", request.url));
    }
    return NextResponse.next();
  }

  if (pathname.startsWith("/admin") && !authenticated) {
    const loginUrl = new URL("/admin/login", request.url);
    if (pathname !== "/admin") {
      loginUrl.searchParams.set("next", pathname);
    }
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/admin",
    "/admin/:path*",
    "/api/admin/:path*",
    "/skill/:path*",
  ],
};
