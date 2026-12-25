import { getDatabase } from "../lib/database";

const db = getDatabase();
const counts = {
  cities: db.prepare("SELECT COUNT(*) AS count FROM cities").get() as {
    count: number;
  },
  hospitals: db.prepare("SELECT COUNT(*) AS count FROM hospitals").get() as {
    count: number;
  },
  doctors: db.prepare("SELECT COUNT(*) AS count FROM doctors").get() as {
    count: number;
  },
  treatments: db.prepare("SELECT COUNT(*) AS count FROM treatments").get() as {
    count: number;
  },
  enquiries: db.prepare("SELECT COUNT(*) AS count FROM enquiries").get() as {
    count: number;
  },
  events: db.prepare("SELECT COUNT(*) AS count FROM facility_events").get() as {
    count: number;
  },
  overrides: db.prepare("SELECT COUNT(*) AS count FROM pricing_overrides").get() as {
    count: number;
  },
  partners: db.prepare("SELECT COUNT(*) AS count FROM partners").get() as {
    count: number;
  },
};

console.log(
  `Database ready: ${counts.cities.count} cities, ${counts.hospitals.count} hospitals, ${counts.doctors.count} doctors, ${counts.treatments.count} treatments, ${counts.enquiries.count} enquiries, ${counts.events.count} events, ${counts.overrides.count} overrides, ${counts.partners.count} partners.`,
);
