"use server"

import { prisma } from "@/lib/prisma"
import { verifyPassword, createSession, setSessionCookie } from "@/lib/auth"
import { rateLimit } from "@/lib/rate-limit"

export interface SignInResult {
  ok: boolean
  mustChangePassword?: boolean
}

// A real hash of a random string, so unknown emails take as long to reject as wrong passwords.
const DUMMY_HASH = "$2a$12$CwTycUXWue0Thq9StjUM0uJ8.2m1F1Qn6s3sVQY8G2bZtZy6Y5cbK"

export async function signIn(rawEmail: string, password: string): Promise<SignInResult> {
  const email = String(rawEmail || "").trim().toLowerCase()
  if (!(await rateLimit(`login:${email}`, 8, 15 * 60_000))) return { ok: false }

  // Look up the user generically; never reveal whether the email exists.
  const user =
    (await prisma.user.findUnique({ where: { email }, include: { members: true } })) ??
    (await prisma.user.findFirst({ where: { email: { equals: email, mode: "insensitive" } }, include: { members: true } }))

  const valid = await verifyPassword(String(password || ""), user?.passwordHash ?? DUMMY_HASH)
  if (!user || !valid || user.role === "pending" || user.members.length === 0) return { ok: false }

  const session = await createSession(user.id)
  await setSessionCookie(session.sessionToken)
  return { ok: true, mustChangePassword: user.mustChangePassword }
}
