"use server"

import { requireAuth } from "@/lib/auth"
import { addMember, AccountError, resetMemberPassword } from "@/lib/accounts"
import { redirect } from "next/navigation"
import { prisma } from "@/lib/prisma"
import { revalidatePath } from "next/cache"

export async function updateOrgSettings(formData: FormData) {
  const auth = await requireAuth()
  if (auth.role !== "admin") throw new Error("Only an administrator may update organisation settings.")

  const name = String(formData.get("name") || "")
  const baseCurrency = String(formData.get("baseCurrency") || "GBP").toUpperCase()
  const riskAppetite = String(formData.get("riskAppetite") || "medium")

  await prisma.organisation.update({
    where: { id: auth.organisation.id },
    data: { name, baseCurrency, riskAppetite },
  })

  await prisma.auditEvent.create({
    data: {
      organisationId: auth.organisation.id,
      userId: auth.user.id,
      action: "UPDATE_ORG_SETTINGS",
      entityType: "organisation",
      entityId: auth.organisation.id,
      details: { name, baseCurrency, riskAppetite },
    },
  })

  revalidatePath("/settings")
  revalidatePath("/dashboard")
}

/** Runs an account operation for an administrator and reports the outcome on the settings page. */
async function accountAction(run: (actor: { organisationId: string; userId: string }) => Promise<string>) {
  const auth = await requireAuth()
  if (auth.role !== "admin") throw new Error("Only an administrator may manage members.")
  let query: string
  try {
    query = `notice=${encodeURIComponent(await run({ organisationId: auth.organisation.id, userId: auth.user.id }))}`
  } catch (e) {
    if (!(e instanceof AccountError)) throw e
    query = `error=${encodeURIComponent(e.message)}`
  }
  revalidatePath("/settings")
  redirect(`/settings?${query}`)
}

export async function addMemberAction(formData: FormData) {
  await accountAction(async (actor) => {
    await addMember(actor, Object.fromEntries(formData))
    return "Member added. Share the temporary password securely; they must replace it at first sign-in."
  })
}

export async function setTemporaryPasswordAction(userId: string, formData: FormData) {
  await accountAction(async (actor) => {
    await resetMemberPassword(actor, userId, String(formData.get("password") || ""))
    return "Temporary password set. The member has been signed out."
  })
}
