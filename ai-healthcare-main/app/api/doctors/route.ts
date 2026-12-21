import dataset from "@/data/healthcare.json";
import doctors from "@/data/doctors.json";

export async function GET(request: Request) {
  const searchParams = new URL(request.url).searchParams;
  const city = searchParams.get("city");
  const specialty = searchParams.get("specialty");
  const category = searchParams.get("category");
  const hospitals = new Map(dataset.hospitals.map((hospital) => [hospital.id, hospital]));
  const rows = doctors
    .map((doctor) => {
      const hospital = hospitals.get(doctor.hospitalId);
      if (!hospital) throw new Error(`Doctor ${doctor.id} references an unknown facility.`);
      return {
        ...doctor,
        hospitalName: hospital.name,
        city: hospital.city,
        category: hospital.category,
      };
    })
    .filter((doctor) =>
      (!city || doctor.city === city) &&
      (!specialty || doctor.specialty === specialty) &&
      (!category || doctor.category === category),
    )
    .sort((a, b) => b.experience - a.experience);
  return Response.json({ doctors: rows });
}
