/** Account rules. Plain server functions (not server actions): callers check permissions first. */
import { z } from "zod"
import { prisma } from "./prisma"
import { hashPassword } from "./auth"
import { MEMBER_ROLES } from "./roles"

/** A rejected account operation, with a message that is safe to show. */
export class AccountError extends Error {}

export const EMAIL_TAKEN = "We could not create an account with these details. If you already have an account, sign in instead."

export const passwordSchema = z
  .string()
  .min(10, "Use at least 10 characters")
  .max(128)
  .refine((p) => /[A-Za-z]/.test(p) && /\d/.test(p), "Use letters and digits")
const emailSchema = z.string().trim().toLowerCase().email("Enter a valid email")
const nameSchema = z.string().trim().min(2, "Enter your name").max(100)

function parse<T>(schema: z.ZodType<T>, input: unknown): T {
  const result = schema.safeParse(input)
  if (!result.success) throw new AccountError(result.error.issues[0].message)
  return result.data
}

const signUpSchema = z
  .object({
    name: nameSchema,
    organisation: z.string().trim().min(2, "Enter your organisation name").max(120),
    email: emailSchema,
    password: passwordSchema,
    confirm: z.string(),
  })
  .refine((v) => v.password === v.confirm, { message: "Passwords do not match" })

/**
 * Public sign-up. Creates a new organisation that only this person belongs to, with them as its administrator.
 * It never joins an existing organisation and never changes an account that can already sign in. An old
 * unapproved access request (which never had access to anything) is taken over by the new sign-up.
 */
export async function signUpAccount(input: unknown) {
  const d = parse(signUpSchema, input)
  const passwordHash = await hashPassword(d.password) // hashed before the lookup so timing does not reveal existing accounts
  try {
    return await prisma.$transaction(async (tx) => {
      const existing = await tx.user.findUnique({ where: { email: d.email }, include: { members: true } })
      if (existing && !(existing.role === "pending" && existing.members.length === 0)) throw new AccountError(EMAIL_TAKEN)
      const data = { name: d.name, passwordHash, role: "admin", mustChangePassword: false }
      const user = existing
        ? await tx.user.update({ where: { id: existing.id }, data })
        : await tx.user.create({ data: { email: d.email, ...data } })
      const organisation = await tx.organisation.create({ data: { name: d.organisation, baseCurrency: "GBP", createdBy: user.id } })
      await tx.organisationMember.create({ data: { organisationId: organisation.id, userId: user.id, role: "admin" } })
      await tx.auditEvent.create({
        data: { organisationId: organisation.id, userId: user.id, action: "ACCOUNT_SIGN_UP", entityType: "user", entityId: user.id },
      })
      return { user, organisation }
    })
  } catch (e) {
    if ((e as { code?: string }).code === "P2002") throw new AccountError(EMAIL_TAKEN)
    throw e
  }
}

type Actor = { organisationId: string; userId: string }

const memberSchema = z.object({ name: nameSchema, email: emailSchema, password: passwordSchema, role: z.enum(MEMBER_ROLES) })

/** An administrator adds a colleague to their own organisation with a temporary password. */
export async function addMember(actor: Actor, input: unknown) {
  const d = parse(memberSchema, input)
  const unavailable = "That email address cannot be added. Ask your colleague to use a different one."
  if (await prisma.user.findUnique({ where: { email: d.email } })) throw new AccountError(unavailable)
  const passwordHash = await hashPassword(d.password)
  try {
    return await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({ data: { email: d.email, name: d.name, passwordHash, role: d.role, mustChangePassword: true } })
      await tx.organisationMember.create({ data: { organisationId: actor.organisationId, userId: user.id, role: d.role, invitedBy: actor.userId } })
      await tx.auditEvent.create({
        data: { organisationId: actor.organisationId, userId: actor.userId, action: "ADD_MEMBER", entityType: "user", entityId: user.id, details: { role: d.role } },
      })
      return user
    })
  } catch (e) {
    if ((e as { code?: string }).code === "P2002") throw new AccountError(unavailable)
    throw e
  }
}

/** Resets a colleague's password. Only for members of the administrator's own organisation. */
export async function resetMemberPassword(actor: Actor, userId: string, temporaryPassword: string) {
  const password = parse(passwordSchema, temporaryPassword)
  if (userId === actor.userId) throw new AccountError("Use the password page to change your own password.")
  const memberships = await prisma.organisationMember.findMany({ where: { userId } })
  if (!memberships.some((m) => m.organisationId === actor.organisationId)) throw new AccountError("User not found.")
  if (memberships.some((m) => m.organisationId !== actor.organisationId))
    throw new AccountError("This account also belongs to another organisation, so it cannot be reset here.")
  const passwordHash = await hashPassword(password)
  await prisma.$transaction([
    prisma.user.update({ where: { id: userId }, data: { passwordHash, mustChangePassword: true } }),
    prisma.session.deleteMany({ where: { userId } }),
    prisma.auditEvent.create({
      data: { organisationId: actor.organisationId, userId: actor.userId, action: "SET_TEMPORARY_PASSWORD", entityType: "user", entityId: userId },
    }),
  ])
}
