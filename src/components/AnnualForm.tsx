"use client";

import { useState } from "react";
import CountryAutocomplete from "./CountryAutocomplete";
import Field from "./Field";
import FormFooter from "./FormFooter";
import { useQuoteSubmit, type QuoteFormProps } from "./useQuoteSubmit";
import { MAX_TRIP_DAYS_OPTIONS } from "@/lib/pricing";
import type { Country } from "@/lib/types";

/** Best-guess fields; to be refined later. */
export default function AnnualForm({ onSubmitted }: QuoteFormProps) {
  const [destination, setDestination] = useState<Country | null>(null);
  const [departing, setDeparting] = useState("");
  const [maxDays, setMaxDays] = useState("");
  const [age, setAge] = useState("");
  const { errors, submitting, submit, promo } = useQuoteSubmit(onSubmitted);

  return (
    <form
      id="annual-multitrip-form"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        submit({
          tripType: "annual",
          destinationCode: destination?.code,
          departDate: departing,
          maxTripDays: maxDays,
          age,
        });
      }}
    >
      <div className="form-grid">
        <CountryAutocomplete
          id="destination"
          label="Destination"
          placeholder="Where are you going?"
          value={destination}
          onChange={setDestination}
          error={errors.destination}
        />
        <Field id="departing" label="Departing" error={errors.departing}>
          {(p) => <input {...p} type="date" value={departing} onChange={(e) => setDeparting(e.target.value)} />}
        </Field>
        <Field id="max-trip-days" label="Max days per trip" error={errors["max-trip-days"]}>
          {(p) => (
            <select {...p} value={maxDays} onChange={(e) => setMaxDays(e.target.value)}>
              <option value="">Select</option>
              {MAX_TRIP_DAYS_OPTIONS.map((d) => (
                <option key={d} value={d}>
                  {d} days
                </option>
              ))}
            </select>
          )}
        </Field>
        <Field id="traveller-age" label="Age of traveller" error={errors["traveller-age"]}>
          {(p) => <input {...p} type="text" inputMode="numeric" value={age} onChange={(e) => setAge(e.target.value)} />}
        </Field>
      </div>
      <FormFooter errors={errors} submitting={submitting} promo={promo} />
    </form>
  );
}
