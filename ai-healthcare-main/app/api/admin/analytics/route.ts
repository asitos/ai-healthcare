import { getDatabase } from "@/lib/database";
import { requireAdminKey } from "@/lib/admin-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const unauthorized = requireAdminKey(request);
  if (unauthorized) return unauthorized;

  const db = getDatabase();

  const enquiriesByStatus = db
    .prepare(
      `SELECT status, COUNT(*) AS count
       FROM enquiries
       GROUP BY status
       ORDER BY count DESC`,
    )
    .all() as unknown as Array<{ status: string; count: number }>;

  const enquiriesByHospital = db
    .prepare(
      `SELECT h.id AS hospitalId, h.name AS hospitalName, h.city, COUNT(e.id) AS count
       FROM enquiries e
       JOIN hospitals h ON h.id = e.hospital_id
       GROUP BY h.id
       ORDER BY count DESC
       LIMIT 10`,
    )
    .all() as unknown as Array<{
    hospitalId: string;
    hospitalName: string;
    city: string;
    count: number;
  }>;

  const eventsByType = db
    .prepare(
      `SELECT event_type AS eventType, COUNT(*) AS count
       FROM facility_events
       GROUP BY event_type`,
    )
    .all() as unknown as Array<{ eventType: string; count: number }>;

  const eventsByHospital = db
    .prepare(
      `SELECT h.id AS hospitalId, h.name AS hospitalName, h.city,
              SUM(CASE WHEN f.event_type = 'view' THEN 1 ELSE 0 END) AS views,
              SUM(CASE WHEN f.event_type = 'compare' THEN 1 ELSE 0 END) AS compares,
              SUM(CASE WHEN f.event_type = 'estimate' THEN 1 ELSE 0 END) AS estimates,
              COUNT(f.id) AS totalEvents,
              (SELECT COUNT(*) FROM enquiries e WHERE e.hospital_id = h.id) AS enquiries
       FROM facility_events f
       JOIN hospitals h ON h.id = f.hospital_id
       GROUP BY h.id
       ORDER BY totalEvents DESC, enquiries DESC
       LIMIT 10`,
    )
    .all() as unknown as Array<{
    hospitalId: string;
    hospitalName: string;
    city: string;
    views: number;
    compares: number;
    estimates: number;
    totalEvents: number;
    enquiries: number;
  }>;

  const countFor = (
    rows: Array<{ count: number }>,
    match: (row: never) => boolean,
  ) => rows.find(match as (row: { count: number }) => boolean)?.count ?? 0;

  const totalEnquiries = enquiriesByStatus.reduce((sum, r) => sum + r.count, 0);
  const newEnquiries = countFor(
    enquiriesByStatus,
    (r: { status: string }) => r.status === "New",
  );
  const views = countFor(
    eventsByType,
    (r: { eventType: string }) => r.eventType === "view",
  );
  const compares = countFor(
    eventsByType,
    (r: { eventType: string }) => r.eventType === "compare",
  );
  const estimates = countFor(
    eventsByType,
    (r: { eventType: string }) => r.eventType === "estimate",
  );

  const pricingStats = db
    .prepare(
      `SELECT COUNT(*) AS activePriceOverrides,
              COUNT(DISTINCT hospital_id) AS facilitiesWithPricing
       FROM pricing_overrides`,
    )
    .get() as unknown as {
    activePriceOverrides: number;
    facilitiesWithPricing: number;
  };

  const partnerStats = db
    .prepare(
      `SELECT
         SUM(CASE WHEN is_active = 1 THEN 1 ELSE 0 END) AS activePartners,
         SUM(CASE WHEN is_verified = 1 THEN 1 ELSE 0 END) AS verifiedPartners
       FROM partners`,
    )
    .get() as unknown as {
    activePartners: number | null;
    verifiedPartners: number | null;
  };

  const dailyEventRows = db
    .prepare(
      `SELECT substr(created_at, 1, 10) AS day, COUNT(*) AS count
       FROM facility_events
       WHERE created_at >= datetime('now', '-29 days')
       GROUP BY day`,
    )
    .all() as unknown as Array<{ day: string; count: number }>;

  const dailyEnquiryRows = db
    .prepare(
      `SELECT substr(created_at, 1, 10) AS day, COUNT(*) AS count
       FROM enquiries
       WHERE created_at >= datetime('now', '-29 days')
       GROUP BY day`,
    )
    .all() as unknown as Array<{ day: string; count: number }>;

  const eventMap = new Map(dailyEventRows.map((r) => [r.day, r.count]));
  const enquiryMap = new Map(dailyEnquiryRows.map((r) => [r.day, r.count]));

  const buildSeries = (days: number) => {
    const formatter = new Intl.DateTimeFormat("en-IN", {
      month: "short",
      day: "numeric",
      timeZone: "UTC",
    });
    const now = Date.now();
    return Array.from({ length: days }, (_, index) => {
      const d = new Date(now - (days - 1 - index) * 86_400_000);
      const isoDay = d.toISOString().slice(0, 10);
      return {
        date: isoDay,
        label: formatter.format(d),
        engagement: eventMap.get(isoDay) ?? 0,
        enquiries: enquiryMap.get(isoDay) ?? 0,
      };
    });
  };

  const staleCountRow = db
    .prepare(
      `SELECT COUNT(*) AS count
       FROM enquiries
       WHERE status = 'New'
         AND created_at < datetime('now', '-24 hours')`,
    )
    .get() as unknown as { count: number };

  const staleNewEnquiries = db
    .prepare(
      `SELECT e.id, e.hospital_id AS hospitalId, h.name AS hospitalName, h.city,
              e.patient_name AS patientName, e.created_at AS createdAt
       FROM enquiries e
       JOIN hospitals h ON h.id = e.hospital_id
       WHERE e.status = 'New'
         AND e.created_at < datetime('now', '-24 hours')
       ORDER BY e.created_at ASC
       LIMIT 6`,
    )
    .all() as unknown as Array<{
    id: string;
    hospitalId: string;
    hospitalName: string;
    city: string;
    patientName: string;
    createdAt: string;
  }>;

  const missingPricingCountRow = db
    .prepare(
      `SELECT COUNT(*) AS count
       FROM hospitals h
       WHERE NOT EXISTS (
         SELECT 1 FROM pricing_overrides p WHERE p.hospital_id = h.id
       )`,
    )
    .get() as unknown as { count: number };

  const hospitalsMissingPricing = db
    .prepare(
      `SELECT h.id AS hospitalId, h.name AS hospitalName, h.city,
              h.is_verified AS isVerified
       FROM hospitals h
       WHERE NOT EXISTS (
         SELECT 1 FROM pricing_overrides p WHERE p.hospital_id = h.id
       )
       ORDER BY h.is_verified DESC, h.rating DESC, h.name ASC
       LIMIT 5`,
    )
    .all() as unknown as Array<{
    hospitalId: string;
    hospitalName: string;
    city: string;
    isVerified: number;
  }>;

  return Response.json({
    totals: {
      totalEnquiries,
      newEnquiries,
      totalEvents: views + compares + estimates,
      views,
      compares,
      estimates,
      activePriceOverrides: pricingStats?.activePriceOverrides ?? 0,
      facilitiesWithPricing: pricingStats?.facilitiesWithPricing ?? 0,
      activePartners: partnerStats?.activePartners ?? 0,
      verifiedPartners: partnerStats?.verifiedPartners ?? 0,
    },
    enquiriesByStatus,
    enquiriesByHospital,
    eventsByType,
    eventsByHospital,
    trend: {
      week: buildSeries(7),
      month: buildSeries(30),
    },
    alerts: {
      staleNewEnquiriesCount: staleCountRow?.count ?? 0,
      staleNewEnquiries,
      hospitalsMissingPricingCount: missingPricingCountRow?.count ?? 0,
      hospitalsMissingPricing: hospitalsMissingPricing.map((row) => ({
        hospitalId: row.hospitalId,
        hospitalName: row.hospitalName,
        city: row.city,
        isVerified: Boolean(row.isVerified),
      })),
    },
  });
}
