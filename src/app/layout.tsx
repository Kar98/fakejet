import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import AccountNav from "@/components/AccountNav";
import "./globals.css";

export const metadata: Metadata = {
  title: "FakeJet Travel Insurance",
  description: "Local mock travel insurance site for Playwright testing",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en-AU">
      <body>
        <header className="site-header">
          <div className="container header-inner">
            <Link href="/" id="site-logo" className="logo">
              FakeJet <span>Travel Insurance</span>
            </Link>
            <nav>
              <Link href="/retrieve-quote" id="nav-retrieve-quote">
                Retrieve a quote
              </Link>
              <Suspense fallback={null}>
                <AccountNav />
              </Suspense>
            </nav>
          </div>
        </header>
        <main className="container main">{children}</main>
        <footer className="site-footer">
        </footer>
      </body>
    </html>
  );
}
