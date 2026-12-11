"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Field from "./Field";
import type { FieldErrors } from "@/lib/types";

export default function RetrieveQuoteForm() {
  const router = useRouter();
  const [reference, setReference] = useState("");
  const [email, setEmail] = useState("");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [submitting, setSubmitting] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const clientErrors: FieldErrors = {};
    if (!reference.trim()) clientErrors["retrieve-reference"] = "Please enter your quote reference";
    if (!email.trim()) clientErrors["retrieve-email"] = "Please enter your email";
    setErrors(clientErrors);
    if (Object.keys(clientErrors).length > 0) return;

    setSubmitting(true);
    try {
      const res = await fetch("/api/quotes/retrieve", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reference, email }),
      });
      const body = await res.json();
      if (!res.ok) {
        setErrors(body.errors ?? { form: body.error ?? "Something went wrong. Please try again." });
        setSubmitting(false);
        return;
      }
      router.push(`/plan-options?quote=${body.id}`);
    } catch {
      setErrors({ form: "Something went wrong. Please try again." });
      setSubmitting(false);
    }
  }

  return (
    <form id="retrieve-quote-form" className="card" noValidate onSubmit={onSubmit}>
      <div className="form-grid">
        <Field id="retrieve-reference" label="Quote reference" error={errors["retrieve-reference"]}>
          {(p) => (
            <input {...p} type="text" placeholder="FJ-123456" value={reference} onChange={(e) => setReference(e.target.value)} />
          )}
        </Field>
        <Field id="retrieve-email" label="Email" error={errors["retrieve-email"]}>
          {(p) => <input {...p} type="email" value={email} onChange={(e) => setEmail(e.target.value)} />}
        </Field>
      </div>
      {errors.form && (
        <p id="retrieve-error" className="form-error" role="alert">
          {errors.form}
        </p>
      )}
      <button id="retrieve-submit" type="submit" className="button" disabled={submitting}>
        {submitting ? "Finding your quote…" : "Retrieve quote"}
      </button>
    </form>
  );
}
