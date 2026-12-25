import { getDatabase } from "@/lib/database";
import { requireAdminKey } from "@/lib/admin-auth";

export const runtime = "nodejs";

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

  const partnerStats = db
    .prepare(
      `SELECT
         SUM(CASE WHEN is_active = 1 THEN 1 ELSE 0 END) AS activePartners,
         SUM(CASE WHEN is_active = 1 AND is_verified = 1 THEN 1 ELSE 0 END) AS verifiedPartners
       FROM partners`,
    )
    .get() as unknown as {
    activePartners: number | null;
    verifiedPartners: number | null;
  };

  return Response.json({
    totals: {
      totalEnquiries,
      newEnquiries,
      totalEvents: views + compares + estimates,
      views,
      compares,
      estimates,
      activePartners: partnerStats?.activePartners ?? 0,
      verifiedPartners: partnerStats?.verifiedPartners ?? 0,
    },
    enquiriesByStatus,
    enquiriesByHospital,
    eventsByType,
    eventsByHospital,
  });
}
