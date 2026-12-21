"use client";

import { useState } from "react";

export default function LogoutButton() {
  const [pending, setPending] = useState(false);

  async function logout() {
    setPending(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } finally {
      // A full page load, not a client navigation: Next keeps recent pages alive in the background,
      // and none of the logged-out user's pages (like their quotes) should survive logging out.
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- the full reload is the point
      window.location.assign("/");
    }
  }

  return (
    <button id="nav-logout" type="button" className="link-button" onClick={logout} disabled={pending}>
      {pending ? "Logging out…" : "Log out"}
    </button>
  );
}
