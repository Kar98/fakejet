import { Suspense } from "react";
import { redirect } from "next/navigation";
import LoginForm from "@/components/LoginForm";
import { getCurrentUser } from "@/lib/auth";

export default function LoginPage() {
  return (
    <>
      <h1>Log in</h1>
      <p className="lead">Log in to see your quotes.</p>
      <Suspense fallback={null}>
        <LoggedOutOnly>
          <LoginForm />
        </LoggedOutOnly>
      </Suspense>
    </>
  );
}

/** Someone already logged in goes straight to their quotes. */
async function LoggedOutOnly({ children }: { children: React.ReactNode }) {
  if (await getCurrentUser()) redirect("/account");
  return children;
}
