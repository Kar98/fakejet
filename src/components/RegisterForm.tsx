"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import Field from "./Field";
import { safeNextPath } from "@/lib/next-path";
import { PASSWORD_MIN_LENGTH, validateRegister } from "@/lib/validation";
import type { FieldErrors } from "@/lib/types";

export default function RegisterForm() {
  const router = useRouter();
  const next = safeNextPath(useSearchParams().get("next"));
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [submitting, setSubmitting] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const input = { firstName, lastName, email, password };
    const clientErrors = validateRegister(input);
    if (!clientErrors["register-password"] && confirmPassword !== password) {
      clientErrors["register-confirm-password"] = "Passwords don't match";
    }
    setErrors(clientErrors);
    if (Object.keys(clientErrors).length > 0) return;

    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });
      if (!res.ok) {
        const body = await res.json();
        setErrors(body.errors ?? { form: body.error ?? "Something went wrong. Please try again." });
        setSubmitting(false);
        return;
      }
      // Next keeps this page alive, hidden, after navigating away, so don't leave the password in it.
      setPassword("");
      setConfirmPassword("");
      router.replace(next);
      router.refresh();
    } catch {
      setErrors({ form: "Something went wrong. Please try again." });
      setSubmitting(false);
    }
  }

  return (
    <form id="register-form" className="card narrow" noValidate onSubmit={onSubmit}>
      <div className="form-stack">
        <Field id="register-first-name" label="First name" error={errors["register-first-name"]}>
          {(p) => (
            <input
              {...p}
              type="text"
              autoComplete="given-name"
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
            />
          )}
        </Field>
        <Field id="register-last-name" label="Last name" error={errors["register-last-name"]}>
          {(p) => (
            <input
              {...p}
              type="text"
              autoComplete="family-name"
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
            />
          )}
        </Field>
        <Field id="register-email" label="Email" error={errors["register-email"]}>
          {(p) => (
            <input {...p} type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          )}
        </Field>
        <Field id="register-password" label="Password" error={errors["register-password"]}>
          {(p) => (
            <input
              {...p}
              type="password"
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          )}
        </Field>
        <p className="field-hint">At least {PASSWORD_MIN_LENGTH} characters.</p>
        <Field id="register-confirm-password" label="Confirm password" error={errors["register-confirm-password"]}>
          {(p) => (
            <input
              {...p}
              type="password"
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
            />
          )}
        </Field>
      </div>
      {errors.form && (
        <p id="register-error" className="form-error" role="alert">
          {errors.form}
        </p>
      )}
      <button id="register-submit" type="submit" className="button" disabled={submitting}>
        {submitting ? "Creating your account…" : "Create account"}
      </button>
      <p className="form-note">
        Already have an account?{" "}
        <Link href={next === "/account" ? "/login" : `/login?next=${encodeURIComponent(next)}`} id="login-link">
          Log in
        </Link>
      </p>
    </form>
  );
}
