export type AdminOrgSession = {
  email: string;
  hospitalId: string;
  hospitalName: string;
  city: string;
  category: string;
  role: string;
};

export type AdminOrgAccount = AdminOrgSession & {
  password: string;
};

export const DEMO_ORG_ACCOUNTS: AdminOrgAccount[] = [
  {
    email: "hamidia.admin@aarogyapath.demo",
    password: "hamidia123",
    hospitalId: "hamidia-bhopal",
    hospitalName: "Hamidia Hospital",
    city: "Bhopal",
    category: "Government",
    role: "Medical Desk Admin",
  },
  {
    email: "bombay.admin@aarogyapath.demo",
    password: "bombay123",
    hospitalId: "bombay-hospital-indore",
    hospitalName: "Bombay Hospital Indore",
    city: "Indore",
    category: "Corporate",
    role: "Pricing Coordinator",
  },
  {
    email: "sms.admin@aarogyapath.demo",
    password: "sms123",
    hospitalId: "sms-jaipur",
    hospitalName: "SMS Hospital",
    city: "Jaipur",
    category: "Government",
    role: "Hospital Administrator",
  },
];
