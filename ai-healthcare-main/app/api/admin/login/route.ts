import {
  ORG_SESSION_COOKIE,
  createOrgSessionToken,
  isAdminConfigured,
  readOrgSession,
  verifyOrgCredentials,
} from "@/lib/admin-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function buildSessionCookie(value: string, maxAgeSeconds: number): string {
  const parts = [
    `${ORG_SESSION_COOKIE}=${encodeURIComponent(value)}`,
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

  const email = typeof body.email === "string" ? body.email : "";
  const password = typeof body.password === "string" ? body.password : "";
  const org = verifyOrgCredentials(email, password);
  if (!org) {
    return Response.json(
      { error: "Invalid organization email or password." },
      { status: 401 },
    );
  }

  const token = createOrgSessionToken(org);
  return Response.json(
    { authenticated: true, org },
    {
      headers: {
        "Set-Cookie": buildSessionCookie(token, 24 * 60 * 60),
      },
    },
  );
}

export async function DELETE() {
  return Response.json(
    { authenticated: false, org: null },
    {
      headers: {
        "Set-Cookie": buildSessionCookie("", 0),
      },
    },
  );
}
