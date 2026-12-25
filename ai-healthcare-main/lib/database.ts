import { DatabaseSync } from "node:sqlite";
import { copyFileSync, existsSync, mkdirSync, readFileSync } from "node:fs";
import path from "node:path";
import dataset from "@/data/healthcare.json";
import doctors from "@/data/doctors.json";
import partners from "@/data/partners.json";

let connection: DatabaseSync | undefined;

function openWritableDatabase(targetPath: string, bundledPath: string): DatabaseSync {
  try {
    mkdirSync(path.dirname(targetPath), { recursive: true });
    if (targetPath !== bundledPath && !existsSync(targetPath) && existsSync(bundledPath)) {
      copyFileSync(bundledPath, targetPath);
    }
    const db = new DatabaseSync(targetPath);
    db.exec("PRAGMA busy_timeout = 5000;");
    return db;
  } catch {
    if (targetPath !== "/tmp/aarogyapath.db") {
      try {
        mkdirSync("/tmp", { recursive: true });
        if (!existsSync("/tmp/aarogyapath.db") && existsSync(bundledPath)) {
          copyFileSync(bundledPath, "/tmp/aarogyapath.db");
        }
        const tmpDb = new DatabaseSync("/tmp/aarogyapath.db");
        tmpDb.exec("PRAGMA busy_timeout = 5000;");
        return tmpDb;
      } catch {
        // Fall back to in-memory database when the filesystem is read-only.
      }
    }
    return new DatabaseSync(":memory:");
  }
}

export function getDatabase(): DatabaseSync {
  if (connection) return connection;

  const bundledDbPath = path.join(process.cwd(), "data", "aarogyapath.db");
  const isServerless = Boolean(
    process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME,
  );
  const preferredPath =
    process.env.DATABASE_PATH?.trim() ||
    (isServerless ? "/tmp/aarogyapath.db" : bundledDbPath);

  connection = openWritableDatabase(preferredPath, bundledDbPath);
  connection.exec(
    readFileSync(path.join(process.cwd(), "data", "schema.sql"), "utf8"),
  );
  seedIfEmpty(connection);
  syncHospitals(connection);
  runMigrations(connection);
  seedDemoAdminData(connection);
  return connection;
}

