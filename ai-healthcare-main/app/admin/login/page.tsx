"use client";

import { PortalLogin, type PortalDemoPreset } from "@/components/portal-login";
import { DEMO_ORG_ACCOUNTS, type AdminOrgSession } from "@/lib/admin-orgs";

const orgPresets: PortalDemoPreset[] = DEMO_ORG_ACCOUNTS.map((account) => ({
  email: account.email,
  password: account.password,
  title: account.hospitalName,
  subtitle: `${account.city} · ${account.role}`,
}));

function extractOrgSession(payload: Record<string, unknown>) {
  const org = payload.org as AdminOrgSession | null | undefined;
  if (!org) return null;
  return {
    title: `${org.hospitalName} (${org.city})`,
    subtitle: org.email,
  };
}

export default function AdminLoginPage() {
  return (
    <PortalLogin
      portalLabel="For care teams"
      eyebrow="Hospital & partner portal"
      heading="Organization sign in"
      subtitle="Sign in with your hospital desk account to manage treatment pricing, callback enquiries, and verified partner listings."
      emailLabel="Organization email"
      emailPlaceholder="hamidia.admin@aarogyapath.demo"
      submitLabel="Sign in to dashboard"
      apiPath="/api/admin/login"
      redirectHref="/admin"
      dashboardLabel="Dashboard"
      altPrompt={{
        label: "Have an admin key?",
        href: "/admin",
        linkText: "Open admin key view →",
      }}
      demoTitle="Demo hospital logins"
      demoSubtitle="Select a preset account to fill or sign in"
      iconKind="org"
      presets={orgPresets}
      extractSession={extractOrgSession}
    />
  );
}
