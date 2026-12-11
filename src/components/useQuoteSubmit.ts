"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { validateQuote } from "@/lib/validation";
import type { FieldErrors, QuoteInput } from "@/lib/types";

export interface PromoCodeState {
  /** Whether the "Add Promo Code" button has been swapped for the input. */
  open: boolean;
  setOpen: (open: boolean) => void;
  code: string;
  setCode: (code: string) => void;
}

/** Props every trip type form takes. */
export interface QuoteFormProps {
  /** Called once the quote is created, just before going to /plan-options. */
  onSubmitted?: () => void;
}

/** Validates on the client, POSTs to /api/quotes (with any promo code), then goes to /plan-options. */
export function useQuoteSubmit(onSubmitted?: () => void) {
  const router = useRouter();
  const [errors, setErrors] = useState<FieldErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [promoOpen, setPromoOpen] = useState(false);
  const [promoCode, setPromoCode] = useState("");
  const promo: PromoCodeState = { open: promoOpen, setOpen: setPromoOpen, code: promoCode, setCode: setPromoCode };

  async function submit(fields: QuoteInput) {
    const input: QuoteInput = { ...fields, promoCode: promoCode.trim() || undefined };
    const clientErrors = validateQuote(input);
    setErrors(clientErrors);
    if (Object.keys(clientErrors).length > 0) return;

    setSubmitting(true);
    try {
      const res = await fetch("/api/quotes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });
      const body = await res.json();
      if (!res.ok) {
        setErrors(body.errors ?? { form: "Something went wrong. Please try again." });
        setSubmitting(false);
        return;
      }
      onSubmitted?.();
      router.push(`/plan-options?quote=${body.id}`);
    } catch {
      setErrors({ form: "Something went wrong. Please try again." });
      setSubmitting(false);
    }
  }

  return { errors, submitting, submit, promo };
}
