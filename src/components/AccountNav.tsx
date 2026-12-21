import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import LogoutButton from "./LogoutButton";

/** The header's account links. Reads the session, so render it inside <Suspense>. */
export default async function AccountNav() {
  const user = await getCurrentUser();
  if (!user) {
    return (
      <Link href="/login" id="nav-login">
        Log in
      </Link>
    );
  }
  return (
    <>
      <Link href="/account" id="nav-my-quotes">
        My quotes
      </Link>
      <span id="nav-user-name" className="nav-user">
        {user.firstName}
      </span>
      <LogoutButton />
    </>
  );
}
