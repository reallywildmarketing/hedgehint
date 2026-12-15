"use server"

import { headers } from "next/headers"
import { redirect } from "next/navigation"
import { createSession, setSessionCookie } from "@/lib/auth"
import { AccountError, signUpAccount } from "@/lib/accounts"
import { rateLimit } from "@/lib/rate-limit"

export interface SignUpResult {
  error?: string
}

/** Creates the account and its workspace, signs the person in and opens the dashboard. */
export async function signUp(formData: FormData): Promise<SignUpResult> {
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local"
  if (!(await rateLimit(`signup:${ip}`, 10, 60 * 60_000))) return { error: "Too many attempts. Please try again later." }
  try {
    const { user } = await signUpAccount(Object.fromEntries(formData))
    const session = await createSession(user.id)
    await setSessionCookie(session.sessionToken)
  } catch (e) {
    if (e instanceof AccountError) return { error: e.message }
    throw e
  }
  redirect("/dashboard")
}
