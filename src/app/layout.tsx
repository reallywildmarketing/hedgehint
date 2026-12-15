import type { Metadata } from "next"
import { Inter, Inter_Tight } from "next/font/google"
import { getAuthSession } from "@/lib/auth"
import { AppHeader } from "@/components/app-header"
import "./globals.css"

const body = Inter({ subsets: ["latin"], variable: "--font-body" })
const display = Inter_Tight({ subsets: ["latin"], variable: "--font-display" })

export const dynamic = "force-dynamic"

export const metadata: Metadata = {
  title: "HedgeHint — FX exposure autopilot for importers",
  description:
    "Manage exchange-rate risk on supplier payments. Exposure, rates, hedging recommendations and approvals in one place.",
}

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const auth = await getAuthSession()

  return (
    <html lang="en" className={`${body.variable} ${display.variable}`}>
      <body className="flex flex-col antialiased min-h-screen">
        {auth && <AppHeader email={auth.user.email ?? ""} isAdmin={auth.membership?.role === "admin"} />}
        {children}
      </body>
    </html>
  )
}
