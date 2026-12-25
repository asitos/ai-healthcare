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
    activeOnly: true,
    q,
  });
  return Response.json({ partners });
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

  const { name, type, city, address, phone, services, priceTier, notes } = body;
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
    !cleanAddress ||
    !/^[+\d][\d\s()-]{6,19}$/.test(cleanPhone)
  ) {
    return Response.json(
      {
        error:
          "Provide partner name, category (lab/pharmacy/service), city, address, and valid phone number.",
      },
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
    isVerified: false,
    isActive: true,
  });

  return Response.json({ partner }, { status: 201 });
}
