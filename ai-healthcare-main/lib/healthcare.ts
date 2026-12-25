import { randomUUID } from "node:crypto";
import { getDatabase } from "@/lib/database";
import type {
  City,
  Hospital,
  HospitalCategory,
  RoomType,
  Treatment,
} from "@/lib/types";
import dataset from "@/data/healthcare.json";

export interface EstimateLine {
  key: string;
  label: string;
  min: number;
  max: number;
}

export interface CostEstimate {
  treatment: string;
  city: string;
  tier: City["tier"];
  category: HospitalCategory;
  roomType: RoomType;
  min: number;
  max: number;
  confidence: number;
  lines: EstimateLine[];
  source: string;
}

function parseStringArray(raw: string): string[] {
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((item): item is string => typeof item === "string")
      : [];
  } catch {
    return [];
  }
}

export function listFacilities(filters: {
  city?: string;
  specialty?: string;
  category?: string;
} = {}): Array<Hospital & { cityTier: City["tier"] }> {
  const db = getDatabase();
  const conditions: string[] = [];
  const params: string[] = [];
  if (filters.city) {
    conditions.push("h.city = ?");
    params.push(filters.city);
  }
  if (filters.category) {
    conditions.push("h.category = ?");
    params.push(filters.category);
  }
  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

  const rows = db
    .prepare(
      `SELECT h.id, h.name, h.city, h.category, h.address, h.phone, h.email, h.room_types AS roomTypes,
              h.specialties, h.services, h.rating, h.availability, h.latitude, h.longitude, c.tier AS cityTier
       FROM hospitals h
       JOIN cities c ON c.name = h.city
       ${whereClause}
       ORDER BY h.rating DESC`,
    )
    .all(...params) as unknown as Array<{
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
    availability: Hospital["availability"];
    latitude: number;
    longitude: number;
    cityTier: City["tier"];
  }>;

  const doctorRows = db
    .prepare("SELECT id, hospital_id FROM doctors")
    .all() as unknown as Array<{ id: string; hospital_id: string }>;
  const doctorsByHospital = new Map<string, string[]>();
  for (const doc of doctorRows) {
    const list = doctorsByHospital.get(doc.hospital_id) ?? [];
    list.push(doc.id);
    doctorsByHospital.set(doc.hospital_id, list);
  }

  return rows
    .map((row) => {
      const parsedRooms = parseStringArray(row.roomTypes).filter(
        (room): room is RoomType =>
          room === "General" || room === "Semi-private" || room === "Private",
      );
      return {
        id: row.id,
        name: row.name,
        city: row.city,
        category: row.category,
        address: row.address,
        phone: row.phone,
        email: row.email,
        roomTypes:
          parsedRooms.length > 0
            ? parsedRooms
            : (["General", "Semi-private", "Private"] as RoomType[]),
        specialties: parseStringArray(row.specialties),
        services: parseStringArray(row.services),
        rating: row.rating,
        availability: row.availability,
        latitude: row.latitude,
        longitude: row.longitude,
        doctors: doctorsByHospital.get(row.id) ?? [],
        cityTier: row.cityTier,
      };
    })
    .filter(
      (hospital) =>
        !filters.specialty || hospital.specialties.includes(filters.specialty),
    );
}

export function listDoctors(filters: {
  city?: string;
  specialty?: string;
  category?: string;
  hospitalId?: string;
} = {}) {
  const conditions: string[] = [];
  const params: string[] = [];
  if (filters.city) {
    conditions.push("h.city = ?");
    params.push(filters.city);
  }
  if (filters.specialty) {
    conditions.push("d.specialty = ?");
    params.push(filters.specialty);
  }
  if (filters.category) {
    conditions.push("h.category = ?");
    params.push(filters.category);
  }
  if (filters.hospitalId) {
    conditions.push("d.hospital_id = ?");
    params.push(filters.hospitalId);
  }
  const whereClause =
    conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

  return getDatabase()
    .prepare(
      `SELECT d.id, d.name, d.specialty, d.hospital_id AS hospitalId,
              d.experience, d.consultation_fee AS consultationFee,
              h.name AS hospitalName, h.city, h.category
       FROM doctors d
       JOIN hospitals h ON h.id = d.hospital_id
       ${whereClause}
       ORDER BY d.experience DESC, d.name ASC`,
    )
    .all(...params) as unknown as Array<{
    id: string;
    name: string;
    specialty: string;
    hospitalId: string;
    experience: number;
    consultationFee: number;
    hospitalName: string;
    city: string;
    category: HospitalCategory;
  }>;
}

