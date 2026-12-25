import { randomUUID } from "node:crypto";
import { getDatabase } from "@/lib/database";
import { requireAdminKey } from "@/lib/admin-auth";
import { listDoctors } from "@/lib/healthcare";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const unauthorized = requireAdminKey(request);
  if (unauthorized) return unauthorized;
  const hospitalId = new URL(request.url).searchParams.get("hospitalId") || undefined;
  return Response.json({ doctors: listDoctors({ hospitalId }) });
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

  const { name, specialty, hospitalId, experience, consultationFee } = body;
  const cleanName = typeof name === "string" ? name.trim().slice(0, 120) : "";
  const cleanSpecialty =
    typeof specialty === "string" ? specialty.trim().slice(0, 80) : "";
  const expNum = Number(experience);
  const feeNum = Number(consultationFee);

  if (
    !cleanName ||
    !cleanSpecialty ||
    typeof hospitalId !== "string" ||
    !Number.isSafeInteger(expNum) ||
    expNum < 0 ||
    expNum > 70 ||
    !Number.isSafeInteger(feeNum) ||
    feeNum < 0 ||
    feeNum > 50_000
  ) {
    return Response.json(
      {
        error:
          "Provide doctor name, specialty, facility, experience (0–70 yrs), and consultation fee (INR).",
      },
      { status: 400 },
    );
  }

  const db = getDatabase();
  const hospital = db
    .prepare("SELECT id, name, city, category FROM hospitals WHERE id = ?")
    .get(hospitalId) as
    | { id: string; name: string; city: string; category: string }
    | undefined;
  if (!hospital) {
    return Response.json({ error: "Facility was not found." }, { status: 404 });
  }

  const id = `d-${randomUUID().slice(0, 8)}`;
  db.prepare(
    `INSERT INTO doctors (id, name, specialty, hospital_id, experience, consultation_fee)
     VALUES (?, ?, ?, ?, ?, ?)`,
  ).run(id, cleanName, cleanSpecialty, hospital.id, expNum, feeNum);

  return Response.json(
    {
      doctor: {
        id,
        name: cleanName,
        specialty: cleanSpecialty,
        hospitalId: hospital.id,
        hospitalName: hospital.name,
        city: hospital.city,
        category: hospital.category,
        experience: expNum,
        consultationFee: feeNum,
      },
    },
    { status: 201 },
  );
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
    return Response.json({ error: "Provide doctor id to remove." }, { status: 400 });
  }

  const result = getDatabase()
    .prepare("DELETE FROM doctors WHERE id = ?")
    .run(id);
  if (result.changes === 0) {
    return Response.json({ error: "Doctor was not found." }, { status: 404 });
  }
  return Response.json({ deleted: true, id });
}
