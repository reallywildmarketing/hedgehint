"use client"

import { useState } from "react"
import Link from "next/link"
import { AuthFrame } from "@/components/auth-frame"
import { signUp } from "./actions"

export default function SignUpPage() {
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setLoading(true)
    setError("")
    const result = await signUp(new FormData(e.currentTarget))
    // On success the action redirects to the dashboard and returns nothing.
    if (result?.error) {
      setError(result.error)
      setLoading(false)
    }
  }

  return (
    <AuthFrame title="Sign Up" intro="Create your own workspace. You can add colleagues once you are in.">
      <form onSubmit={handleSubmit} method="post" className="space-y-4">
        <label className="field">Full name<input name="name" required autoComplete="name" /></label>
        <label className="field">Organisation name<input name="organisation" required autoComplete="organization" /></label>
        <label className="field">Work email<input name="email" type="email" required autoComplete="email" /></label>
        <label className="field">Password (10+ characters, letters and digits)<input name="password" type="password" required minLength={10} autoComplete="new-password" /></label>
        <label className="field">Confirm password<input name="confirm" type="password" required autoComplete="new-password" /></label>
        {error && <p role="alert" className="form-error">{error}</p>}
        <button type="submit" disabled={loading} className="btn-primary w-full">Sign Up</button>
      </form>
      <p className="auth-alt">Already have an account? <Link href="/sign-in">Sign In</Link></p>
    </AuthFrame>
  )
}