export function getTreatment(id: string): Treatment | undefined {
  return dataset.treatments.find((treatment) => treatment.id === id);
}

export function getCities(): City[] {
  return dataset.cities.map((city) => ({
    ...city,
    tier: city.tier as City["tier"],
  }));
}

export function getTreatments(): Treatment[] {
  return dataset.treatments;
}

const categoryFactor: Record<HospitalCategory, number> = {
  Government: 0.48,
  Charitable: 0.72,
  "Mid-tier Private": 1,
  Corporate: 1.55,
};
const tierFactor: Record<City["tier"], number> = {
  "Tier 1": 1.35,
  "Tier 2": 1,
  "Tier 3": 0.82,
};
const roomFactor: Record<RoomType, number> = {
  General: 0.9,
  "Semi-private": 1,
  Private: 1.25,
};
const componentLabels = [
  ["consultation", "Consultation"],
  ["diagnostics", "Diagnostics"],
  ["procedure", "Procedure / treatment"],
  ["medicines", "Medicines"],
  ["followUp", "Follow-up"],
] as const;

export function estimateCost(input: {
  treatmentId: string;
  cityName: string;
  category: HospitalCategory;
  roomType: RoomType;
  hospitalId?: string;
}): CostEstimate | undefined {
  const treatment = getTreatment(input.treatmentId);
  const city = getCities().find((item) => item.name === input.cityName);
  if (!treatment || !city) return undefined;

  let override = 1;
  let minOverride: number | null = null;
  let maxOverride: number | null = null;
  if (input.hospitalId) {
    const row = getDatabase()
      .prepare(
        `SELECT multiplier, min_override AS minOverride, max_override AS maxOverride
         FROM pricing_overrides
         WHERE hospital_id = ? AND treatment_id = ?`,
      )
      .get(input.hospitalId, input.treatmentId) as
      | {
          multiplier: number;
          minOverride: number | null;
          maxOverride: number | null;
        }
      | undefined;
    override = row?.multiplier ?? 1;
    minOverride = row?.minOverride ?? null;
    maxOverride = row?.maxOverride ?? null;
  }

  const hasExplicitRange = minOverride !== null && maxOverride !== null;
  const factor =
    categoryFactor[input.category] *
    tierFactor[city.tier] *
    (hasExplicitRange ? 1 : override);
  const uncertainty =
    input.category === "Government" ? 0.18 : input.category === "Corporate" ? 0.28 : 0.23;
  const baseLines = componentLabels.map(([key, label]) => {
    const base = treatment.baseCosts[key];
    const room = key === "procedure" ? roomFactor[input.roomType] : 1;
    const expected = base * factor * room;
    return {
      key,
      label,
      min: Math.round((expected * (1 - uncertainty)) / 50) * 50,
      max: Math.round((expected * (1 + uncertainty)) / 50) * 50,
    };
  });

  if (hasExplicitRange && minOverride !== null && maxOverride !== null) {
    const roomScale = roomFactor[input.roomType];
    const targetMin =
      roomScale === 1 ? minOverride : Math.round(minOverride * roomScale);
    const targetMax =
      roomScale === 1 ? maxOverride : Math.round(maxOverride * roomScale);
    const baseMinTotal = baseLines.reduce((sum, l) => sum + l.min, 0) || 1;
    const baseMaxTotal = baseLines.reduce((sum, l) => sum + l.max, 0) || 1;
    const scaled = baseLines.map((line) => ({
      ...line,
      min: Math.round((line.min / baseMinTotal) * targetMin),
      max: Math.round((line.max / baseMaxTotal) * targetMax),
    }));
    const anchorIndex = scaled.findIndex((line) => line.max > 0);
    const idx = anchorIndex >= 0 ? anchorIndex : 0;
    scaled[idx].min +=
      targetMin - scaled.reduce((sum, line) => sum + line.min, 0);
    scaled[idx].max +=
      targetMax - scaled.reduce((sum, line) => sum + line.max, 0);

    return {
      treatment: treatment.name,
      city: city.name,
      tier: city.tier,
      category: input.category,
      roomType: input.roomType,
      min: targetMin,
      max: targetMax,
      confidence: 92,
      lines: scaled,
      source:
        "Facility-configured indicative range (INR); confirm final package directly with the hospital.",
    };
  }

  return {
    treatment: treatment.name,
    city: city.name,
    tier: city.tier,
    category: input.category,
    roomType: input.roomType,
    min: baseLines.reduce((sum, line) => sum + line.min, 0),
    max: baseLines.reduce((sum, line) => sum + line.max, 0),
    confidence: input.category === "Government" ? 76 : 68,
    lines: baseLines,
    source: "Synthetic indicative rates inspired by CGHS and Ayushman Bharat package structures; not official quotations.",
  };
}

