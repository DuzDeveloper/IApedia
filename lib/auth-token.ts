const encoder = new TextEncoder();

export const SESSION_COOKIE = "iapedia_session";
export const SESSION_MAX_AGE = 60 * 60 * 24 * 7;

function encodeBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary)
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

function decodeBase64Url(value: string): Uint8Array {
  const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
  const padded = normalized + "===".slice((normalized.length + 3) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }
  return bytes;
}

function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let index = 0; index < a.length; index += 1) {
    diff |= a.charCodeAt(index) ^ b.charCodeAt(index);
  }
  return diff === 0;
}

async function hmac(data: string, secret: string): Promise<Uint8Array> {
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signature = await crypto.subtle.sign("HMAC", key, encoder.encode(data));
  return new Uint8Array(signature);
}

export async function createSessionToken(
  secret: string,
  ttlSeconds: number = SESSION_MAX_AGE,
): Promise<string> {
  const payload = encodeBase64Url(
    encoder.encode(
      JSON.stringify({ exp: Math.floor(Date.now() / 1000) + ttlSeconds }),
    ),
  );
  const signature = encodeBase64Url(await hmac(payload, secret));
  return `${payload}.${signature}`;
}

export async function verifySessionToken(
  token: string,
  secret: string,
): Promise<boolean> {
  const [payload, signature] = token.split(".");
  if (!payload || !signature) return false;

  const expected = encodeBase64Url(await hmac(payload, secret));
  if (!timingSafeEqual(signature, expected)) return false;

  try {
    const decoded = JSON.parse(
      new TextDecoder().decode(decodeBase64Url(payload)),
    ) as { exp?: unknown };
    return (
      typeof decoded.exp === "number" &&
      decoded.exp > Math.floor(Date.now() / 1000)
    );
  } catch {
    return false;
  }
}

export async function verifyPassword(
  input: string,
  expected: string,
): Promise<boolean> {
  const [inputHash, expectedHash] = await Promise.all([
    crypto.subtle.digest("SHA-256", encoder.encode(input)),
    crypto.subtle.digest("SHA-256", encoder.encode(expected)),
  ]);
  return timingSafeEqual(
    encodeBase64Url(new Uint8Array(inputHash)),
    encodeBase64Url(new Uint8Array(expectedHash)),
  );
}
