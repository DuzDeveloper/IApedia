import { cookies } from "next/headers";
import { SESSION_COOKIE, verifySessionToken } from "@/lib/auth-token";

export async function isAuthenticated(): Promise<boolean> {
  const secret = process.env.AUTH_SECRET;
  if (!secret) return false;

  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) return false;

  return verifySessionToken(token, secret);
}
