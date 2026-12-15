"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { Logo } from "@/components/logo"
import { signOutAction } from "@/app/sign-out/actions"

const PUBLIC = ["/", "/sign-in", "/sign-up", "/password-change"]
const LINKS = [
  ["/dashboard", "Dashboard"], ["/exposure", "Exposure"], ["/rates", "Rates"], ["/requests", "Hedge requests"],
  ["/alerts", "Alerts"], ["/import", "Import"], ["/reports", "Reports"], ["/settings", "Settings"],
] as const

/** Signed-in header and navigation. The landing and auth pages carry their own. */
export function AppHeader({ email, isAdmin }: { email: string; isAdmin: boolean }) {
  const path = usePathname()
  if (PUBLIC.includes(path)) return null
  return (
    <header className="app-header">
      <div className="app-bar">
        <Link href="/dashboard" aria-label="HedgeHint dashboard"><Logo /></Link>
        <div className="flex items-center gap-4">
          <span className="hidden sm:inline text-sm text-slate-600">{email}</span>
          <Link href="/password-change" className="text-sm text-slate-600 hover:underline">Password</Link>
          <form action={signOutAction}><button type="submit" className="text-sm font-medium text-slate-900 hover:underline">Sign out</button></form>
        </div>
      </div>
      <nav className="app-nav" aria-label="Main">
        {LINKS.filter(([href]) => href !== "/settings" || isAdmin).map(([href, label]) => (
          <Link key={href} href={href} aria-current={path === href ? "page" : undefined}>{label}</Link>
        ))}
      </nav>
    </header>
  )
}
