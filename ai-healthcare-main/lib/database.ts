import { DatabaseSync } from "node:sqlite";
import { mkdirSync, readFileSync } from "node:fs";
import path from "node:path";
import dataset from "@/data/healthcare.json";
import doctors from "@/data/doctors.json";

let connection: DatabaseSync | undefined;

export function getDatabase(): DatabaseSync {
  if (connection) return connection;

  const dbPath =
    process.env.DATABASE_PATH?.trim() ||
    path.join(process.cwd(), "data", "aarogyapath.db");
  mkdirSync(path.dirname(dbPath), { recursive: true });
  connection = new DatabaseSync(dbPath);
  connection.exec(
    readFileSync(path.join(process.cwd(), "data", "schema.sql"), "utf8"),
  );
  seedIfEmpty(connection);
  syncHospitals(connection);
  runMigrations(connection);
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
