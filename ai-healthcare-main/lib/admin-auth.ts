import { createHmac, timingSafeEqual } from "node:crypto";
import { DEMO_ORG_ACCOUNTS, type AdminOrgSession } from "@/lib/admin-orgs";

export const ORG_SESSION_COOKIE = "medibot_org_session";
const SESSION_TTL_MS = 24 * 60 * 60 * 1000;

function getConfiguredKey(): string {
  return process.env.ADMIN_KEY || process.env.ADMIN_API_KEY || "";
}

function getSigningSecret(): string {
  const configured = getConfiguredKey();
  if (configured) return configured;
  if (process.env.NODE_ENV !== "production") {
    return "medibot-local-dev-org-session";
  }
  return "";
}

export function isAdminConfigured(): boolean {
  return Boolean(getConfiguredKey()) || process.env.NODE_ENV !== "production";
}

export function verifyOrgCredentials(
  email: string,
  password: string,
): AdminOrgSession | null {
  const cleanEmail = email.trim().toLowerCase();
  const match = DEMO_ORG_ACCOUNTS.find(
    (account) =>
      account.email.toLowerCase() === cleanEmail &&
      account.password === password,
  );
  if (!match) return null;
  const { password: _password, ...session } = match;
  void _password;
  return session;
}

export function createOrgSessionToken(org: AdminOrgSession): string {
  const secret = getSigningSecret();
  if (!secret) {
    throw new Error("Administrator key is not configured.");
  }
  const payload = Buffer.from(
    JSON.stringify({ ...org, exp: Date.now() + SESSION_TTL_MS }),
  ).toString("base64url");
  const signature = createHmac("sha256", secret)
    .update(payload)
    .digest("base64url");
  return `${payload}.${signature}`;
}

export function readOrgSession(request: Request): AdminOrgSession | null {
  const secret = getSigningSecret();
  if (!secret) return null;

  const cookieHeader = request.headers.get("cookie");
  if (!cookieHeader) return null;

  const cookies = cookieHeader.split(";");
  let rawToken = "";
  for (const part of cookies) {
    const trimmed = part.trim();
    if (trimmed.startsWith(`${ORG_SESSION_COOKIE}=`)) {
      rawToken = decodeURIComponent(
        trimmed.slice(ORG_SESSION_COOKIE.length + 1),
      );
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
    ) as AdminOrgSession & { exp?: number };
    if (typeof parsed.exp !== "number" || parsed.exp <= Date.now()) {
      return null;
    }
    const account = DEMO_ORG_ACCOUNTS.find((a) => a.email === parsed.email);
    if (!account) return null;
    const { password: _password, ...session } = account;
    void _password;
    return session;
  } catch {
    return null;
  }
}

export function requireAdminKey(request: Request): Response | null {
  const expectedKey = getConfiguredKey();
  if (!expectedKey) {
    if (process.env.NODE_ENV !== "production") return null;
    return Response.json(
      { error: "Administrator endpoints are disabled until ADMIN_KEY is configured." },
      { status: 503 },
    );
  }
  const authorization = request.headers.get("authorization");
  if (authorization === `Bearer ${expectedKey}`) {
    return null;
  }
  if (readOrgSession(request)) {
    return null;
  }
  return Response.json(
    { error: "Valid administrator credentials are required." },
    { status: 401 },
  );
}
