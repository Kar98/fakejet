/**
 * Seed list for the popular_destinations table, shown when the Destination field is clicked.
 * It's copied into the database only when that table is empty, so after the first run the
 * database holds the live list: edit the rows there to change it.
 *
 * `label` is the text shown in the dropdown and put in the field. It can differ from the
 * country's name (e.g. "England" is the United Kingdom, GB).
 */
export const POPULAR_DESTINATIONS_SEED: { group: string; items: { code: string; label: string }[] }[] = [
  {
    group: "Asia",
    items: [
      { code: "ID", label: "Indonesia" },
      { code: "TH", label: "Thailand" },
      { code: "JP", label: "Japan" },
      { code: "VN", label: "Vietnam" },
      { code: "PH", label: "Philippines" },
      { code: "SG", label: "Singapore" },
      { code: "CN", label: "China" },
      { code: "IN", label: "India" },
      { code: "MY", label: "Malaysia" },
    ],
  },
  {
    group: "Oceania",
    items: [
      { code: "AU", label: "Australia" },
      { code: "CRUISE-AU", label: "Australia - Domestic Cruise" },
      { code: "NZ", label: "New Zealand" },
      { code: "FJ", label: "Fiji" },
      { code: "NC", label: "New Caledonia" },
      { code: "VU", label: "Vanuatu" },
      { code: "CRUISE-SWP", label: "South West Pacific Cruise" },
      { code: "PG", label: "Papua New Guinea" },
    ],
  },
  {
    group: "Europe",
    items: [
      { code: "GB", label: "England" },
      { code: "IT", label: "Italy" },
      { code: "DE", label: "Germany" },
      { code: "FR", label: "France" },
      { code: "GR", label: "Greece" },
      { code: "ES", label: "Spain" },
      { code: "NL", label: "Netherlands" },
    ],
  },
  {
    group: "Americas",
    items: [
      { code: "US", label: "United States of America" },
      { code: "CA", label: "Canada" },
      { code: "MX", label: "Mexico" },
      { code: "BR", label: "Brazil" },
      { code: "PE", label: "Peru" },
      { code: "CL", label: "Chile" },
    ],
  },
];
