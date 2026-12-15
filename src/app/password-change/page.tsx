"use client"

import { useState } from "react"
import Link from "next/link"
import { AuthFrame } from "@/components/auth-frame"
import { changePassword } from "./actions"

export default function PasswordChangePage() {
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setLoading(true)
    setError("")
    const result = await changePassword(new FormData(e.currentTarget))
    if (result?.error) {
      setError(result.error)
      setLoading(false)
    }
  }

  return (
    <AuthFrame title="Set a new password" intro="Changing your password signs you out everywhere else.">
      <form onSubmit={handleSubmit} method="post" className="space-y-4">
        <label className="field">Current password<input name="current" type="password" required autoComplete="current-password" /></label>
        <label className="field">New password (10+ characters, letters and digits)<input name="password" type="password" required minLength={10} autoComplete="new-password" /></label>
        {error && <p role="alert" className="form-error">{error}</p>}
        <button type="submit" disabled={loading} className="btn-primary w-full">Change password</button>
      </form>
      <p className="auth-alt"><Link href="/dashboard">Back to the dashboard</Link></p>
    </AuthFrame>
  )
}
