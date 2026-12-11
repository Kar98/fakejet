/** Placeholder benefit limits. Edit freely. */
import type { BenefitRow, TripType } from "./types";

const BENEFITS: BenefitRow[] = [
  {
    key: "overseas-medical",
    label: "Overseas medical expenses",
    limits: { comprehensive: "Unlimited", essentials: "Unlimited", basic: "Unlimited" },
  },
  {
    key: "cancellation",
    label: "Cancellation costs",
    limits: { comprehensive: "Unlimited", essentials: "$10,000", basic: "Not covered" },
  },
  {
    key: "luggage",
    label: "Luggage & personal effects",
    limits: { comprehensive: "$15,000", essentials: "$5,000", basic: "$1,000" },
  },
  {
    key: "travel-delay",
    label: "Travel delay",
    limits: { comprehensive: "$3,000", essentials: "$1,000", basic: "Not covered" },
  },
  {
    key: "rental-car-excess",
    label: "Rental car excess",
    limits: { comprehensive: "$8,000", essentials: "$5,000", basic: "Not covered" },
  },
  {
    key: "personal-liability",
    label: "Personal liability",
    limits: { comprehensive: "$5,000,000", essentials: "$2,500,000", basic: "$1,000,000" },
  },
  {
    key: "emergency-dental",
    label: "Emergency dental",
    limits: { comprehensive: "$2,000", essentials: "$1,000", basic: "$500" },
  },
  {
    key: "missed-connections",
    label: "Missed connections",
    limits: { comprehensive: "$2,500", essentials: "$1,000", basic: "Not covered" },
  },
  {
    key: "snow-sports",
    label: "Snow sports (add-on)",
    limits: { comprehensive: "Optional add-on", essentials: "Optional add-on", basic: "Not available" },
  },
  {
    key: "cruise",
    label: "Cruise cover (add-on)",
    limits: { comprehensive: "Optional add-on", essentials: "Optional add-on", basic: "Not available" },
  },
];

export function benefitsFor(tripType: TripType): BenefitRow[] {
  if (tripType !== "inbound") return BENEFITS;
  return BENEFITS.map((b) => {
    const limits = { comprehensive: b.limits.comprehensive, essentials: b.limits.essentials };
    return b.key === "overseas-medical" ? { ...b, label: "Medical in Australia", limits } : { ...b, limits };
  });
}
