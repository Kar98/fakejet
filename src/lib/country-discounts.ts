/**
 * Country discounts: country code (see countries.ts) → percentage off, applied after the tier increase.
 * e.g. AR: 10 means quotes for Argentina are 10% cheaper.
 */
export const COUNTRY_DISCOUNTS: Record<string, number> = {
  AR: 10, // Argentina
};
