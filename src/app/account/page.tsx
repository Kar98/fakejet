import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { listQuotesForUser } from "@/lib/db";
import { formatCents, formatDate, PLAN_NAMES } from "@/lib/pricing";
import { toQuoteSummary } from "@/lib/quote-response";

const TRIP_TYPE_LABELS = { single: "Single Trip", annual: "Annual Multitrip", inbound: "Inbound" };

export default function AccountPage() {
  return (
    <>
      <h1>My quotes</h1>
      <Suspense fallback={<p id="account-loading">Loading your quotes…</p>}>
        <AccountQuotes />
      </Suspense>
    </>
  );
}

async function AccountQuotes() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/account");
  const quotes = listQuotesForUser(user.id).map(toQuoteSummary);

  return (
    <>
      <p className="lead" id="account-welcome">
        Logged in as <strong>{user.firstName} {user.lastName}</strong> ({user.email}).
      </p>
      {quotes.length === 0 ? (
        <div id="no-quotes" className="card">
          <p>You don&apos;t have any quotes yet. Quotes you start or save while logged in will show here.</p>
          <Link href="/" id="get-a-quote" className="button">
            Get a quote
          </Link>
        </div>
      ) : (
        <section className="card" aria-label="Your quotes">
          <div className="table-wrap">
            <table id="quotes-table">
              <thead>
                <tr>
                  <th scope="col">Reference</th>
                  <th scope="col">Trip type</th>
                  <th scope="col">Destination</th>
                  <th scope="col">Dates</th>
                  <th scope="col">Plan</th>
                  <th scope="col">Price</th>
                  <th scope="col">Status</th>
                  <th scope="col">
                    <span className="visually-hidden">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {quotes.map((q) => (
                  <tr key={q.id} id={`quote-${q.id}`} data-reference={q.reference ?? undefined}>
                    <td className="quote-reference">{q.reference ?? "–"}</td>
                    <td className="quote-trip-type">{TRIP_TYPE_LABELS[q.tripType]}</td>
                    <td className="quote-destination">{q.destination ?? "–"}</td>
                    <td className="quote-dates">
                      {formatDate(q.startDate)} – {formatDate(q.endDate)}
                    </td>
                    <td className="quote-plan">
                      {q.planCode ? `${PLAN_NAMES[q.planCode]} (${formatCents((q.excess ?? 0) * 100)} excess)` : "–"}
                    </td>
                    <td className="quote-price">{q.totalPriceCents !== null ? formatCents(q.totalPriceCents) : "–"}</td>
                    <td className="quote-status">
                      <span className={`status status-${q.status}`}>{q.status === "saved" ? "Saved" : "Draft"}</span>
                    </td>
                    <td>
                      <Link href={`/plan-options?quote=${q.id}`} className="quote-view">
                        {q.status === "saved" ? "View" : "Continue"}
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </>
  );
}
