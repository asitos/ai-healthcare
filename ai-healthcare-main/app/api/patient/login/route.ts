import {
  PATIENT_SESSION_COOKIE,
  createPatientSessionToken,
  readPatientSession,
  verifyPatientCredentials,
} from "@/lib/patient-auth";
import { buildSessionCookie } from "@/lib/session-token";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const patient = readPatientSession(request);
  return Response.json({
    authenticated: Boolean(patient),
    patient,
  });
}

export async function POST(request: Request) {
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
  const patient = verifyPatientCredentials(email, password);
  if (!patient) {
    return Response.json(
      { error: "Invalid patient email or password." },
      { status: 401 },
    );
  }

  const token = createPatientSessionToken(patient);
  return Response.json(
    { authenticated: true, patient },
    {
      headers: {
        "Set-Cookie": buildSessionCookie(
          PATIENT_SESSION_COOKIE,
          token,
          24 * 60 * 60,
        ),
      },
    },
  );
}

export async function DELETE() {
  return Response.json(
    { authenticated: false, patient: null },
    {
      headers: {
        "Set-Cookie": buildSessionCookie(PATIENT_SESSION_COOKIE, "", 0),
      },
    },
  );
}
