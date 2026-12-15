"use server"

import { requireAuth } from "@/lib/auth"
import { assertAllowed, canWrite } from "@/lib/roles"
import { prisma } from "@/lib/prisma"
import { revalidatePath } from "next/cache"

export async function addManualRate(formData: FormData) {
  const auth = await requireAuth()
  assertAllowed(canWrite(auth.role))

  const currencyPair = String(formData.get("currencyPair") || "").toUpperCase()
  const rateNum = Number(formData.get("rate"))

  if (!/^[A-Z]{3}\/[A-Z]{3}$/.test(currencyPair)) {
    throw new Error("Invalid currency pair format (e.g. GBP/USD)")
  }
  if (isNaN(rateNum) || rateNum <= 0) {
    throw new Error("Rate must be a positive number")
  }

  await prisma.exchangeRate.create({
    data: {
      organisationId: auth.organisation.id,
      currencyPair,
      rate: rateNum,
      source: "manual",
      observedAt: new Date(),
    },
  })

  // Write audit event
  await prisma.auditEvent.create({
    data: {
      organisationId: auth.organisation.id,
      userId: auth.user.id,
      action: "CREATE_RATE_MANUAL",
      entityType: "exchange_rate",
      details: { currencyPair, rate: rateNum },
    },
  })

  revalidatePath("/rates")
  revalidatePath("/dashboard")
  revalidatePath("/exposure")
}
