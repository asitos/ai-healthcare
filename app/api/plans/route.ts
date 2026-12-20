import { randomUUID } from "node:crypto";
import { getDatabase } from "@/lib/database";
import { getCities, getTreatments } from "@/lib/healthcare";

export const runtime = "nodejs";

type PlanRow = {
  id: string;
  title: string;
  treatment_id: string | null;
  city: string;
  budget: number;
  spent: number;
  due_date: string | null;
  created_at: string;
};

function plans() {
  return getDatabase()
    .prepare("SELECT * FROM plans ORDER BY created_at DESC")
    .all() as unknown as PlanRow[];
}

export async function GET() {
  return Response.json({
    plans: plans().map((plan) => ({
      id: plan.id,
      title: plan.title,
      treatmentId: plan.treatment_id,
      city: plan.city,
      budget: plan.budget,
      spent: plan.spent,
      dueDate: plan.due_date,
      createdAt: plan.created_at,
    })),
  });
}

export async function POST(request: Request) {
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return Response.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }
  const { title, treatmentId, city, budget, dueDate } = body;
  const numericBudget = Number(budget);
  if (
    typeof title !== "string" ||
    !title.trim() ||
    typeof city !== "string" ||
    !getCities().some((item) => item.name === city) ||
    !Number.isSafeInteger(numericBudget) ||
    numericBudget < 0 ||
    (treatmentId !== undefined &&
      treatmentId !== null &&
      (typeof treatmentId !== "string" ||
        !getTreatments().some((item) => item.id === treatmentId))) ||
    (dueDate !== undefined &&
      dueDate !== null &&
      (typeof dueDate !== "string" || Number.isNaN(Date.parse(dueDate))))
  ) {
    return Response.json({ error: "Please provide a title, valid city, and non-negative whole-number budget." }, { status: 400 });
  }
  const id = randomUUID();
  getDatabase()
    .prepare(
      "INSERT INTO plans (id, title, treatment_id, city, budget, due_date) VALUES (?, ?, ?, ?, ?, ?)",
    )
    .run(id, title.trim().slice(0, 120), treatmentId ?? null, city, numericBudget, dueDate ?? null);
  return Response.json({ plan: plans().find((plan) => plan.id === id) }, { status: 201 });
}
