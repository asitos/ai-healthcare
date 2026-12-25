PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS cities (
  name TEXT PRIMARY KEY,
  state TEXT NOT NULL,
  tier TEXT NOT NULL CHECK (tier IN ('Tier 1', 'Tier 2', 'Tier 3')),
  latitude REAL NOT NULL,
  longitude REAL NOT NULL
);

CREATE TABLE IF NOT EXISTS treatments (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  specialty TEXT NOT NULL,
  description TEXT NOT NULL,
  consultation INTEGER NOT NULL,
  diagnostics INTEGER NOT NULL,
  procedure INTEGER NOT NULL,
  medicines INTEGER NOT NULL,
  follow_up INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS hospitals (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  city TEXT NOT NULL REFERENCES cities(name),
  category TEXT NOT NULL CHECK (category IN ('Government', 'Charitable', 'Mid-tier Private', 'Corporate')),
  address TEXT NOT NULL,
  phone TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL DEFAULT '',
  room_types TEXT NOT NULL DEFAULT '["General","Semi-private","Private"]',
  specialties TEXT NOT NULL,
  services TEXT NOT NULL,
  rating REAL NOT NULL CHECK (rating >= 0 AND rating <= 5),
  availability TEXT NOT NULL CHECK (availability IN ('Available', 'Limited')),
  is_verified INTEGER NOT NULL DEFAULT 0,
  latitude REAL NOT NULL,
  longitude REAL NOT NULL
);

CREATE TABLE IF NOT EXISTS doctors (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  specialty TEXT NOT NULL,
  hospital_id TEXT NOT NULL REFERENCES hospitals(id),
  experience INTEGER NOT NULL,
  consultation_fee INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS pricing_overrides (
  hospital_id TEXT NOT NULL REFERENCES hospitals(id),
  treatment_id TEXT NOT NULL REFERENCES treatments(id),
  multiplier REAL NOT NULL DEFAULT 1 CHECK (multiplier > 0),
  min_override INTEGER CHECK (min_override IS NULL OR min_override >= 0),
  max_override INTEGER CHECK (max_override IS NULL OR max_override >= 0),
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (hospital_id, treatment_id)
);

CREATE TABLE IF NOT EXISTS plans (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  treatment_id TEXT REFERENCES treatments(id),
  city TEXT NOT NULL REFERENCES cities(name),
  budget INTEGER NOT NULL CHECK (budget >= 0),
  spent INTEGER NOT NULL DEFAULT 0 CHECK (spent >= 0),
  due_date TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS plan_expenses (
  id TEXT PRIMARY KEY,
  plan_id TEXT NOT NULL REFERENCES plans(id) ON DELETE CASCADE,
  kind TEXT NOT NULL CHECK (kind IN ('Consultation', 'Test', 'Medicine', 'Procedure', 'Other')),
  description TEXT NOT NULL,
  amount INTEGER NOT NULL CHECK (amount > 0),
  spent_on TEXT NOT NULL DEFAULT CURRENT_DATE
);

CREATE TABLE IF NOT EXISTS enquiries (
  id TEXT PRIMARY KEY,
  hospital_id TEXT NOT NULL REFERENCES hospitals(id),
  treatment_id TEXT REFERENCES treatments(id),
  patient_name TEXT NOT NULL,
  patient_phone TEXT NOT NULL,
  message TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'New' CHECK (status IN ('New', 'Contacted', 'Scheduled', 'Closed')),
  admin_note TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS facility_events (
  id TEXT PRIMARY KEY,
  hospital_id TEXT NOT NULL REFERENCES hospitals(id),
  event_type TEXT NOT NULL CHECK (event_type IN ('view', 'compare', 'estimate')),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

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

CREATE INDEX IF NOT EXISTS hospitals_city_idx ON hospitals(city);
CREATE INDEX IF NOT EXISTS hospitals_category_idx ON hospitals(category);
CREATE INDEX IF NOT EXISTS doctors_hospital_idx ON doctors(hospital_id);
CREATE INDEX IF NOT EXISTS plan_expenses_plan_idx ON plan_expenses(plan_id);
CREATE INDEX IF NOT EXISTS enquiries_hospital_idx ON enquiries(hospital_id);
CREATE INDEX IF NOT EXISTS enquiries_status_idx ON enquiries(status);
CREATE INDEX IF NOT EXISTS facility_events_hospital_idx ON facility_events(hospital_id);
CREATE INDEX IF NOT EXISTS facility_events_type_idx ON facility_events(event_type);
CREATE INDEX IF NOT EXISTS partners_city_idx ON partners(city);
CREATE INDEX IF NOT EXISTS partners_type_idx ON partners(type);
