import { estimateCost, listFacilities } from "@/lib/healthcare";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const treatmentId = searchParams.get("treatmentId") || undefined;
  const facilities = listFacilities({
    city: searchParams.get("city") || undefined,
    category: searchParams.get("category") || undefined,
    specialty: searchParams.get("specialty") || undefined,
  });
  if (!treatmentId) {
    return Response.json({ facilities });
  }
  return Response.json({
    facilities: facilities.map((facility) => ({
      ...facility,
      estimate: estimateCost({
        treatmentId,
        cityName: facility.city,
        category: facility.category,
        roomType: "Semi-private",
        hospitalId: facility.id,
      }),
    })),
  });
}
