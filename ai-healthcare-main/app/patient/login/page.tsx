"use client";

import { PortalLogin, type PortalDemoPreset } from "@/components/portal-login";
import { DEMO_PATIENT_ACCOUNTS, type PatientSession } from "@/lib/patient-accounts";

const patientPresets: PortalDemoPreset[] = DEMO_PATIENT_ACCOUNTS.map((account) => ({
  email: account.email,
  password: account.password,
  title: account.displayName,
  subtitle: `${account.city} · Age ${account.age} · ${account.careFocus}`,
}));

function extractPatientSession(payload: Record<string, unknown>) {
  const patient = payload.patient as PatientSession | null | undefined;
  if (!patient) return null;
  return {
    title: `${patient.displayName} (${patient.city})`,
    subtitle: `${patient.email} · ${patient.careFocus}`,
  };
}

export default function PatientLoginPage() {
  return (
    <PortalLogin
      portalLabel="For patients"
      eyebrow="Patient portal"
      heading="Patient sign in"
      subtitle="Sign in to view your care plans, treatment estimates, and saved hospital shortlists."
      emailLabel="Patient email"
      emailPlaceholder="aarav.sharma@aarogyapath.demo"
      submitLabel="Sign in to patient workspace"
      apiPath="/api/patient/login"
      redirectHref="/patient"
      dashboardLabel="Workspace"
      altPrompt={{
        label: "Need urgent guidance now?",
        href: "/patient/emergency",
        linkText: "Open emergency contacts →",
      }}
      demoTitle="Demo patient logins"
      demoSubtitle="Select a preset account to fill or sign in"
      iconKind="patient"
      presets={patientPresets}
      extractSession={extractPatientSession}
    />
  );
}
