"use client";

import { useState } from "react";
import Field from "./Field";
import FormFooter from "./FormFooter";
import { useQuoteSubmit, type QuoteFormProps } from "./useQuoteSubmit";
import { INBOUND_DESTINATION } from "@/lib/pricing";

/** Visitors to Australia. Same fields as Single Trip, but the destination is fixed. */
export default function InboundForm({ onSubmitted }: QuoteFormProps) {
  const [departing, setDeparting] = useState("");
  const [returning, setReturning] = useState("");
  const [age, setAge] = useState("");
  const { errors, submitting, submit, promo } = useQuoteSubmit(onSubmitted);

  return (
    <form
      id="inbound-form"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        submit({ tripType: "inbound", departDate: departing, returnDate: returning, age });
      }}
    >
      <div className="form-grid">
        <Field id="destination" label="Destination">
          {(p) => <input {...p} type="text" value={INBOUND_DESTINATION} disabled readOnly />}
        </Field>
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
        <Field id="traveller-age" label="Age of traveller" error={errors["traveller-age"]}>
          {(p) => <input {...p} type="text" inputMode="numeric" value={age} onChange={(e) => setAge(e.target.value)} />}
        </Field>
      </div>
      <FormFooter errors={errors} submitting={submitting} promo={promo} />
    </form>
  );
}
