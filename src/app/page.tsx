import Link from "next/link";
import { Logo } from "@/components/logo";
import "./landing.css";

const features = [
  {
    "title": "Payments by currency",
    "text": "Upload CSV files and see how much of each currency is due, week by week."
  },
  {
    "title": "Rate sensitivity",
    "text": "See how a move in a rate changes what your open payables cost."
  },
  {
    "title": "Rate records",
    "text": "Keep the history of rates you record, and see when they have gone stale."
  },
  {
    "title": "Purchase approvals",
    "text": "The person who requests a purchase can never approve it."
  },
  {
    "title": "Bought against market",
    "text": "Compare the rate achieved with the market rate on each purchase."
  },
  {
    "title": "Alerts and audit trail",
    "text": "Set target or risk levels and keep a record of every consequential action."
  }
];

const steps = [
  {
    "title": "Import",
    "text": "Load purchase orders and invoices."
  },
  {
    "title": "Review",
    "text": "Check exposure by currency and due week."
  },
  {
    "title": "Request",
    "text": "Propose how much to buy, and why."
  },
  {
    "title": "Approve",
    "text": "A colleague approves, then the purchase is recorded."
  }
];

export default function LandingPage() {
  return (
    <div className="lp">
      <header className="lp-head">
        <div className="lp-wrap">
          <Link href="/" className="lp-brand" aria-label="HedgeHint home"><Logo /></Link>
          <nav className="lp-actions" aria-label="Account">
            <Link href="/sign-in" className="lp-btn lp-secondary">Sign In</Link>
            <Link href="/sign-up" className="lp-btn lp-primary">Sign Up</Link>
          </nav>
        </div>
      </header>

      <main>
        <section className="lp-hero">
          <div className="lp-art" aria-hidden="true"><span /><span /><span /></div>
          <div className="lp-wrap lp-hero-inner">
            <p className="lp-kicker">Foreign-exchange exposure for importers</p>
            <h1>See what you owe abroad. <span>Decide when to buy currency, with a second pair of eyes.</span></h1>
            <p className="lp-sub">Import purchase orders and supplier invoices, record exchange rates, and run every currency purchase through approval.</p>
            <div className="lp-actions">
              <Link href="/sign-up" className="lp-btn lp-primary">Sign Up</Link>
              <Link href="/sign-in" className="lp-btn lp-secondary">Sign In</Link>
            </div>
          </div>
        </section>

        <section className="lp-section lp-features">
          <div className="lp-wrap">
            <h2 className="lp-h2">Exposure, advice and approval in one record</h2>
            <div className="lp-grid">
              {features.map((f) => (
                <article className="lp-card" key={f.title}>
                  <h3>{f.title}</h3>
                  <p>{f.text}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="lp-section lp-how">
          <div className="lp-wrap">
            <h2 className="lp-h2">From invoice to approved purchase</h2>
            <ol className="lp-steps">
              {steps.map((s) => (
                <li key={s.title}>
                  <h3>{s.title}</h3>
                  <p>{s.text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="lp-section lp-close">
          <div className="lp-wrap">
            <h2 className="lp-h2">Bring your currency exposure into view</h2>
            <div className="lp-actions">
              <Link href="/sign-up" className="lp-btn lp-primary">Sign Up</Link>
              <Link href="/sign-in" className="lp-btn lp-secondary">Sign In</Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="lp-foot">
        <div className="lp-wrap">HedgeHint records and recommends. It does not execute trades, move money or give regulated financial advice.</div>
      </footer>
    </div>
  );
}
