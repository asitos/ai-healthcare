"use client";

import dynamic from "next/dynamic";

const HealthcareScroll3D = dynamic(
  () => import("@/components/HealthcareScroll3D"),
  { ssr: false },
);

export function BackgroundDna() {
  return <HealthcareScroll3D />;
}
