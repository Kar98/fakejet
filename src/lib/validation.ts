/**
 * Deliberately basic validation, shared by the forms and the API.
 * Field keys match the form element ids, so errors render as `<field-id>-error`.
 */
import type { FieldErrors, QuoteInput } from "./types";
import { MAX_TRIP_DAYS_OPTIONS, promoDiscount } from "./pricing";

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export const PROMO_CODE_MAX_LENGTH = 20;

function isBlank(v: unknown): boolean {
  return v === undefined || v === null || String(v).trim() === "";
}

/** The most travellers one quote can cover. */
export const MAX_TRAVELLERS = 8;

/** Id (and error key) of a traveller's age box: "traveller-age", then "traveller-age-2", "traveller-age-3"... */
export function travellerAgeId(index: number): string {
  return index === 0 ? "traveller-age" : `traveller-age-${index + 1}`;
}

/** The ages in a quote request, whether sent as `ages` or as a single `age`. */
export function requestedAges(input: QuoteInput): unknown[] {
  if (input.ages === undefined || input.ages === null) return [input.age];
  return Array.isArray(input.ages) ? input.ages : [];
}

function checkAges(ages: unknown[], errors: FieldErrors) {
  if (ages.length < 1 || ages.length > MAX_TRAVELLERS) {
    errors[travellerAgeId(0)] = `Please enter ages for 1 to ${MAX_TRAVELLERS} travellers`;
    return;
  }
  ages.forEach((age, i) => {
    if (isBlank(age)) {
      errors[travellerAgeId(i)] = ages.length > 1 ? "Please enter every traveller's age" : "Please enter the traveller's age";
      return;
    }
    const s = String(age).trim();
    if (!/^\d+$/.test(s) || Number(s) > 99) {
      errors[travellerAgeId(i)] = "Age must be a whole number from 0 to 99";
    }
  });
}

function checkDates(
  start: unknown,
  end: unknown,
  startKey: string,
  endKey: string,
  startLabel: string,
  endLabel: string,
  errors: FieldErrors,
) {
  if (isBlank(start) || !DATE_RE.test(String(start))) errors[startKey] = `Please enter a ${startLabel} date`;
  if (isBlank(end) || !DATE_RE.test(String(end))) errors[endKey] = `Please enter a ${endLabel} date`;
  if (!errors[startKey] && !errors[endKey] && String(end) < String(start)) {
    errors[endKey] = `${endLabel[0].toUpperCase()}${endLabel.slice(1)} date can't be before the ${startLabel} date`;
  }
}

/**
 * Validates a quote request. `knownCountry` lets the server check names against the DB.
 * On the client it checks only that a country has been picked.
 */
export function validateQuote(
  input: QuoteInput,
  knownCountry: (name: string) => boolean = () => true,
): FieldErrors {
  const errors: FieldErrors = {};
  switch (input.tripType) {
    case "single":
      if (isBlank(input.destination) || !knownCountry(String(input.destination))) {
        errors.destination = "Please choose a destination from the list";
      }
      checkDates(input.departDate, input.returnDate, "departing", "returning", "departing", "returning", errors);
      break;
    case "annual":
      if (isBlank(input.destination) || !knownCountry(String(input.destination))) {
        errors.destination = "Please choose a destination from the list";
      }
      if (isBlank(input.departDate) || !DATE_RE.test(String(input.departDate))) {
        errors.departing = "Please enter a departing date";
      }
      if (isBlank(input.maxTripDays) || !MAX_TRIP_DAYS_OPTIONS.includes(Number(input.maxTripDays))) {
        errors["max-trip-days"] = "Please choose a maximum trip length";
      }
      break;
    case "inbound":
      checkDates(input.departDate, input.returnDate, "departing", "returning", "departing", "returning", errors);
      break;
    default:
      errors["trip-type"] = "Please choose a trip type";
      return errors;
  }
  checkAges(requestedAges(input), errors);
  if (!isBlank(input.promoCode) && promoDiscount(String(input.promoCode)) === null) {
    errors["promo-code"] = "Sorry, that promo code isn't valid";
  }
  return errors;
}

export interface SaveInput {
  planCode?: string;
  excess?: number | string;
  firstName?: string;
  lastName?: string;
  email?: string;
}

export function validateSave(input: SaveInput): FieldErrors {
  const errors: FieldErrors = {};
  if (isBlank(input.firstName)) errors["first-name"] = "Please enter your first name";
  if (isBlank(input.lastName)) errors["last-name"] = "Please enter your last name";
  if (isBlank(input.email)) errors.email = "Please enter your email";
  if (isBlank(input.planCode)) errors.plan = "Please select a plan";
  if (isBlank(input.excess)) errors.excess = "Please select an excess";
  return errors;
}

export const PASSWORD_MIN_LENGTH = 8;
/** Caps the work a single login does hashing a huge password. */
export const PASSWORD_MAX_LENGTH = 128;

export interface RegisterInput {
  firstName?: string;
  lastName?: string;
  email?: string;
  password?: string;
}

/** Field keys match the register form ids. The confirm-password check is client-side only. */
export function validateRegister(input: RegisterInput): FieldErrors {
  const errors: FieldErrors = {};
  if (isBlank(input.firstName)) errors["register-first-name"] = "Please enter your first name";
  if (isBlank(input.lastName)) errors["register-last-name"] = "Please enter your last name";
  // The email is only the account's login name, so its format isn't checked.
  if (isBlank(input.email)) errors["register-email"] = "Please enter your email";
  const password = typeof input.password === "string" ? input.password : "";
  if (!password) errors["register-password"] = "Please enter a password";
  else if (password.length < PASSWORD_MIN_LENGTH)
    errors["register-password"] = `Password must be at least ${PASSWORD_MIN_LENGTH} characters`;
  else if (password.length > PASSWORD_MAX_LENGTH)
    errors["register-password"] = `Password must be at most ${PASSWORD_MAX_LENGTH} characters`;
  return errors;
}

export interface LoginInput {
  email?: string;
  password?: string;
}

export function validateLogin(input: LoginInput): FieldErrors {
  const errors: FieldErrors = {};
  if (isBlank(input.email)) errors["login-email"] = "Please enter your email";
  if (typeof input.password !== "string" || input.password === "") errors["login-password"] = "Please enter your password";
  return errors;
}
