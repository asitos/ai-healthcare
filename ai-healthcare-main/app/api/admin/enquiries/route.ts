import { getDatabase } from "@/lib/database";
import { requireAdminKey } from "@/lib/admin-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const enquiryStatuses = ["New", "Contacted", "Scheduled", "Closed"] as const;
type EnquiryStatus = (typeof enquiryStatuses)[number];

function isEnquiryStatus(value: unknown): value is EnquiryStatus {
  return (
    typeof value === "string" &&
    enquiryStatuses.includes(value as EnquiryStatus)
  );
}

type EnquiryRow = {
  id: string;
  hospitalId: string;
  hospitalName: string;
  hospitalCity: string;
  treatmentId: string | null;
  treatmentName: string | null;
  patientName: string;
  patientPhone: string;
  message: string;
  status: EnquiryStatus;
  adminNote: string;
  createdAt: string;
};

export async function GET(request: Request) {
  const unauthorized = requireAdminKey(request);
  if (unauthorized) return unauthorized;

  const { searchParams } = new URL(request.url);
  const hospitalId = searchParams.get("hospitalId")?.trim() || "";
  const status = searchParams.get("status")?.trim() || "";

  if (status && !isEnquiryStatus(status)) {
    return Response.json(
      { error: "Invalid enquiry status filter." },
      { status: 400 },
    );
  }

  const conditions: string[] = [];
  const params: string[] = [];
  if (hospitalId) {
    conditions.push("e.hospital_id = ?");
    params.push(hospitalId);
  }
  if (status) {
    conditions.push("e.status = ?");
    params.push(status);
  }
  const whereClause =
    conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

  const enquiries = getDatabase()
    .prepare(
      `SELECT e.id, e.hospital_id AS hospitalId, h.name AS hospitalName, h.city AS hospitalCity,
              e.treatment_id AS treatmentId, t.name AS treatmentName,
              e.patient_name AS patientName, e.patient_phone AS patientPhone,
              e.message, e.status, e.admin_note AS adminNote, e.created_at AS createdAt
       FROM enquiries e
       JOIN hospitals h ON h.id = e.hospital_id
       LEFT JOIN treatments t ON t.id = e.treatment_id
       ${whereClause}
       ORDER BY e.created_at DESC`,
    )
    .all(...params) as unknown as EnquiryRow[];

  return Response.json({ enquiries, statuses: enquiryStatuses });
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

  const { id, status, adminNote } = body;
  if (
    typeof id !== "string" ||
    !id.trim() ||
    (status !== undefined && !isEnquiryStatus(status)) ||
    (adminNote !== undefined &&
      (typeof adminNote !== "string" || adminNote.length > 1000)) ||
    (status === undefined && adminNote === undefined)
  ) {
    return Response.json(
      { error: "Provide an enquiry id and a valid status or note." },
      { status: 400 },
    );
  }

  const db = getDatabase();
  const current = db
    .prepare("SELECT status, admin_note AS adminNote FROM enquiries WHERE id = ?")
    .get(id) as { status: EnquiryStatus; adminNote: string } | undefined;
  if (!current) {
    return Response.json({ error: "Enquiry was not found." }, { status: 404 });
  }

  const nextStatus = status ?? current.status;
  const nextNote = typeof adminNote === "string" ? adminNote.trim() : current.adminNote;

  db.prepare("UPDATE enquiries SET status = ?, admin_note = ? WHERE id = ?").run(
    nextStatus,
    nextNote,
    id,
  );

  return Response.json({
    enquiry: {
      id,
      status: nextStatus,
      adminNote: nextNote,
    },
  });
}
