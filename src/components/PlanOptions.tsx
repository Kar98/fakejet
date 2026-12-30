"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import Field from "./Field";
import { formatCents, formatDate, PLAN_NAMES } from "@/lib/pricing";
import { validateSave } from "@/lib/validation";
import type { FieldErrors, PlanCode, QuoteResponse, User } from "@/lib/types";

const TRIP_TYPE_LABELS = { single: "Single Trip", annual: "Annual Multitrip", inbound: "Inbound" };

type LoadResult = { status: "not-found" } | { status: "loaded"; quote: QuoteResponse };

export default function PlanOptions() {
  const quoteId = useSearchParams().get("quote");
  // The result is tagged with the id it was loaded for, so a stale result reads as "loading".
  const [result, setResult] = useState<{ id: string; result: LoadResult } | null>(null);

  useEffect(() => {
    if (!quoteId) return;
    let cancelled = false;
    const done = (r: LoadResult) => !cancelled && setResult({ id: quoteId, result: r });
    (async () => {
      const res = await fetch(`/api/quotes/${encodeURIComponent(quoteId)}`);
      done(res.ok ? { status: "loaded", quote: (await res.json()) as QuoteResponse } : { status: "not-found" });
    })().catch(() => done({ status: "not-found" }));
    return () => {
      cancelled = true;
      // With Cache Components, Next.js hides this page instead of unmounting it. Drop the quote as it's hidden, so
      // coming back to it loads it again rather than showing it as it was, e.g. as a draft after it's been saved.
      setResult(null);
    };
  }, [quoteId]);

  const state: { status: "loading" } | LoadResult = !quoteId
    ? { status: "not-found" }
    : result?.id === quoteId
      ? result.result
      : { status: "loading" };

  if (state.status === "loading") {
    return <p id="quote-loading">Loading your quote…</p>;
  }
  if (state.status === "not-found") {
    return (
      <div id="quote-not-found" className="card">
        <h1>Quote not found</h1>
        <p>We couldn&apos;t find that quote.</p>
        <Link href="/" id="start-again" className="button">
          Start a new quote
        </Link>
      </div>
    );
  }
  return <QuoteView key={state.quote.id} quote={state.quote} />;
}

