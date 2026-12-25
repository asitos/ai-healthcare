import { getDatabase } from "@/lib/database";
import {
  recordFacilityEvents,
  type FacilityEventType,
} from "@/lib/healthcare";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const validEventTypes: FacilityEventType[] = ["view", "compare", "estimate"];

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

  const { hospitalId, eventType } = body;
  if (
    typeof hospitalId !== "string" ||
    !hospitalId.trim() ||
    typeof eventType !== "string" ||
    !validEventTypes.includes(eventType as FacilityEventType)
  ) {
    return Response.json(
      { error: "Provide a valid hospitalId and eventType." },
      { status: 400 },
    );
  }

  const exists = getDatabase()
    .prepare("SELECT id FROM hospitals WHERE id = ?")
    .get(hospitalId) as { id: string } | undefined;
  if (!exists) {
    return Response.json({ error: "Facility was not found." }, { status: 404 });
  }

  recordFacilityEvents([exists.id], eventType as FacilityEventType);
  return Response.json({ recorded: true }, { status: 201 });
}
