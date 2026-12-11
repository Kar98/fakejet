# FakeJet Travel Insurance (local test site)

A mock Australian travel insurance quote site, used as the system under test for a Playwright
framework. It runs locally only, and prices and benefits are placeholders.

Stack: Next.js 16 (App Router, TypeScript), SQLite via Node's built-in `node:sqlite` (Node 22.13+).

## Run

```bash
npm install
npm run dev        # http://localhost:3100
```

Other scripts: `npm run build`, `npm start` (production, port 3100), `npm run lint`, `npm run typecheck`.

## Database

- The database file is `data/fakejet.db`. It is git-ignored and created on first request, along with the schema and the country seed data.
- To reset all state, stop the server and delete the `data/` folder.

## Pages

| Route | Purpose |
| --- | --- |
| `/` | Landing page. A trip type radio group (Single Trip / Annual Multitrip / Inbound) and the matching form. |
| `/plan-options?quote=<id>` | The quote: trip summary, excess selector, plans with prices, benefits table, save quote. |
| `/retrieve-quote` | Load a saved quote by reference and email. |

## API

| Method & path | Body | Response |
| --- | --- | --- |
| `GET /api/countries?q=ja&exclude=AU` | – | `[{code, name, region}]`, up to 8 matches. Prefix matches come first. |
| `POST /api/quotes` | single: `{tripType:"single", destinationCode, departDate, returnDate, age}`<br>annual: `{tripType:"annual", destinationCode, departDate, maxTripDays, age}`<br>inbound: `{tripType:"inbound", departDate, returnDate, age}` (the destination is always Australia)<br>All trip types also accept an optional `promoCode`. It must be a valid code (any case), or the request gets a `promo-code` error. It's stored in upper case. | `201 {id}` |
| `GET /api/quotes/:id` | – | Quote, `plans[].prices` (cents keyed by excess, after any promo discount), `promoCode`, `promoDiscountPercent`, `benefits`, `excessOptions`, `saved` |
| `POST /api/quotes/:id/save` | `{planCode, excess, firstName, lastName, email}` | `{reference}` (e.g. `FJ-123456`). Saving again returns the same reference. |
| `POST /api/quotes/retrieve` | `{reference, email}` | `{id}`, or `404` |

- Dates use the format `YYYY-MM-DD`.
- Validation errors return `400 {"errors": {"<field-id>": "message"}}`.
- An unknown quote returns `404`.
- Validation is deliberately basic: required fields, age 0–99 as a whole number, end date not before start date, and a known country that isn't Australia.

## Element ids (for Playwright)

Elements use plain `id` attributes. There are deliberately no `data-testid` attributes.

- **Header:** `site-logo`, `nav-retrieve-quote`
- **Landing:**
  - Trip type: `trip-type` (fieldset), `trip-type-single`, `trip-type-annual`, `trip-type-inbound`
  - Single Trip: `destination`, `destination-listbox`, `destination-option-<CODE>` (e.g. `destination-option-JP`), `departing`, `returning`, `traveller-age`
  - Annual Multitrip: `destination`, `destination-listbox`, `destination-option-<CODE>`, `departing`, `max-trip-days`, `traveller-age`
  - Inbound: `destination` (disabled, always "Australia inbound"), `departing`, `returning`, `traveller-age`
  - Submit: `show-quote` (labelled "Get my quote"). Field errors: `<field-id>-error`. Form-level error: `form-error`.
  - Promo code: `add-promo-code` (button). Clicking it replaces the button with the `promo-code` input. Error: `promo-code-error`.
  - Only the selected trip type's form is on the page, so shared ids like `destination`, `departing`, `traveller-age` and `show-quote` stay unique.
- **Plan options:**
  - States: `quote-loading`, `quote-not-found`
  - Trip summary: `trip-summary`, `summary-trip-type`, `summary-destination`, `summary-max-trip-days`, `summary-dates`, `summary-age`, `summary-promo-code` and `summary-promo-discount` (e.g. "10% off"), shown only when a promo code was entered
  - Excess selector: `excess`
  - Plans: `plan-<code>`, `plan-<code>-name`, `plan-<code>-price`, `plan-<code>-select` (`aria-pressed="true"` when selected). The codes are `comprehensive`, `essentials` and `basic`. Inbound has no `basic` plan.
  - Benefits: `benefits-table`, `benefit-<key>`, `benefit-<key>-<plan>`
  - Save quote: `save-quote` (or `plan-error` if no plan is selected), `save-quote-form`, `first-name`, `last-name`, `email`, `save-quote-submit`, `save-quote-cancel`, `save-form-error`
  - After saving: `saved-quote`, `save-success`, `quote-reference`, `saved-plan`, `saved-excess`, `saved-price`
  - `start-again`
- **Retrieve:** `retrieve-reference`, `retrieve-email`, `retrieve-submit`, `retrieve-error`, plus `<field-id>-error`

## Editing placeholders

- Prices, plans, excess options and promo codes: `src/lib/pricing.ts`
- Benefit limits: `src/lib/benefits.ts`
- Country list (seeded on first run, so delete `data/` after editing): `src/lib/countries.ts`
- Annual Multitrip and Inbound fields are best guesses: `src/components/AnnualForm.tsx`, `src/components/InboundForm.tsx`