function QuoteView({ quote }: { quote: QuoteResponse }) {
  const router = useRouter();
  const saved = quote.saved;
  const [excess, setExcess] = useState(saved?.excess ?? quote.defaultExcess);
  const [plan, setPlan] = useState<PlanCode | null>(saved?.planCode ?? null);
  const [showSaveForm, setShowSaveForm] = useState(false);
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [saving, setSaving] = useState(false);
  const [reference, setReference] = useState<string | null>(saved?.reference ?? null);
  const [justSaved, setJustSaved] = useState(false);

  const locked = reference !== null;

  // Logged-in users get their name and email filled in. Anything already typed is kept.
  useEffect(() => {
    if (locked) return;
    let cancelled = false;
    (async () => {
      const res = await fetch("/api/auth/me");
      if (!res.ok || cancelled) return;
      const { user } = (await res.json()) as { user: User | null };
      if (!user || cancelled) return;
      setFirstName((v) => v || user.firstName);
      setLastName((v) => v || user.lastName);
      setEmail((v) => v || user.email);
    })().catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [locked]);

  function openSaveForm() {
    if (!plan) {
      setErrors({ plan: "Please select a plan before saving your quote" });
      return;
    }
    setErrors({});
    setShowSaveForm(true);
  }

  async function onSave(e: React.FormEvent) {
    e.preventDefault();
    const input = { planCode: plan ?? "", excess, firstName, lastName, email };
    const clientErrors = validateSave(input);
    setErrors(clientErrors);
    if (Object.keys(clientErrors).length > 0) return;

    setSaving(true);
    try {
      const res = await fetch(`/api/quotes/${quote.id}/save`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });
      const body = await res.json();
      if (!res.ok) {
        setErrors(body.errors ?? { "save-form": body.error ?? "Something went wrong. Please try again." });
        return;
      }
      setReference(body.reference);
      setJustSaved(true);
      setShowSaveForm(false);
      // "My quotes" may already have been prefetched with this quote as a draft.
      router.refresh();
    } catch {
      setErrors({ "save-form": "Something went wrong. Please try again." });
    } finally {
      setSaving(false);
    }
  }

  const selectedPlan = quote.plans.find((p) => p.code === plan);

  return (
    <>
      <h1>Your plan options</h1>
      <p className="lead">Choose your excess and the plan that suits you.</p>

      <section className="card" id="trip-summary" aria-label="Trip summary">
        <dl className="summary">
          <div>
            <dt>Trip type</dt>
            <dd id="summary-trip-type">{TRIP_TYPE_LABELS[quote.tripType]}</dd>
          </div>
          {quote.destination && (
            <div>
              <dt>Destination</dt>
              <dd id="summary-destination">{quote.destination.name}</dd>
            </div>
          )}
          {quote.maxTripDays && (
            <div>
              <dt>Max days per trip</dt>
              <dd id="summary-max-trip-days">{quote.maxTripDays} days</dd>
            </div>
          )}
          <div>
            <dt>{quote.tripType === "annual" ? "Cover period" : "Travel dates"}</dt>
            <dd id="summary-dates">
              {formatDate(quote.startDate)} – {formatDate(quote.endDate)}
            </dd>
          </div>
          <div>
            <dt>Travellers</dt>
            <dd id="summary-travellers">{quote.ages.length}</dd>
          </div>
          {quote.promoCode && (
            <div>
              <dt>Promo code</dt>
              <dd id="summary-promo-code">
                {quote.promoCode}
                {quote.promoDiscountPercent !== null && (
                  <>
                    {" "}
                    (<span id="summary-promo-discount">{quote.promoDiscountPercent}% off</span>)
                  </>
                )}
              </dd>
            </div>
          )}
        </dl>
      </section>

      <section className="card">
        <div className="excess-row">
          <label htmlFor="excess">Excess</label>
          <select
            id="excess"
            name="excess"
            value={excess}
            disabled={locked}
            onChange={(e) => setExcess(Number(e.target.value))}
          >
            {quote.excessOptions.map((x) => (
              <option key={x} value={x}>
                {formatCents(x * 100)}
              </option>
            ))}
          </select>
        </div>
      </section>

      <section className="plans" aria-label="Plans">
        {quote.plans.map((p) => {
          const isSelected = plan === p.code;
          return (
            <div key={p.code} id={`plan-${p.code}`} className={`plan${isSelected ? " is-selected" : ""}`}>
              <h2 id={`plan-${p.code}-name`}>{p.name}</h2>
              <div className="price" id={`plan-${p.code}-price`}>
                {formatCents(p.prices[String(excess)])}
              </div>
              <button
                id={`plan-${p.code}-select`}
                type="button"
                className={`button secondary${isSelected ? " selected" : ""}`}
                aria-pressed={isSelected}
                disabled={locked}
                onClick={() => {
                  setPlan(p.code);
                  setErrors((e) => ({ ...e, plan: "" }));
                }}
              >
                {isSelected ? "Selected" : `Select ${p.name}`}
              </button>
            </div>
          );
        })}
      </section>

      <section className="card">
        <h2>What&apos;s covered</h2>
        <div className="table-wrap">
          <table id="benefits-table">
            <thead>
              <tr>
                <th scope="col">Benefit</th>
                {quote.plans.map((p) => (
                  <th key={p.code} scope="col">
                    {p.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {quote.benefits.map((b) => (
                <tr key={b.key} id={`benefit-${b.key}`}>
                  <th scope="row">{b.label}</th>
                  {quote.plans.map((p) => (
                    <td key={p.code} id={`benefit-${b.key}-${p.code}`}>
                      {b.limits[p.code]}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="card" aria-label="Save quote">
        {reference ? (
          <div id="saved-quote">
            {justSaved && (
              <p id="save-success" className="success" role="status">
                Your quote has been saved.
              </p>
            )}
            <p>
              Quote reference: <span id="quote-reference" className="reference">{reference}</span>
            </p>
            {selectedPlan && (
              <p>
                <span id="saved-plan">{PLAN_NAMES[selectedPlan.code]}</span> plan with{" "}
                <span id="saved-excess">{formatCents(excess * 100)}</span> excess:{" "}
                <strong id="saved-price">{formatCents(selectedPlan.prices[String(excess)])}</strong>
              </p>
            )}
          </div>
        ) : showSaveForm ? (
          <form id="save-quote-form" noValidate onSubmit={onSave}>
            <h2>Save your quote</h2>
            <p>
              Saving the <strong>{selectedPlan?.name}</strong> plan with a {formatCents(excess * 100)} excess.
            </p>
            <div className="form-grid">
              <Field id="first-name" label="First name" error={errors["first-name"]}>
                {(p) => <input {...p} type="text" value={firstName} onChange={(e) => setFirstName(e.target.value)} />}
              </Field>
              <Field id="last-name" label="Last name" error={errors["last-name"]}>
                {(p) => <input {...p} type="text" value={lastName} onChange={(e) => setLastName(e.target.value)} />}
              </Field>
              <Field id="email" label="Email" error={errors.email}>
                {(p) => <input {...p} type="email" value={email} onChange={(e) => setEmail(e.target.value)} />}
              </Field>
            </div>
            {(errors["save-form"] || errors.plan || errors.excess) && (
              <p id="save-form-error" className="form-error" role="alert">
                {errors["save-form"] || errors.plan || errors.excess}
              </p>
            )}
            <div className="actions">
              <button id="save-quote-submit" type="submit" className="button" disabled={saving}>
                {saving ? "Saving…" : "Save quote"}
              </button>
              <button id="save-quote-cancel" type="button" className="button secondary" onClick={() => setShowSaveForm(false)}>
                Cancel
              </button>
            </div>
          </form>
        ) : (
          <div className="actions">
            <button id="save-quote" type="button" className="button" onClick={openSaveForm}>
              Save quote
            </button>
            {errors.plan && (
              <p id="plan-error" className="error" role="alert">
                {errors.plan}
              </p>
            )}
          </div>
        )}
      </section>

      <Link href="/" id="start-again">
        Start a new quote
      </Link>
    </>
  );
}
