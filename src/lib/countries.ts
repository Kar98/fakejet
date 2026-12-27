import type { Country } from "./types";

/**
 * Seed list for the countries table. Rows missing from the database are added on startup.
 * The cruise entries aren't countries but are chosen and priced like one.
 * A country is identified by its name everywhere (database, API, pricing), so names must be unique.
 */
export const COUNTRIES = [
  // Pacific
  { name: "Australia", region: "pacific" },
  { name: "New Zealand", region: "pacific" },
  { name: "Fiji", region: "pacific" },
  { name: "New Caledonia", region: "pacific" },
  { name: "Vanuatu", region: "pacific" },
  { name: "Samoa", region: "pacific" },
  { name: "Tonga", region: "pacific" },
  { name: "Papua New Guinea", region: "pacific" },
  { name: "Cook Islands", region: "pacific" },
  { name: "French Polynesia", region: "pacific" },
  // Cruises
  { name: "Australia - Domestic Cruise", region: "pacific" },
  { name: "South West Pacific Cruise", region: "pacific" },
  // Asia
  { name: "Indonesia", region: "asia" },
  { name: "Japan", region: "asia" },
  { name: "Thailand", region: "asia" },
  { name: "Vietnam", region: "asia" },
  { name: "Singapore", region: "asia" },
  { name: "Malaysia", region: "asia" },
  { name: "Philippines", region: "asia" },
  { name: "China", region: "asia" },
  { name: "Hong Kong", region: "asia" },
  { name: "South Korea", region: "asia" },
  { name: "Taiwan", region: "asia" },
  { name: "India", region: "asia" },
  { name: "Sri Lanka", region: "asia" },
  { name: "Nepal", region: "asia" },
  { name: "Cambodia", region: "asia" },
  { name: "Laos", region: "asia" },
  { name: "Maldives", region: "asia" },
  { name: "Russia", region: "asia" }, // Priced with Asia (Tier 2)
  // Europe
  { name: "United Kingdom", region: "europe" },
  { name: "Ireland", region: "europe" },
  { name: "France", region: "europe" },
  { name: "Italy", region: "europe" },
  { name: "Spain", region: "europe" },
  { name: "Portugal", region: "europe" },
  { name: "Germany", region: "europe" },
  { name: "Netherlands", region: "europe" },
  { name: "Belgium", region: "europe" },
  { name: "Switzerland", region: "europe" },
  { name: "Austria", region: "europe" },
  { name: "Greece", region: "europe" },
  { name: "Croatia", region: "europe" },
  { name: "Turkey", region: "europe" },
  { name: "Norway", region: "europe" },
  { name: "Sweden", region: "europe" },
  { name: "Denmark", region: "europe" },
  { name: "Finland", region: "europe" },
  { name: "Iceland", region: "europe" },
  { name: "Czech Republic", region: "europe" },
  { name: "Poland", region: "europe" },
  { name: "Hungary", region: "europe" },
  // Americas
  { name: "United States", region: "americas" },
  { name: "Canada", region: "americas" },
  { name: "Mexico", region: "americas" },
  { name: "Brazil", region: "americas" },
  { name: "Argentina", region: "americas" },
  { name: "Chile", region: "americas" },
  { name: "Peru", region: "americas" },
  { name: "Colombia", region: "americas" },
  { name: "Costa Rica", region: "americas" },
  // Africa & Middle East
  { name: "South Africa", region: "africa_middle_east" },
  { name: "Kenya", region: "africa_middle_east" },
  { name: "Tanzania", region: "africa_middle_east" },
  { name: "Morocco", region: "africa_middle_east" },
  { name: "Egypt", region: "africa_middle_east" },
  { name: "United Arab Emirates", region: "africa_middle_east" },
  { name: "Qatar", region: "africa_middle_east" },
  { name: "Jordan", region: "africa_middle_east" },
  { name: "Israel", region: "africa_middle_east" },
] as const satisfies readonly Country[];

/** The exact name of a country in the list above, e.g. "Argentina". */
export type CountryName = (typeof COUNTRIES)[number]["name"];
