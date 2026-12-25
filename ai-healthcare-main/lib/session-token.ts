import { createHmac, timingSafeEqual } from "node:crypto";

const SESSION_TTL_MS = 24 * 60 * 60 * 1000;

export function signSessionToken<T extends object>(
  payload: T,
  secret: string,
  ttlMs = SESSION_TTL_MS,
): string {
  if (!secret) {
    throw new Error("Session signing secret is missing.");
  }
  const encoded = Buffer.from(
    JSON.stringify({ ...payload, exp: Date.now() + ttlMs }),
  ).toString("base64url");
  const signature = createHmac("sha256", secret)
    .update(encoded)
    .digest("base64url");
  return `${encoded}.${signature}`;
}

export function verifySessionToken<T extends { exp?: number }>(
  request: Request,
  cookieName: string,
  secret: string,
): T | null {
  if (!secret) return null;
  const cookieHeader = request.headers.get("cookie");
  if (!cookieHeader) return null;

  let rawToken = "";
  for (const part of cookieHeader.split(";")) {
    const trimmed = part.trim();
    if (trimmed.startsWith(`${cookieName}=`)) {
      rawToken = decodeURIComponent(trimmed.slice(cookieName.length + 1));
      break;
    }
  }
  if (!rawToken) return null;

  const [payloadB64, signatureB64] = rawToken.split(".");
  if (!payloadB64 || !signatureB64) return null;

  const expectedSig = createHmac("sha256", secret).update(payloadB64).digest();
  let providedSig: Buffer;
  try {
    providedSig = Buffer.from(signatureB64, "base64url");
  } catch {
    return null;
  }
  if (
    providedSig.length !== expectedSig.length ||
    !timingSafeEqual(providedSig, expectedSig)
  ) {
    return null;
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(payloadB64, "base64url").toString("utf8"),
    ) as T;
    if (typeof parsed.exp !== "number" || parsed.exp <= Date.now()) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function buildSessionCookie(
  cookieName: string,
  value: string,
  maxAgeSeconds: number,
): string {
  const parts = [
    `${cookieName}=${encodeURIComponent(value)}`,
    "Path=/",
    "HttpOnly",
    "SameSite=Lax",
    `Max-Age=${maxAgeSeconds}`,
  ];
  if (process.env.NODE_ENV === "production") {
    parts.push("Secure");
  }
  return parts.join("; ");
}
