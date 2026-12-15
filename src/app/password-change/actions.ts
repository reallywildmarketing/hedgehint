"use server"

import { redirect } from "next/navigation"
import { prisma } from "@/lib/prisma"
import { createSession, getAuthSession, hashPassword, setSessionCookie, verifyPassword } from "@/lib/auth"
import { passwordSchema } from "@/lib/accounts"
import { rateLimit } from "@/lib/rate-limit"

export interface PwdChangeResult {
  error?: string
}

export async function changePassword(formData: FormData): Promise<PwdChangeResult> {
  const auth = await getAuthSession()
  if (!auth?.user) return { error: "Sign in first." }
  if (!(await rateLimit(`pwchange:${auth.user.id}`, 8, 15 * 60_000))) return { error: "Too many attempts. Please wait a few minutes." }

  const current = String(formData.get("current") || "")
  const next = passwordSchema.safeParse(String(formData.get("password") || ""))
  if (!next.success) return { error: next.error.issues[0].message }
  if (!auth.user.passwordHash || !(await verifyPassword(current, auth.user.passwordHash))) return { error: "Your current password is incorrect." }
  if (next.data === current) return { error: "Choose a password you are not using now." }

  await prisma.user.update({
    where: { id: auth.user.id },
    data: { passwordHash: await hashPassword(next.data), mustChangePassword: false },
  })
  // createSession ends every other session for this account.
  const session = await createSession(auth.user.id)
  await setSessionCookie(session.sessionToken)
  redirect("/dashboard")
}
