import type { CountryName } from "./countries";

/**
 * Country discounts: country name → percentage off, applied after the tier increase.
 * e.g. Argentina: 10 means quotes for Argentina are 10% cheaper.
 *
 * Use the name exactly as it's spelled in countries.ts; a name that isn't there fails the build.
 * Put names with spaces in quotes, e.g. "New Zealand": 5.
 */
export const COUNTRY_DISCOUNTS: Partial<Record<CountryName, number>> = {
  Argentina: 10,
};
