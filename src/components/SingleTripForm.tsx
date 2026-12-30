"use client";

import { useState } from "react";
import CountryAutocomplete from "./CountryAutocomplete";
import Field from "./Field";
import FormFooter from "./FormFooter";
import TravellerAges from "./TravellerAges";
import { useQuoteSubmit, type QuoteFormProps } from "./useQuoteSubmit";
import type { Country } from "@/lib/types";

export default function SingleTripForm({ onSubmitted }: QuoteFormProps) {
  const [destination, setDestination] = useState<Country | null>(null);
  const [departing, setDeparting] = useState("");
  const [returning, setReturning] = useState("");
  const [ages, setAges] = useState([""]);
  const { errors, submitting, submit, promo } = useQuoteSubmit(onSubmitted);

  return (
    <form
      id="single-trip-form"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        submit({
          tripType: "single",
          destination: destination?.name,
          departDate: departing,
          returnDate: returning,
          ages,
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
        <Field id="returning" label="Returning" error={errors.returning}>
          {(p) => (
            <input
              {...p}
              type="date"
              min={departing || undefined}
              value={returning}
              onChange={(e) => setReturning(e.target.value)}
            />
          )}
        </Field>
        <TravellerAges ages={ages} onChange={setAges} errors={errors} />
      </div>
      <FormFooter errors={errors} submitting={submitting} promo={promo} />
    </form>
  );
}
