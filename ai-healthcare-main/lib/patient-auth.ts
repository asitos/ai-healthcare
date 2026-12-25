import {
  DEMO_PATIENT_ACCOUNTS,
  type PatientSession,
} from "@/lib/patient-accounts";
import { signSessionToken, verifySessionToken } from "@/lib/session-token";

export const PATIENT_SESSION_COOKIE = "medibot_patient_session";

function getPatientSecret(): string {
  return (
    process.env.SESSION_SECRET ||
    process.env.ADMIN_KEY ||
    process.env.ADMIN_API_KEY ||
    "medibot-patient-demo-session"
  );
}

export function verifyPatientCredentials(
  email: string,
  password: string,
): PatientSession | null {
  const cleanEmail = email.trim().toLowerCase();
  const match = DEMO_PATIENT_ACCOUNTS.find(
    (account) =>
      account.email.toLowerCase() === cleanEmail &&
      account.password === password,
  );
  if (!match) return null;
  const { password: _password, ...session } = match;
  void _password;
  return session;
}

export function createPatientSessionToken(patient: PatientSession): string {
  return signSessionToken(patient, getPatientSecret());
}

export function readPatientSession(request: Request): PatientSession | null {
  const parsed = verifySessionToken<PatientSession & { exp?: number }>(
    request,
    PATIENT_SESSION_COOKIE,
    getPatientSecret(),
  );
  if (!parsed) return null;
  const account = DEMO_PATIENT_ACCOUNTS.find((a) => a.email === parsed.email);
  if (!account) return null;
  const { password: _password, ...session } = account;
  void _password;
  return session;
}
