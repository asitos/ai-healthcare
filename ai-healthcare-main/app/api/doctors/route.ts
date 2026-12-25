import { listDoctors } from "@/lib/healthcare";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const searchParams = new URL(request.url).searchParams;
  const doctors = listDoctors({
    city: searchParams.get("city") || undefined,
    specialty: searchParams.get("specialty") || undefined,
    category: searchParams.get("category") || undefined,
    hospitalId: searchParams.get("hospitalId") || undefined,
  });
  return Response.json({ doctors });
}
