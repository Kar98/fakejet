import type { CountryName } from "./countries";

/**
 * Seed list for the popular_destinations table, shown when the Destination field is clicked.
 * It's copied into the database only when that table is empty, so after the first run the
 * database holds the live list: edit the rows there to change it.
 *
 * `name` is the country the quote is for, spelled as in countries.ts. `label` is the text shown in the
 * dropdown and put in the field; it's only needed when it differs (e.g. "England" for the United Kingdom).
 */
export const POPULAR_DESTINATIONS_SEED: { group: string; items: { name: CountryName; label?: string }[] }[] = [
  {
    group: "Asia",
    items: [
      { name: "Indonesia" },
      { name: "Thailand" },
      { name: "Japan" },
      { name: "Vietnam" },
      { name: "Philippines" },
      { name: "Singapore" },
      { name: "China" },
      { name: "India" },
      { name: "Malaysia" },
    ],
  },
  {
    group: "Oceania",
    items: [
      { name: "Australia" },
      { name: "Australia - Domestic Cruise" },
      { name: "New Zealand" },
      { name: "Fiji" },
      { name: "New Caledonia" },
      { name: "Vanuatu" },
      { name: "South West Pacific Cruise" },
      { name: "Papua New Guinea" },
    ],
  },
  {
    group: "Europe",
    items: [
      { name: "United Kingdom", label: "England" },
      { name: "Italy" },
      { name: "Germany" },
      { name: "France" },
      { name: "Greece" },
      { name: "Spain" },
      { name: "Netherlands" },
    ],
  },
  {
    group: "Americas",
    items: [
      { name: "United States", label: "United States of America" },
      { name: "Canada" },
      { name: "Mexico" },
      { name: "Brazil" },
      { name: "Peru" },
      { name: "Chile" },
    ],
  },
];
