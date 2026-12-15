"use server"

import { requireAuth } from "@/lib/auth"
import { assertAllowed, canWrite } from "@/lib/roles"
import { prisma } from "@/lib/prisma"
import { revalidatePath } from "next/cache"

export async function createRateAlert(formData: FormData) {
  const auth = await requireAuth()
  assertAllowed(canWrite(auth.role))

  const currencyPair = String(formData.get("currencyPair") || "").toUpperCase()
  const thresholdRate = Number(formData.get("thresholdRate"))
  const direction = String(formData.get("direction") || "below") as "above" | "below"

  if (!/^[A-Z]{3}\/[A-Z]{3}$/.test(currencyPair) || isNaN(thresholdRate) || thresholdRate <= 0) {
    throw new Error("Valid currency pair and positive threshold required")
  }

  await prisma.rateAlert.create({
    data: {
      organisationId: auth.organisation.id,
      currencyPair,
      thresholdRate,
      direction,
      createdBy: auth.user.id,
      status: "active",
    },
  })

  await prisma.auditEvent.create({
    data: {
      organisationId: auth.organisation.id,
      userId: auth.user.id,
      action: "CREATE_RATE_ALERT",
      entityType: "rate_alert",
      details: { currencyPair, thresholdRate, direction },
    },
  })

  revalidatePath("/alerts")
  revalidatePath("/dashboard")
}

export async function dismissRateAlert(alertId: string) {
  const auth = await requireAuth()
  assertAllowed(canWrite(auth.role))

  await prisma.rateAlert.updateMany({
    where: { id: alertId, organisationId: auth.organisation.id },
    data: {
      status: "dismissed",
      acknowledgedBy: auth.user.id,
      acknowledgedAt: new Date(),
    },
  })

  revalidatePath("/alerts")
  revalidatePath("/dashboard")
}
