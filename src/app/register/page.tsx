import { Suspense } from "react";
import { redirect } from "next/navigation";
import RegisterForm from "@/components/RegisterForm";
import { getCurrentUser } from "@/lib/auth";

export default function RegisterPage() {
  return (
    <>
      <h1>Create an account</h1>
      <p className="lead">Quotes you start or save while logged in are kept in your account.</p>
      <Suspense fallback={null}>
        <LoggedOutOnly>
          <RegisterForm />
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
