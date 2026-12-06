import type { Customer, Role, User } from "@/lib/types";
import { BRAND } from "@/config/brand";

const dom = `${BRAND.name.toLowerCase()}.example`;
const u = (id: string, name: string, role: Role, department: User["department"], title: string, active = true): User => ({
  id, name, role, department, title, active,
  email: `${name.toLowerCase().replace(/[^a-z]+/g, ".")}@${dom}`,
  phone: `+91 98${String(100000 + id.charCodeAt(1) * 977 + id.charCodeAt(2) * 131).slice(0, 8)}`,
});

export const SEED_USERS: User[] = [
  u("u01", "Meera Iyer", "super_admin", "Management", "Operations Head"),
  u("u02", "Arjun Nair", "sales", "Sales", "Sales Manager"),
  u("u03", "Divya Menon", "sales", "Sales", "Sales Executive"),
  u("u04", "Rohit Sharma", "sales", "Sales", "Sales Executive"),
  u("u05", "Kavita Rao", "technical", "Technical", "Lead Engineer"),
  u("u06", "Imran Qureshi", "technical", "Technical", "Site Engineer"),
  u("u07", "Sneha Pillai", "technical", "Technical", "Design Engineer"),
  u("u08", "Anita Desai", "admin", "Admin", "Admin Manager"),
  u("u09", "Vikram Joshi", "admin", "Admin", "Documentation Officer"),
  u("u10", "Pooja Bhat", "admin", "Admin", "Documentation Officer"),
  u("u11", "Suresh Kulkarni", "product_execution", "Product Execution", "Procurement Executive"),
  u("u12", "Lakshmi Reddy", "product_execution", "Product Execution", "Procurement Executive"),
  u("u13", "Manoj Patil", "product_execution", "Product Execution", "Installation Executive"),
  u("u14", "Farhan Sheikh", "product_execution", "Product Execution", "Installation Executive"),
  u("u15", "Ravi Teja", "sales", "Sales", "Sales Executive", false),
];

/** The person each demo role signs in as. */
export const DEMO_USER_BY_ROLE: Record<Role, string> = {
  super_admin: "u01", sales: "u02", technical: "u05", admin: "u08", product_execution: "u11",
};

export const SEED_EXTRA_CUSTOMERS: Customer[] = [
  { id: "c101", name: "Anand Rao", contact: "Anand Rao", phone: "+91 98200 11101", email: "anand.rao@mail.example", city: "Pune", type: "Residential" },
  { id: "c102", name: "Bluewave Cold Chain", contact: "Neha Kapoor", phone: "+91 98200 11102", email: "neha@bluewave.example", city: "Surat", type: "Industrial" },
  { id: "c103", name: "Crescent Public Library", contact: "Mohan Das", phone: "+91 98200 11103", email: "mohan@crescent.example", city: "Kochi", type: "Commercial" },
];