export function getPricingMultiplier(hospitalId: string, treatmentId: string) {
  return getDatabase()
    .prepare(
      `SELECT multiplier, min_override AS minOverride, max_override AS maxOverride, updated_at AS updatedAt
       FROM pricing_overrides
       WHERE hospital_id = ? AND treatment_id = ?`,
    )
    .get(hospitalId, treatmentId) as
    | {
        multiplier: number;
        minOverride: number | null;
        maxOverride: number | null;
        updatedAt: string;
      }
    | undefined;
}

export function setPricingOverride(
  hospitalId: string,
  treatmentId: string,
  input: {
    multiplier: number;
    minOverride: number | null;
    maxOverride: number | null;
  },
) {
  getDatabase()
    .prepare(
      `INSERT INTO pricing_overrides (hospital_id, treatment_id, multiplier, min_override, max_override, updated_at)
       VALUES (?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
       ON CONFLICT(hospital_id, treatment_id) DO UPDATE SET
         multiplier = excluded.multiplier,
         min_override = excluded.min_override,
         max_override = excluded.max_override,
         updated_at = CURRENT_TIMESTAMP`,
    )
    .run(
      hospitalId,
      treatmentId,
      input.multiplier,
      input.minOverride,
      input.maxOverride,
    );
  return getPricingMultiplier(hospitalId, treatmentId);
}

export function deletePricingOverride(hospitalId: string, treatmentId: string) {
  const result = getDatabase()
    .prepare(
      "DELETE FROM pricing_overrides WHERE hospital_id = ? AND treatment_id = ?",
    )
    .run(hospitalId, treatmentId);
  return result.changes > 0;
}

export function getCategoryOptions(): HospitalCategory[] {
  return ["Government", "Charitable", "Mid-tier Private", "Corporate"];
}

export type FacilityEventType = "view" | "compare" | "estimate";

export function recordFacilityEvents(
  hospitalIds: string[],
  eventType: FacilityEventType,
): void {
  if (hospitalIds.length === 0) return;
  const db = getDatabase();
  const insert = db.prepare(
    "INSERT INTO facility_events (id, hospital_id, event_type) VALUES (?, ?, ?)",
  );
  db.exec("BEGIN");
  try {
    for (const hospitalId of hospitalIds) {
      insert.run(randomUUID(), hospitalId, eventType);
    }
    db.exec("COMMIT");
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}
