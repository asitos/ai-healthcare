export type PatientSession = {
  id: string;
  email: string;
  displayName: string;
  city: string;
  age: number;
  careFocus: string;
};

export type PatientAccount = PatientSession & {
  password: string;
};

export const DEMO_PATIENT_ACCOUNTS: PatientAccount[] = [
  {
    id: "demo-patient-001",
    email: "aarav.sharma@aarogyapath.demo",
    password: "aarav123",
    displayName: "Aarav Sharma",
    city: "Bhopal",
    age: 47,
    careFocus: "Diabetes review",
  },
  {
    id: "demo-patient-002",
    email: "priya.deshmukh@aarogyapath.demo",
    password: "priya123",
    displayName: "Priya Deshmukh",
    city: "Indore",
    age: 58,
    careFocus: "Knee replacement",
  },
  {
    id: "demo-patient-003",
    email: "kavita.patel@aarogyapath.demo",
    password: "kavita123",
    displayName: "Kavita Patel",
    city: "Jaipur",
    age: 63,
    careFocus: "Cataract surgery",
  },
];
