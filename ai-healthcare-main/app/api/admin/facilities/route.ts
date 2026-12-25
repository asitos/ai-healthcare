import { getDatabase } from "@/lib/database";
import { requireAdminKey } from "@/lib/admin-auth";
import { getCategoryOptions, getCities } from "@/lib/healthcare";
import { safeJsonParse } from "@/lib/json";
import type { HospitalCategory, RoomType } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const serviceOptions = [
  "Emergency",
  "Diagnostics",
  "ICU",
  "Surgery",
  "Ayushman Bharat",
];

const roomOptions: RoomType[] = ["General", "Semi-private", "Private"];

function parseStringList(raw: string): string[] {
  const parsed = safeJsonParse(raw);
  return Array.isArray(parsed)
    ? parsed.filter((item): item is string => typeof item === "string")
    : [];
}

function toSlug(name: string, city: string): string {
  const base = `${name}-${city}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 48);
  return base || "facility";
}

export async function GET(request: Request) {
  const unauthorized = requireAdminKey(request);
  if (unauthorized) return unauthorized;
  const rows = getDatabase()
    .prepare(
      `SELECT id, name, city, category, address, phone, email, room_types AS roomTypes,
              specialties, services, rating, availability, is_verified AS isVerified,
              latitude, longitude
       FROM hospitals
       ORDER BY name`,
    )
    .all() as unknown as Array<{
    id: string;
    name: string;
    city: string;
    category: HospitalCategory;
    address: string;
    phone: string;
    email: string;
    roomTypes: string;
    specialties: string;
    services: string;
    rating: number;
    availability: "Available" | "Limited";
    isVerified: number;
    latitude: number;
    longitude: number;
  }>;

  return Response.json({
    facilities: rows.map((row) => {
      const rooms = parseStringList(row.roomTypes).filter((r): r is RoomType =>
        roomOptions.includes(r as RoomType),
      );
      return {
        ...row,
        isVerified: Boolean(row.isVerified),
        specialties: parseStringList(row.specialties),
        services: parseStringList(row.services),
        roomTypes: rooms.length > 0 ? rooms : roomOptions,
      };
    }),
    serviceOptions,
    roomOptions,
    categoryOptions: getCategoryOptions(),
  });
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
    city,
    category,
    address,
    phone,
    email,
    specialties,
    services,
    roomTypes,
    availability,
    latitude,
    longitude,
  } = body;

  const cities = getCities();
  const cityMatch = cities.find((c) => c.name === city);
  const categories = getCategoryOptions();
  const cleanName = typeof name === "string" ? name.trim() : "";
  const cleanAddress = typeof address === "string" ? address.trim() : "";
  const cleanPhone = typeof phone === "string" ? phone.trim().slice(0, 30) : "";
  const cleanEmail = typeof email === "string" ? email.trim().slice(0, 120) : "";
  const safeAvailability =
    availability === "Limited" ? "Limited" : "Available";

  if (
    !cleanName ||
    cleanName.length > 140 ||
    !cityMatch ||
    typeof category !== "string" ||
    !categories.includes(category as HospitalCategory) ||
    !cleanAddress ||
    cleanAddress.length > 240
  ) {
    return Response.json(
      { error: "Provide facility name, valid city, category, and address." },
      { status: 400 },
    );
  }

  const cleanSpecialties = Array.isArray(specialties)
    ? [
        ...new Set(
          specialties
            .filter((s): s is string => typeof s === "string")
            .map((s) => s.trim())
            .filter(Boolean),
        ),
      ]
    : ["General Surgery"];
  const cleanServices = Array.isArray(services)
    ? [
        ...new Set(
          services.filter(
            (s): s is string =>
              typeof s === "string" && serviceOptions.includes(s),
          ),
        ),
      ]
    : ["Emergency", "Diagnostics"];
  const cleanRooms = Array.isArray(roomTypes)
    ? [
        ...new Set(
          roomTypes.filter(
            (r): r is RoomType =>
              typeof r === "string" && roomOptions.includes(r as RoomType),
          ),
        ),
      ]
    : roomOptions;
  if (cleanRooms.length === 0) {
    return Response.json(
      { error: "Select at least one room category." },
      { status: 400 },
    );
  }

  const lat =
    typeof latitude === "number" &&
    Number.isFinite(latitude) &&
    latitude >= -90 &&
    latitude <= 90
      ? latitude
      : cityMatch.latitude;
  const lon =
    typeof longitude === "number" &&
    Number.isFinite(longitude) &&
    longitude >= -180 &&
    longitude <= 180
      ? longitude
      : cityMatch.longitude;

  const db = getDatabase();
  const baseSlug = toSlug(cleanName, cityMatch.name);
  let id = baseSlug;
  let suffix = 2;
  while (db.prepare("SELECT 1 FROM hospitals WHERE id = ?").get(id)) {
    id = `${baseSlug}-${suffix++}`;
  }

  db.prepare(
    `INSERT INTO hospitals
      (id, name, city, category, address, phone, email, room_types, specialties, services, rating, availability, latitude, longitude)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    id,
    cleanName,
    cityMatch.name,
    category,
    cleanAddress,
    cleanPhone,
    cleanEmail,
    JSON.stringify(cleanRooms),
    JSON.stringify(
      cleanSpecialties.length > 0 ? cleanSpecialties : ["General Surgery"],
    ),
    JSON.stringify(cleanServices),
    4.2,
    safeAvailability,
    lat,
    lon,
  );

  return Response.json(
    {
      facility: {
        id,
        name: cleanName,
        city: cityMatch.name,
        cityTier: cityMatch.tier,
        category,
        address: cleanAddress,
        phone: cleanPhone,
        email: cleanEmail,
        roomTypes: cleanRooms,
        specialties:
          cleanSpecialties.length > 0 ? cleanSpecialties : ["General Surgery"],
        services: cleanServices,
        rating: 4.2,
        availability: safeAvailability,
        latitude: lat,
        longitude: lon,
        doctors: [],
      },
    },
    { status: 201 },
  );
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
    hospitalId,
    availability,
    services,
    name,
    city,
    category,
    address,
    phone,
    email,
    specialties,
    roomTypes,
    isVerified,
    latitude,
    longitude,
  } = body;

  const targetId =
    typeof hospitalId === "string" && hospitalId.trim()
      ? hospitalId.trim()
      : typeof body.id === "string" && body.id.trim()
        ? body.id.trim()
        : "";

  const hasValidAvailability =
    availability === undefined ||
    availability === "Available" ||
    availability === "Limited";
  const hasValidServices =
    services === undefined ||
    (Array.isArray(services) &&
      services.every(
        (service) =>
          typeof service === "string" && serviceOptions.includes(service),
      ));

  if (!targetId || !hasValidAvailability || !hasValidServices) {
    return Response.json(
      { error: "Choose a facility, valid availability, and supported services." },
      { status: 400 },
    );
  }

  const db = getDatabase();
  const current = db
    .prepare(
      `SELECT id, name, city, category, address, phone, email, room_types AS roomTypes,
              specialties, availability, services, is_verified AS isVerified, latitude, longitude
       FROM hospitals WHERE id = ?`,
    )
    .get(targetId) as
    | {
        id: string;
        name: string;
        city: string;
        category: HospitalCategory;
        address: string;
        phone: string;
        email: string;
        roomTypes: string;
        specialties: string;
        availability: "Available" | "Limited";
        services: string;
        isVerified: number;
        latitude: number;
        longitude: number;
      }
    | undefined;
  if (!current) {
    return Response.json({ error: "Facility was not found." }, { status: 404 });
  }

  const nextName =
    typeof name === "string" && name.trim() ? name.trim().slice(0, 140) : current.name;
  const nextAddress =
    typeof address === "string" && address.trim()
      ? address.trim().slice(0, 240)
      : current.address;
  const nextCity =
    typeof city === "string" && getCities().some((c) => c.name === city)
      ? city
      : current.city;
  const nextCategory =
    typeof category === "string" &&
    getCategoryOptions().includes(category as HospitalCategory)
      ? (category as HospitalCategory)
      : current.category;
  const nextPhone =
    typeof phone === "string" ? phone.trim().slice(0, 30) : current.phone;
  const nextEmail =
    typeof email === "string" ? email.trim().slice(0, 120) : current.email;

  const nextSpecialties = Array.isArray(specialties)
    ? [
        ...new Set(
          specialties
            .filter((s): s is string => typeof s === "string")
            .map((s) => s.trim())
            .filter(Boolean),
        ),
      ]
    : parseStringList(current.specialties);
  const nextRooms = Array.isArray(roomTypes)
    ? [
        ...new Set(
          roomTypes.filter(
            (r): r is RoomType =>
              typeof r === "string" && roomOptions.includes(r as RoomType),
          ),
        ),
      ]
    : parseStringList(current.roomTypes);

  if (nextRooms.length === 0) {
    return Response.json(
      { error: "Select at least one supported room category." },
      { status: 400 },
    );
  }

  const nextLat =
    typeof latitude === "number" &&
    Number.isFinite(latitude) &&
    latitude >= -90 &&
    latitude <= 90
      ? latitude
      : current.latitude;
  const nextLon =
    typeof longitude === "number" &&
    Number.isFinite(longitude) &&
    longitude >= -180 &&
    longitude <= 180
      ? longitude
      : current.longitude;

  const nextAvailability =
    availability === "Available" || availability === "Limited"
      ? availability
      : current.availability;
  const nextVerified =
    typeof isVerified === "boolean" ? isVerified : Boolean(current.isVerified);
  const uniqueServices = Array.isArray(services)
    ? [...new Set(services as string[])]
    : parseStringList(current.services);
  db.prepare(
    `UPDATE hospitals
     SET name = ?, city = ?, category = ?, address = ?, phone = ?, email = ?,
         room_types = ?, specialties = ?, availability = ?, services = ?,
         is_verified = ?, latitude = ?, longitude = ?
     WHERE id = ?`,
  ).run(
    nextName,
    nextCity,
    nextCategory,
    nextAddress,
    nextPhone,
    nextEmail,
    JSON.stringify(nextRooms),
    JSON.stringify(
      nextSpecialties.length > 0 ? nextSpecialties : ["General Surgery"],
    ),
    nextAvailability,
    JSON.stringify(uniqueServices),
    nextVerified ? 1 : 0,
    nextLat,
    nextLon,
    targetId,
  );

  return Response.json({
    saved: true,
    hospitalId: targetId,
    name: nextName,
    city: nextCity,
    category: nextCategory,
    address: nextAddress,
    phone: nextPhone,
    email: nextEmail,
    roomTypes: nextRooms,
    specialties: nextSpecialties,
    availability: nextAvailability,
    services: uniqueServices,
    isVerified: nextVerified,
    latitude: nextLat,
    longitude: nextLon,
  });
}
