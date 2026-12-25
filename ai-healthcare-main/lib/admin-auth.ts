import { timingSafeEqual } from "node:crypto";
import { DEMO_ORG_ACCOUNTS, type AdminOrgSession } from "@/lib/admin-orgs";
import { signSessionToken, verifySessionToken } from "@/lib/session-token";

export const ORG_SESSION_COOKIE = "medibot_org_session";

export const SYSTEM_ADMIN_SESSION: AdminOrgSession = {
  email: "admin@aarogyapath.local",
  hospitalId: "",
  hospitalName: "Care team console",
  city: "All cities",
  category: "Administrator",
  role: "System Admin",
};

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

export function verifyAdminAccessKey(candidate: string): AdminOrgSession | null {
  const trimmed = candidate.trim();
  const expectedKey = getConfiguredKey();
  if (!expectedKey) {
    if (process.env.NODE_ENV !== "production" && trimmed) {
      return SYSTEM_ADMIN_SESSION;
    }
    return null;
  }
  const providedBuf = Buffer.from(trimmed, "utf8");
  const expectedBuf = Buffer.from(expectedKey, "utf8");
  if (
    providedBuf.length !== expectedBuf.length ||
    !timingSafeEqual(providedBuf, expectedBuf)
  ) {
    return null;
  }
  return SYSTEM_ADMIN_SESSION;
}

export function createOrgSessionToken(org: AdminOrgSession): string {
  return signSessionToken(org, getSigningSecret());
}

export function readOrgSession(request: Request): AdminOrgSession | null {
  const parsed = verifySessionToken<AdminOrgSession & { exp?: number }>(
    request,
    ORG_SESSION_COOKIE,
    getSigningSecret(),
  );
  if (!parsed) return null;
  if (
    parsed.email === SYSTEM_ADMIN_SESSION.email &&
    parsed.role === SYSTEM_ADMIN_SESSION.role
  ) {
    return SYSTEM_ADMIN_SESSION;
  }
  const account = DEMO_ORG_ACCOUNTS.find((a) => a.email === parsed.email);
  if (!account) return null;
  const { password: _password, ...session } = account;
  void _password;
  return session;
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
