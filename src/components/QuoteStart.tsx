"use client";

import { useLayoutEffect, useRef, useState } from "react";
import SingleTripForm from "./SingleTripForm";
import AnnualForm from "./AnnualForm";
import InboundForm from "./InboundForm";
import type { TripType } from "@/lib/types";

const TRIP_TYPES: { value: TripType; id: string; label: string }[] = [
  { value: "single", id: "trip-type-single", label: "Single Trip" },
  { value: "annual", id: "trip-type-annual", label: "Annual Multitrip" },
  { value: "inbound", id: "trip-type-inbound", label: "Inbound" },
];

export default function QuoteStart() {
  const [tripType, setTripType] = useState<TripType>("single");
  // Changing the key remounts the form, clearing its fields, promo code and "Getting your quote…" state.
  const [formKey, setFormKey] = useState(0);
  const submitted = useRef(false);

  // With Cache Components, Next.js hides this page instead of unmounting it when you go to
  // /plan-options, so its state would still be there on "Start a new quote". Once a quote has
  // been submitted, reset the form as the page is hidden. Unsubmitted drafts are kept.
  useLayoutEffect(() => {
    return () => {
      if (submitted.current) {
        submitted.current = false;
        setTripType("single");
        setFormKey((k) => k + 1);
      }
    };
  }, []);
  const onSubmitted = () => {
    submitted.current = true;
  };

  return (
    <div className="card">
      <fieldset id="trip-type">
        <legend>What type of cover do you need?</legend>
        <div className="radio-group">
          {TRIP_TYPES.map((t) => (
            <label key={t.value} htmlFor={t.id} className="radio-option">
              <input
                id={t.id}
                type="radio"
                name="tripType"
                value={t.value}
                checked={tripType === t.value}
                onChange={() => setTripType(t.value)}
              />
              {t.label}
            </label>
          ))}
        </div>
      </fieldset>
      {/* Only one form is mounted at a time, so shared ids stay unique. */}
      {tripType === "single" && <SingleTripForm key={formKey} onSubmitted={onSubmitted} />}
      {tripType === "annual" && <AnnualForm key={formKey} onSubmitted={onSubmitted} />}
      {tripType === "inbound" && <InboundForm key={formKey} onSubmitted={onSubmitted} />}
    </div>
  );
}
