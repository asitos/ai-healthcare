import { getDatabase } from "@/lib/database";
import { requireAdminKey } from "@/lib/admin-auth";
import {
  createPartner,
  getCities,
  listPartners,
} from "@/lib/healthcare";
import type { PartnerType } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const validTypes: PartnerType[] = ["lab", "pharmacy", "service"];
const validPriceTiers = ["Budget", "Standard", "Mid-range", "Premium"];

export async function GET(request: Request) {
  const unauthorized = requireAdminKey(request);
  if (unauthorized) return unauthorized;

  const { searchParams } = new URL(request.url);
  const city = searchParams.get("city")?.trim() || undefined;
  const typeParam = searchParams.get("type")?.trim() || "";
  const verifiedOnly = searchParams.get("verifiedOnly") === "true";
  const q = searchParams.get("q") || undefined;

  if (typeParam && !validTypes.includes(typeParam as PartnerType)) {
    return Response.json({ error: "Invalid partner type filter." }, { status: 400 });
  }

  const partners = listPartners({
    city,
    type: typeParam ? (typeParam as PartnerType) : undefined,
    verifiedOnly,
    activeOnly: false,
    q,
  });
  return Response.json({ partners });
}

export async function POST(request: Request) {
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

  const {
    name,
    type,
    city,
    address,
    phone,
    services,
    priceTier,
    notes,
    isVerified,
    isActive,
  } = body;
  const cleanName = typeof name === "string" ? name.trim().slice(0, 140) : "";
  const cleanAddress =
    typeof address === "string" ? address.trim().slice(0, 240) : "";
  const cleanPhone = typeof phone === "string" ? phone.trim().slice(0, 30) : "";
  const cleanNotes = typeof notes === "string" ? notes.trim().slice(0, 500) : "";
  const cleanServices = Array.isArray(services)
    ? services
        .filter((s): s is string => typeof s === "string")
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, 12)
    : [];
  const safePriceTier =
    typeof priceTier === "string" && validPriceTiers.includes(priceTier)
      ? priceTier
      : "Standard";

  if (
    !cleanName ||
    typeof type !== "string" ||
    !validTypes.includes(type as PartnerType) ||
    typeof city !== "string" ||
    !getCities().some((c) => c.name === city) ||
    !cleanAddress
  ) {
    return Response.json(
      { error: "Provide partner name, type, valid city, and address." },
      { status: 400 },
    );
  }

  const partner = createPartner({
    name: cleanName,
    type: type as PartnerType,
    city,
    address: cleanAddress,
    phone: cleanPhone,
    services: cleanServices,
    priceTier: safePriceTier,
    notes: cleanNotes,
    isVerified: Boolean(isVerified),
    isActive: isActive === undefined ? true : Boolean(isActive),
  });

  return Response.json({ partner }, { status: 201 });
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

  const {
    id,
    name,
    type,
    city,
    address,
    phone,
    services,
    priceTier,
    notes,
    isVerified,
    isActive,
  } = body;

  if (typeof id !== "string" || !id.trim()) {
    return Response.json({ error: "Provide a partner id." }, { status: 400 });
  }

  const current = listPartners({}).find((p) => p.id === id);
  if (!current) {
    return Response.json({ error: "Partner was not found." }, { status: 404 });
  }

  const nextName =
    typeof name === "string" && name.trim() ? name.trim().slice(0, 140) : current.name;
  const nextType =
    typeof type === "string" && validTypes.includes(type as PartnerType)
      ? (type as PartnerType)
      : current.type;
  const nextCity =
    typeof city === "string" && getCities().some((c) => c.name === city)
      ? city
      : current.city;
  const nextAddress =
    typeof address === "string" && address.trim()
      ? address.trim().slice(0, 240)
      : current.address;
  const nextPhone =
    typeof phone === "string" ? phone.trim().slice(0, 30) : current.phone;
  const nextServices = Array.isArray(services)
    ? services
        .filter((s): s is string => typeof s === "string")
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, 12)
    : current.services;
  const nextPriceTier =
    typeof priceTier === "string" && validPriceTiers.includes(priceTier)
      ? priceTier
      : current.priceTier;
  const nextNotes =
    typeof notes === "string" ? notes.trim().slice(0, 500) : current.notes;
  const nextVerified =
    typeof isVerified === "boolean" ? isVerified : current.isVerified;
  const nextActive = typeof isActive === "boolean" ? isActive : current.isActive;

  getDatabase()
    .prepare(
      `UPDATE partners
       SET name = ?, type = ?, city = ?, address = ?, phone = ?,
           specialties_or_services = ?, price_tier = ?, is_verified = ?, is_active = ?, notes = ?
       WHERE id = ?`,
    )
    .run(
      nextName,
      nextType,
      nextCity,
      nextAddress,
      nextPhone,
      JSON.stringify(nextServices),
      nextPriceTier,
      nextVerified ? 1 : 0,
      nextActive ? 1 : 0,
      nextNotes,
      id,
    );

  const updated = listPartners({}).find((p) => p.id === id);
  return Response.json({ partner: updated });
}

export async function DELETE(request: Request) {
  const unauthorized = requireAdminKey(request);
  if (unauthorized) return unauthorized;

  const { searchParams } = new URL(request.url);
  let id = searchParams.get("id");
  if (!id) {
    try {
      const body = (await request.json()) as Record<string, unknown>;
      if (typeof body.id === "string") id = body.id;
    } catch {
      // Ignore empty body when query param is provided.
    }
  }
  if (!id) {
    return Response.json({ error: "Provide partner id to delete." }, { status: 400 });
  }

  const result = getDatabase()
    .prepare("DELETE FROM partners WHERE id = ?")
    .run(id);
  if (result.changes === 0) {
    return Response.json({ error: "Partner was not found." }, { status: 404 });
  }
  return Response.json({ deleted: true, id });
}
