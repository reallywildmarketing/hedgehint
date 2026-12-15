import { describe, it, expect, afterAll } from "vitest"

const url = process.env.TEST_DATABASE_URL || "postgres://hedgehint:hedgehint@localhost:5433/hedgehint_test?sslmode=disable"
if (!url.includes("test")) throw new Error("Safety check failed: integration tests must only run on a test database!")
process.env.DATABASE_URL = url

const { prisma } = await import("../src/lib/prisma")
const { signUpAccount, addMember, resetMemberPassword } = await import("../src/lib/accounts")

const input = (who: string) => {
  const email = `${who}_${crypto.randomUUID()}@test.local`
  return { name: who, organisation: "Same Name Ltd", email, password: "Str0ngPassw0rd", confirm: "Str0ngPassw0rd" }
}

describe("Open sign-up and account isolation", () => {
  afterAll(async () => {
    await prisma.$disconnect()
  })

  it("gives each sign-up its own organisation, as its administrator", async () => {
    const one = await signUpAccount(input("one"))
    const two = await signUpAccount(input("two"))
    expect(one.organisation.id).not.toBe(two.organisation.id)
    const memberships = await prisma.organisationMember.findMany({ where: { userId: one.user.id } })
    expect(memberships.map((m) => [m.organisationId, m.role])).toEqual([[one.organisation.id, "admin"]])
  })

  it("never changes an existing account", async () => {
    const first = input("keep")
    const created = await signUpAccount(first)
    await expect(signUpAccount({ ...first, name: "Impostor", email: first.email.toUpperCase() })).rejects.toThrow(/already have an account/)
    const after = await prisma.user.findUniqueOrThrow({ where: { id: created.user.id } })
    expect(after.passwordHash).toBe(created.user.passwordHash)
  })

  it("does not let an administrator reset an account in another organisation", async () => {
    const mine = await signUpAccount(input("mine"))
    const theirs = await signUpAccount(input("theirs"))
    const actor = { organisationId: mine.organisation.id, userId: mine.user.id }
    await expect(resetMemberPassword(actor, theirs.user.id, "Temp0raryPass")).rejects.toThrow(/not found/i)
    const after = await prisma.user.findUniqueOrThrow({ where: { id: theirs.user.id } })
    expect(after.passwordHash).toBe(theirs.user.passwordHash)
  })

  it("lets an administrator add and reset a member of their own organisation", async () => {
    const mine = await signUpAccount(input("boss"))
    const actor = { organisationId: mine.organisation.id, userId: mine.user.id }
    const colleague = input("colleague")
    const member = await addMember(actor, { name: "Col League", email: colleague.email, password: "Temp0raryPass", role: "manager" })
    expect(member.mustChangePassword).toBe(true)
    await resetMemberPassword(actor, member.id, "An0therTempPass")
    await expect(addMember(actor, { name: "Again", email: colleague.email, password: "Temp0raryPass", role: "viewer" })).rejects.toThrow(/cannot be added/)
  })
})
