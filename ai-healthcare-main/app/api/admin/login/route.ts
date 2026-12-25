import {
  ORG_SESSION_COOKIE,
  createOrgSessionToken,
  isAdminConfigured,
  readOrgSession,
  verifyAdminAccessKey,
  verifyOrgCredentials,
} from "@/lib/admin-auth";
import { buildSessionCookie } from "@/lib/session-token";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const org = readOrgSession(request);
  return Response.json({
    authenticated: Boolean(org),
    org,
  });
}

export async function POST(request: Request) {
  if (!isAdminConfigured()) {
    return Response.json(
      { error: "Organization login is disabled until ADMIN_KEY is configured." },
      { status: 503 },
    );
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return Response.json(
      { error: "Request body must be valid JSON." },
      { status: 400 },
    );
  }

  const adminKeyInput =
    typeof body.adminKey === "string" ? body.adminKey : null;
  const org =
    adminKeyInput !== null
      ? verifyAdminAccessKey(adminKeyInput)
      : verifyOrgCredentials(
          typeof body.email === "string" ? body.email : "",
          typeof body.password === "string" ? body.password : "",
        );

  if (!org) {
    return Response.json(
      {
        error:
          adminKeyInput !== null
            ? "Invalid administrator access key."
            : "Invalid organization email or password.",
      },
      { status: 401 },
    );
  }

  const token = createOrgSessionToken(org);
  return Response.json(
    { authenticated: true, org },
    {
      headers: {
        "Set-Cookie": buildSessionCookie(ORG_SESSION_COOKIE, token, 24 * 60 * 60),
      },
    },
  );
}

export async function DELETE() {
  return Response.json(
    { authenticated: false, org: null },
    {
      headers: {
        "Set-Cookie": buildSessionCookie(ORG_SESSION_COOKIE, "", 0),
      },
    },
  );
}
