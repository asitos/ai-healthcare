import patients from "@/data/patients.json";

export async function GET() {
  return Response.json({ patients });
}
