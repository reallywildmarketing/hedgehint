import Link from "next/link"
import { Logo } from "@/components/logo"

/** Shared frame for the sign-up, sign-in and password pages. */
export function AuthFrame({ title, intro, children }: { title: string; intro: string; children: React.ReactNode }) {
  return (
    <main className="auth-page">
      <div className="auth-card">
        <Link href="/" aria-label="HedgeHint home" className="inline-block">
          <Logo />
        </Link>
        <h1 className="auth-title">{title}</h1>
        <p className="auth-intro">{intro}</p>
        {children}
      </div>
    </main>
  )
}