function runMigrations(db: DatabaseSync): void {
  // Ensure newly added tables/columns exist when reusing an active local SQLite handle.
  db.exec(`
    CREATE TABLE IF NOT EXISTS facility_events (
      id TEXT PRIMARY KEY,
      hospital_id TEXT NOT NULL REFERENCES hospitals(id),
      event_type TEXT NOT NULL CHECK (event_type IN ('view', 'compare', 'estimate')),
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
    CREATE INDEX IF NOT EXISTS facility_events_hospital_idx ON facility_events(hospital_id);
    CREATE INDEX IF NOT EXISTS facility_events_type_idx ON facility_events(event_type);
  `);
  const cols = db
    .prepare("PRAGMA table_info(pricing_overrides)")
    .all() as unknown as Array<{ name: string }>;
  const colNames = new Set(cols.map((c) => c.name));
  if (!colNames.has("min_override")) {
    try {
      db.exec(
        "ALTER TABLE pricing_overrides ADD COLUMN min_override INTEGER CHECK (min_override IS NULL OR min_override >= 0)",
      );
    } catch {}
  }
  if (!colNames.has("max_override")) {
    try {
      db.exec(
        "ALTER TABLE pricing_overrides ADD COLUMN max_override INTEGER CHECK (max_override IS NULL OR max_override >= 0)",
      );
    } catch {}
  }

  const hospitalCols = db
    .prepare("PRAGMA table_info(hospitals)")
    .all() as unknown as Array<{ name: string }>;
  const hospitalColNames = new Set(hospitalCols.map((c) => c.name));
  if (!hospitalColNames.has("phone")) {
    try {
      db.exec("ALTER TABLE hospitals ADD COLUMN phone TEXT NOT NULL DEFAULT ''");
    } catch {}
  }
  if (!hospitalColNames.has("email")) {
    try {
      db.exec("ALTER TABLE hospitals ADD COLUMN email TEXT NOT NULL DEFAULT ''");
    } catch {}
  }
  if (!hospitalColNames.has("room_types")) {
    try {
      db.exec(
        `ALTER TABLE hospitals ADD COLUMN room_types TEXT NOT NULL DEFAULT '["General","Semi-private","Private"]'`,
      );
    } catch {}
  }
  if (!hospitalColNames.has("is_verified")) {
    try {
      db.exec("ALTER TABLE hospitals ADD COLUMN is_verified INTEGER NOT NULL DEFAULT 0");
    } catch {}
  }

  db.exec(`
    CREATE TABLE IF NOT EXISTS partners (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      type TEXT NOT NULL CHECK (type IN ('lab', 'pharmacy', 'service')),
      city TEXT NOT NULL REFERENCES cities(name),
      address TEXT NOT NULL,
      phone TEXT NOT NULL DEFAULT '',
      specialties_or_services TEXT NOT NULL DEFAULT '[]',
      price_tier TEXT NOT NULL DEFAULT 'Standard',
      is_verified INTEGER NOT NULL DEFAULT 0,
      is_active INTEGER NOT NULL DEFAULT 1,
      notes TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
    CREATE INDEX IF NOT EXISTS partners_city_idx ON partners(city);
    CREATE INDEX IF NOT EXISTS partners_type_idx ON partners(type);
  `);

  const verifiedHospitalCount = db
    .prepare("SELECT COUNT(*) AS count FROM hospitals WHERE is_verified = 1")
    .get() as { count: number };
  if (verifiedHospitalCount.count === 0) {
    db.prepare(
      `UPDATE hospitals SET is_verified = 1
       WHERE id IN ('hamidia-bhopal', 'all-india-institute-of-medical-sciences-aiims-bh-bhopal', 'bombay-hospital-indore', 'sms-jaipur', 'kgmu-lucknow', 'grmc-gwalior')`,
    ).run();
  }

  const partnerCount = db
    .prepare("SELECT COUNT(*) AS count FROM partners")
    .get() as { count: number };
  if (partnerCount.count === 0) {
    const insertPartner = db.prepare(
      `INSERT OR IGNORE INTO partners
        (id, name, type, city, address, phone, specialties_or_services, price_tier, is_verified, is_active, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    );
    db.exec("BEGIN");
    try {
      for (const item of partners) {
        insertPartner.run(
          item.id,
          item.name,
          item.type,
          item.city,
          item.address,
          item.phone,
          JSON.stringify(item.services),
          item.priceTier,
          item.isVerified ? 1 : 0,
          item.isActive ? 1 : 0,
          item.notes,
        );
      }
      db.exec("COMMIT");
    } catch (error) {
      db.exec("ROLLBACK");
      throw error;
    }
  }
}

function syncHospitals(db: DatabaseSync): void {
  const count = db.prepare("SELECT COUNT(*) AS count FROM hospitals").get() as {
    count: number;
  };
  if (count.count >= dataset.hospitals.length) return;
  const insert = db.prepare(
    `INSERT OR IGNORE INTO hospitals
      (id, name, city, category, address, specialties, services, rating, availability, latitude, longitude)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  );
  db.exec("BEGIN");
  try {
    for (const item of dataset.hospitals) {
      insert.run(
        item.id,
        item.name,
        item.city,
        item.category,
        item.address,
        JSON.stringify(item.specialties),
        JSON.stringify(item.services),
        item.rating,
        item.availability,
        item.latitude,
        item.longitude,
      );
    }
    db.exec("COMMIT");
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}

function seedIfEmpty(db: DatabaseSync): void {
  const existing = db.prepare("SELECT COUNT(*) AS count FROM cities").get() as {
    count: number;
  };
  if (existing.count > 0) return;

  db.exec("BEGIN");
  try {
    const city = db.prepare(
      "INSERT INTO cities (name, state, tier, latitude, longitude) VALUES (?, ?, ?, ?, ?)",
    );
    for (const item of dataset.cities) {
      city.run(item.name, item.state, item.tier, item.latitude, item.longitude);
    }

    const treatment = db.prepare(
      `INSERT INTO treatments
        (id, name, specialty, description, consultation, diagnostics, procedure, medicines, follow_up)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    );
    for (const item of dataset.treatments) {
      treatment.run(
        item.id,
        item.name,
        item.specialty,
        item.description,
        item.baseCosts.consultation,
        item.baseCosts.diagnostics,
        item.baseCosts.procedure,
        item.baseCosts.medicines,
        item.baseCosts.followUp,
      );
    }

    const hospital = db.prepare(
      `INSERT INTO hospitals
        (id, name, city, category, address, specialties, services, rating, availability, latitude, longitude)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    );
    for (const item of dataset.hospitals) {
      hospital.run(
        item.id,
        item.name,
        item.city,
        item.category,
        item.address,
        JSON.stringify(item.specialties),
        JSON.stringify(item.services),
        item.rating,
        item.availability,
        item.latitude,
        item.longitude,
      );
    }

    const doctor = db.prepare(
      `INSERT INTO doctors
        (id, name, specialty, hospital_id, experience, consultation_fee)
       VALUES (?, ?, ?, ?, ?, ?)`,
    );
    for (const item of doctors) {
      doctor.run(
        item.id,
        item.name,
        item.specialty,
        item.hospitalId,
        item.experience,
        item.consultationFee,
      );
    }
    db.exec("COMMIT");
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}

function seedDemoAdminData(db: DatabaseSync): void {
  const enquirySeedRows = [
    { id: "enq-demo-01", hospitalId: "hamidia-bhopal", treatmentId: "cataract-surgery", name: "Aarav Sharma", phone: "+91-98XXXXXX12", msg: "Checking Ayushman slot and lens options.", status: "New", note: "", daysAgo: 6, hoursAgo: 4 },
    { id: "enq-demo-02", hospitalId: "chirayu-bhopal", treatmentId: "knee-replacement", name: "Priya Deshmukh", phone: "+91-97XXXXXX41", msg: "Need estimate for single knee implant in semi-private room.", status: "New", note: "", daysAgo: 4, hoursAgo: 9 },
    { id: "enq-demo-03", hospitalId: "bombay-hospital-indore", treatmentId: "gallbladder", name: "Rohan Verma", phone: "+91-99XXXXXX08", msg: "Laparoscopic cholecystectomy package query.", status: "New", note: "", daysAgo: 2, hoursAgo: 5 },
    { id: "enq-demo-04", hospitalId: "sms-jaipur", treatmentId: "diabetes-review", name: "Kavita Patel", phone: "+91-94XXXXXX73", msg: "Endocrinology OPD schedule and HbA1c review.", status: "Contacted", note: "Called back, OPD token slot shared for Thursday.", daysAgo: 27, hoursAgo: 2 },
    { id: "enq-demo-05", hospitalId: "kgmu-lucknow", treatmentId: "normal-delivery", name: "Suresh Tiwari", phone: "+91-96XXXXXX19", msg: "Maternity ward registration enquiry.", status: "Scheduled", note: "Antenatal consult scheduled for next Monday.", daysAgo: 24, hoursAgo: 6 },
    { id: "enq-demo-06", hospitalId: "grmc-gwalior", treatmentId: "cataract-surgery", name: "Ananya Joshi", phone: "+91-91XXXXXX54", msg: "Eye surgery pre-op checkup timing.", status: "Closed", note: "Procedure completed and discharged.", daysAgo: 22, hoursAgo: 3 },
    { id: "enq-demo-07", hospitalId: "medanta-super-speciality-hospital-indore", treatmentId: "knee-replacement", name: "Vikram Nair", phone: "+91-98XXXXXX66", msg: "Clarifying rehab stay days included in estimate.", status: "Scheduled", note: "Orthopaedics coordinator confirmed package inclusions.", daysAgo: 19, hoursAgo: 1 },
    { id: "enq-demo-08", hospitalId: "fortis-escorts-hospital-jaipur", treatmentId: "gallbladder", name: "Meena Gupta", phone: "+91-95XXXXXX27", msg: "Ultrasonography report ready, need surgeon callback.", status: "Contacted", note: "Shared GI surgery OPD timings.", daysAgo: 17, hoursAgo: 7 },
    { id: "enq-demo-09", hospitalId: "sehore-district", treatmentId: "diabetes-review", name: "Aditya Kulkarni", phone: "+91-93XXXXXX80", msg: "Monthly fasting sugar and insulin counselling.", status: "Closed", note: "Patient attended NCD clinic.", daysAgo: 15, hoursAgo: 4 },
    { id: "enq-demo-10", hospitalId: "datia-medical-college", treatmentId: "normal-delivery", name: "Neha Dubey", phone: "+91-90XXXXXX14", msg: "General ward maternity facilities check.", status: "Contacted", note: "Explained admission desk documentation.", daysAgo: 13, hoursAgo: 2 },
    { id: "enq-demo-11", hospitalId: "apollomedics-super-speciality-hospital-lucknow", treatmentId: "knee-replacement", name: "Rajesh Chouhan", phone: "+91-98XXXXXX92", msg: "Looking for private room upgrade charges.", status: "Scheduled", note: "Consult fixed with Dr. Sinha at 11 AM.", daysAgo: 11, hoursAgo: 5 },
    { id: "enq-demo-12", hospitalId: "bimr-hospital-gwalior", treatmentId: "gallbladder", name: "Sunita Rathore", phone: "+91-97XXXXXX33", msg: "Need second opinion on gallstone surgery.", status: "Closed", note: "OPD consultation completed.", daysAgo: 10, hoursAgo: 8 },
    { id: "enq-demo-13", hospitalId: "manipal-hospital-jaipur", treatmentId: "cataract-surgery", name: "Karan Malhotra", phone: "+91-99XXXXXX51", msg: "Toric lens differential estimate request.", status: "Contacted", note: "Eye department shared itemized lens sheet.", daysAgo: 8, hoursAgo: 3 },
    { id: "enq-demo-14", hospitalId: "hamidia-bhopal", treatmentId: "diabetes-review", name: "Pooja Soni", phone: "+91-94XXXXXX60", msg: "Lab test fasting timings before OPD visit.", status: "Scheduled", note: "7:30 AM phlebotomy token issued.", daysAgo: 7, hoursAgo: 1 },
    { id: "enq-demo-15", hospitalId: "chl-hospitals-indore", treatmentId: "normal-delivery", name: "Manish Agrawal", phone: "+91-96XXXXXX04", msg: "Checking NICU availability with delivery package.", status: "Contacted", note: "Neonatology backup confirmed over phone.", daysAgo: 5, hoursAgo: 6 },
    { id: "enq-demo-16", hospitalId: "chirayu-bhopal", treatmentId: "cataract-surgery", name: "Deepika Yadav", phone: "+91-98XXXXXX77", msg: "Day-care discharge timing for senior citizen.", status: "Closed", note: "Follow-up drops explained at discharge.", daysAgo: 4, hoursAgo: 12 },
    { id: "enq-demo-17", hospitalId: "life-line-hospital-sehore-sehore", treatmentId: "gallbladder", name: "Nitin Saxena", phone: "+91-91XXXXXX29", msg: "Checking surgeon availability on Saturday.", status: "Scheduled", note: "Booked for 10:30 AM assessment.", daysAgo: 3, hoursAgo: 4 },
    { id: "enq-demo-18", hospitalId: "medanta-hospital-lucknow-lucknow", treatmentId: "diabetes-review", name: "Ritu Pandey", phone: "+91-95XXXXXX85", msg: "Comprehensive neuropathy and retinal checkup.", status: "Contacted", note: "Shared preventive panel fee range.", daysAgo: 2, hoursAgo: 10 },
    { id: "enq-demo-19", hospitalId: "bombay-hospital-indore", treatmentId: "knee-replacement", name: "Harsh Vardhan", phone: "+91-93XXXXXX48", msg: "Pre-anaesthesia evaluation dates this week.", status: "New", note: "", daysAgo: 0, hoursAgo: 14 },
    { id: "enq-demo-20", hospitalId: "sms-jaipur", treatmentId: "normal-delivery", name: "Shalini Jain", phone: "+91-90XXXXXX63", msg: "Maternity helpline callback for third trimester.", status: "New", note: "", daysAgo: 0, hoursAgo: 6 },
    { id: "enq-demo-21", hospitalId: "manisha-hospital-bhopal", treatmentId: "cataract-surgery", name: "Arjun Chauhan", phone: "+91-98XXXXXX39", msg: "Need general ward vs semi-private room rate.", status: "New", note: "", daysAgo: 0, hoursAgo: 3 },
  ];

  const existingEnquiries = db
    .prepare("SELECT COUNT(*) AS count FROM enquiries")
    .get() as { count: number };
  if (existingEnquiries.count === 0) {
    const insertEnquiry = db.prepare(
      `INSERT OR IGNORE INTO enquiries
        (id, hospital_id, treatment_id, patient_name, patient_phone, message, status, admin_note, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, datetime('now', ?))`,
    );
    db.exec("BEGIN");
    try {
      for (const row of enquirySeedRows) {
        insertEnquiry.run(
          row.id,
          row.hospitalId,
          row.treatmentId,
          row.name,
          row.phone,
          row.msg,
          row.status,
          row.note,
          `-${row.daysAgo * 24 + row.hoursAgo} hours`,
        );
      }
      db.exec("COMMIT");
    } catch (error) {
      db.exec("ROLLBACK");
      throw error;
    }
  }

  const existingEvents = db
    .prepare("SELECT COUNT(*) AS count FROM facility_events")
    .get() as { count: number };
  if (existingEvents.count === 0) {
    const hospitalIds = [
      "hamidia-bhopal",
      "chirayu-bhopal",
      "manisha-hospital-bhopal",
      "bombay-hospital-indore",
      "medanta-super-speciality-hospital-indore",
      "chl-hospitals-indore",
      "grmc-gwalior",
      "bimr-hospital-gwalior",
      "sms-jaipur",
      "fortis-escorts-hospital-jaipur",
      "kgmu-lucknow",
      "apollomedics-super-speciality-hospital-lucknow",
      "sehore-district",
      "datia-medical-college",
    ];
    const eventTypes = [
      "view",
      "view",
      "view",
      "compare",
      "compare",
      "estimate",
    ] as const;

    const insertEvent = db.prepare(
      `INSERT OR IGNORE INTO facility_events (id, hospital_id, event_type, created_at)
       VALUES (?, ?, ?, datetime('now', ?))`,
    );
    db.exec("BEGIN");
    try {
      for (let i = 0; i < 150; i += 1) {
        const hospitalId = hospitalIds[i % hospitalIds.length];
        const eventType = eventTypes[(i * 5 + (i % 3)) % eventTypes.length];
        const daysAgo = Math.floor((i * 29) / 149);
        const hoursOffset = (i * 7) % 23;
        insertEvent.run(
          `evt-demo-${String(i + 1).padStart(3, "0")}`,
          hospitalId,
          eventType,
          `-${daysAgo * 24 + hoursOffset} hours`,
        );
      }
      db.exec("COMMIT");
    } catch (error) {
      db.exec("ROLLBACK");
      throw error;
    }
  }

  const existingOverrides = db
    .prepare("SELECT COUNT(*) AS count FROM pricing_overrides")
    .get() as { count: number };
  if (existingOverrides.count === 0) {
    const overrides = [
      { hospitalId: "hamidia-bhopal", treatmentId: "cataract-surgery", multiplier: 0.85, min: 9500, max: 16500 },
      { hospitalId: "chirayu-bhopal", treatmentId: "knee-replacement", multiplier: 1.1, min: null, max: null },
      { hospitalId: "bombay-hospital-indore", treatmentId: "gallbladder", multiplier: 1.15, min: 42000, max: 68000 },
      { hospitalId: "medanta-super-speciality-hospital-indore", treatmentId: "knee-replacement", multiplier: 1.25, min: null, max: null },
      { hospitalId: "sms-jaipur", treatmentId: "diabetes-review", multiplier: 0.8, min: 2200, max: 4600 },
      { hospitalId: "fortis-escorts-hospital-jaipur", treatmentId: "cataract-surgery", multiplier: 1.2, min: null, max: null },
      { hospitalId: "kgmu-lucknow", treatmentId: "normal-delivery", multiplier: 0.82, min: 8500, max: 16000 },
      { hospitalId: "grmc-gwalior", treatmentId: "gallbladder", multiplier: 0.9, min: null, max: null },
    ];
    const insertOverride = db.prepare(
      `INSERT OR IGNORE INTO pricing_overrides
        (hospital_id, treatment_id, multiplier, min_override, max_override)
       VALUES (?, ?, ?, ?, ?)`,
    );
    db.exec("BEGIN");
    try {
      for (const row of overrides) {
        insertOverride.run(
          row.hospitalId,
          row.treatmentId,
          row.multiplier,
          row.min,
          row.max,
        );
      }
      db.exec("COMMIT");
    } catch (error) {
      db.exec("ROLLBACK");
      throw error;
    }
  }
}
