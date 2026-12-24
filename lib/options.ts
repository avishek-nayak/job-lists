// Shared by the form, the filters and validation. Safe to import in the browser.

export const COLLARS = { white: "White collar", blue: "Blue collar" } as const;

export const WORKPLACES = {
  field: "On-field",
  office: "In-office",
  hybrid: "Hybrid",
  remote: "Remote",
} as const;

export const TYPES = [
  "Sales",
  "Operations",
  "Management",
  "Leadership",
  "Production",
  "Skilled trade",
  "Technology",
  "Creative",
  "Healthcare",
  "Government",
  "Service",
  "Other",
] as const;

export const ALL_INDIA = "All India";

export type Workplace = keyof typeof WORKPLACES;
export type Collar = keyof typeof COLLARS;
export type Status = "pending" | "approved" | "rejected";

export const STATUS_LABELS: Record<Status, string> = {
  pending: "Waiting for review",
  approved: "In the directory",
  rejected: "Needs changes",
};

const rupees = new Intl.NumberFormat("en-IN");

export function formatPay(min: number, max: number) {
  return min === max ? `₹${rupees.format(min)}` : `₹${rupees.format(min)} – ₹${rupees.format(max)}`;
}
