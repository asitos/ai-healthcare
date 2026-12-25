import { getDatabase } from "@/lib/database";
import {
  deletePricingOverride,
  getPricingMultiplier,
  setPricingOverride,
} from "@/lib/healthcare";
import { requireAdminKey } from "@/lib/admin-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const unauthorized = requireAdminKey(request);
  if (unauthorized) return unauthorized;
  const db = getDatabase();
  const entries = db
    .prepare(
      `SELECT p.hospital_id AS hospitalId, h.name AS hospitalName,
              p.treatment_id AS treatmentId, t.name AS treatmentName,
              p.multiplier, p.min_override AS minOverride, p.max_override AS maxOverride,
              p.updated_at AS updatedAt
       FROM pricing_overrides p
       JOIN hospitals h ON h.id = p.hospital_id
       JOIN treatments t ON t.id = p.treatment_id
       ORDER BY p.updated_at DESC`,
    )
    .all();
  return Response.json({ entries });
}

export async function PATCH(request: Request) {
  const unauthorized = requireAdminKey(request);
  if (unauthorized) return unauthorized;
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return Response.json(
      { error: "Request body must be valid JSON." },
      { status: 400 },
    );
  }
  const { hospitalId, treatmentId, multiplier, minOverride, maxOverride } = body;

  const hasMin = minOverride !== undefined && minOverride !== null;
  const hasMax = maxOverride !== undefined && maxOverride !== null;

  if (typeof hospitalId !== "string" || typeof treatmentId !== "string") {
    return Response.json(
      { error: "Choose a valid hospital and treatment." },
      { status: 400 },
    );
  }

  let safeMin: number | null = null;
  let safeMax: number | null = null;
  let safeMultiplier = 1;

  if (hasMin || hasMax) {
    if (
      typeof minOverride !== "number" ||
      typeof maxOverride !== "number" ||
      !Number.isSafeInteger(minOverride) ||
      !Number.isSafeInteger(maxOverride) ||
      minOverride < 0 ||
      maxOverride < minOverride ||
      maxOverride > 5_000_000
    ) {
      return Response.json(
        {
          error:
            "Provide whole-number INR min and max values where max is at least min (up to ₹50,00,000).",
        },
        { status: 400 },
      );
    }
    safeMin = minOverride;
    safeMax = maxOverride;
    if (
      typeof multiplier === "number" &&
      Number.isFinite(multiplier) &&
      multiplier >= 0.5 &&
      multiplier <= 2
    ) {
      safeMultiplier = multiplier;
    }
  } else {
    if (
      typeof multiplier !== "number" ||
      !Number.isFinite(multiplier) ||
      multiplier < 0.5 ||
      multiplier > 2
    ) {
      return Response.json(
        {
          error:
            "Choose a hospital, treatment, and multiplier from 0.5 to 2 (or explicit min/max INR values).",
        },
        { status: 400 },
      );
    }
    safeMultiplier = multiplier;
  }

  const db = getDatabase();
  const hospitalExists = db
    .prepare("SELECT 1 AS found FROM hospitals WHERE id = ?")
    .get(hospitalId);
  const treatmentExists = db
    .prepare("SELECT 1 AS found FROM treatments WHERE id = ?")
    .get(treatmentId);
  if (!hospitalExists || !treatmentExists) {
    return Response.json(
      { error: "Hospital or treatment was not found." },
      { status: 404 },
    );
  }
  const entry = getPricingMultiplier(hospitalId, treatmentId);
  const updated = setPricingOverride(hospitalId, treatmentId, {
    multiplier: safeMultiplier,
    minOverride: safeMin,
    maxOverride: safeMax,
  });
  return Response.json({ entry: { ...updated, created: !entry } });
}

export async function DELETE(request: Request) {
  const unauthorized = requireAdminKey(request);
  if (unauthorized) return unauthorized;

  const { searchParams } = new URL(request.url);
  let hospitalId = searchParams.get("hospitalId");
  let treatmentId = searchParams.get("treatmentId");

  if (!hospitalId || !treatmentId) {
    try {
      const body = (await request.json()) as Record<string, unknown>;
      if (typeof body.hospitalId === "string") hospitalId = body.hospitalId;
      if (typeof body.treatmentId === "string") treatmentId = body.treatmentId;
    } catch {
      // Ignore empty body when query params are absent.
    }
  }

  if (!hospitalId || !treatmentId) {
    return Response.json(
      { error: "Provide hospitalId and treatmentId to reset pricing." },
      { status: 400 },
    );
  }

  const deleted = deletePricingOverride(hospitalId, treatmentId);
  return Response.json({ reset: deleted, hospitalId, treatmentId });
}
