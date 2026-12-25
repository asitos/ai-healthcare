import { randomUUID } from "node:crypto";
import { getDatabase } from "@/lib/database";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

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

  const { hospitalId, treatmentId, patientName, patientPhone, message } = body;
  const cleanName = typeof patientName === "string" ? patientName.trim() : "";
  const cleanPhone = typeof patientPhone === "string" ? patientPhone.trim() : "";
  const cleanMessage = typeof message === "string" ? message.trim().slice(0, 1000) : "";

  if (
    typeof hospitalId !== "string" ||
    !hospitalId.trim() ||
    !cleanName ||
    cleanName.length > 120 ||
    !/^[+\d][\d\s()-]{6,19}$/.test(cleanPhone) ||
    (treatmentId !== undefined &&
      treatmentId !== null &&
      typeof treatmentId !== "string")
  ) {
    return Response.json(
      {
        error:
          "Please select a facility and enter your name and a valid phone number.",
      },
      { status: 400 },
    );
  }

  const db = getDatabase();
  const hospital = db
    .prepare("SELECT id FROM hospitals WHERE id = ?")
    .get(hospitalId) as { id: string } | undefined;
  if (!hospital) {
    return Response.json({ error: "Facility was not found." }, { status: 404 });
  }

  let safeTreatmentId: string | null = null;
  if (typeof treatmentId === "string" && treatmentId.trim()) {
    const treatment = db
      .prepare("SELECT id FROM treatments WHERE id = ?")
      .get(treatmentId) as { id: string } | undefined;
    if (!treatment) {
      return Response.json({ error: "Treatment was not found." }, { status: 404 });
    }
    safeTreatmentId = treatment.id;
  }

  const id = randomUUID();
  db.prepare(
    `INSERT INTO enquiries (id, hospital_id, treatment_id, patient_name, patient_phone, message)
     VALUES (?, ?, ?, ?, ?, ?)`,
  ).run(id, hospital.id, safeTreatmentId, cleanName, cleanPhone, cleanMessage);

  return Response.json(
    {
      id,
      status: "New",
      hospitalId: hospital.id,
      treatmentId: safeTreatmentId,
    },
    { status: 201 },
  );
}
