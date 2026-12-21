"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import Field from "./Field";
import { safeNextPath } from "@/lib/next-path";
import { validateLogin } from "@/lib/validation";
import type { FieldErrors } from "@/lib/types";

export default function LoginForm() {
  const router = useRouter();
  const next = safeNextPath(useSearchParams().get("next"));
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [submitting, setSubmitting] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const clientErrors = validateLogin({ email, password });
    setErrors(clientErrors);
    if (Object.keys(clientErrors).length > 0) return;

    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      if (!res.ok) {
        const body = await res.json();
        setErrors(body.errors ?? { form: body.error ?? "Something went wrong. Please try again." });
        setSubmitting(false);
        return;
      }
      // Next keeps this page alive, hidden, after navigating away, so don't leave the password in it.
      setPassword("");
      router.replace(next);
      router.refresh();
    } catch {
      setErrors({ form: "Something went wrong. Please try again." });
      setSubmitting(false);
    }
  }

  return (
    <form id="login-form" className="card narrow" noValidate onSubmit={onSubmit}>
      <div className="form-stack">
        <Field id="login-email" label="Email" error={errors["login-email"]}>
          {(p) => (
            <input {...p} type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          )}
        </Field>
        <Field id="login-password" label="Password" error={errors["login-password"]}>
          {(p) => (
            <input
              {...p}
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          )}
        </Field>
      </div>
      {errors.form && (
        <p id="login-error" className="form-error" role="alert">
          {errors.form}
        </p>
      )}
      <button id="login-submit" type="submit" className="button" disabled={submitting}>
        {submitting ? "Logging in…" : "Log in"}
      </button>
      <p className="form-note">
        New to FakeJet?{" "}
        <Link href={next === "/account" ? "/register" : `/register?next=${encodeURIComponent(next)}`} id="register-link">
          Create an account
        </Link>
      </p>
    </form>
  );
}
