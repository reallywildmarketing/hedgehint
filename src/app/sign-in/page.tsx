"use client"

import { Suspense, useState } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import Link from "next/link"
import { AuthFrame } from "@/components/auth-frame"
import { signIn as signInAction } from "./actions"

function SignInForm() {
  const router = useRouter()
  const requested = useSearchParams().get("redirect") || "/dashboard"
  // Only paths inside this site may be followed after signing in.
  const target = requested.startsWith("/") && !requested.startsWith("//") && !requested.includes("\\") ? requested : "/dashboard"
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setLoading(true)
    setError("")
    const formData = new FormData(e.currentTarget)
    const result = await signInAction(String(formData.get("email")), String(formData.get("password")))
    if (result.ok) {
      router.push(result.mustChangePassword ? "/password-change" : target)
      router.refresh()
    } else {
      // Never reveal whether the email exists.
      setError("Invalid email or password.")
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} method="post" className="space-y-4">
      <label className="field">Email address<input name="email" type="email" required autoComplete="username" /></label>
      <label className="field">Password<input name="password" type="password" required autoComplete="current-password" /></label>
      {error && <p role="alert" className="form-error">{error}</p>}
      <button type="submit" disabled={loading} className="btn-primary w-full">Sign In</button>
    </form>
  )
}

export default function SignInPage() {
  return (
    <AuthFrame title="Sign In" intro="Welcome back to HedgeHint.">
      <Suspense>
        <SignInForm />
      </Suspense>
      <p className="auth-alt">Forgotten your password? Ask your organisation administrator for a temporary one.</p>
      <p className="auth-alt">New to HedgeHint? <Link href="/sign-up">Sign Up</Link></p>
    </AuthFrame>
  )
}
