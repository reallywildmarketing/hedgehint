import { NextResponse, type NextRequest } from "next/server"
import { prisma } from "@/lib/prisma"
import { evaluateAlerts } from "@/domain/alert"

async function handleScheduler(request: NextRequest) {
  const authHeader = request.headers.get("authorization")
  const customHeader = request.headers.get("x-scheduler-secret")
  const expectedSecret = process.env.CRON_SECRET || process.env.SCHEDULER_SECRET

  const bearerToken = authHeader?.startsWith("Bearer ") ? authHeader.slice(7) : null
  const provided = bearerToken || customHeader

  if (!expectedSecret || !provided || provided !== expectedSecret) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const now = new Date()

  // 1. Mark past-due invoices as "overdue"
  const overdueUpdate = await prisma.supplierInvoice.updateMany({
    where: {
      status: "open",
      dueDate: { lt: now },
    },
    data: { status: "overdue" },
  })

  // 2. Evaluate rate alerts across all active organisations
  const activeAlerts = await prisma.rateAlert.findMany({
    where: { status: "active" },
  })

  const latestRates = await prisma.exchangeRate.findMany({
    orderBy: { observedAt: "desc" },
    distinct: ["organisationId", "currencyPair"],
  })

  const domainAlerts = activeAlerts.map((a) => ({
    id: a.id,
    organisationId: a.organisationId,
    currencyPair: a.currencyPair,
    thresholdRate: Number(a.thresholdRate),
    direction: a.direction as "above" | "below",
    status: a.status as "active",
  }))

  // Each organisation's alerts are evaluated against that organisation's rates only.
  const triggered = [...new Set(domainAlerts.map((a) => a.organisationId))].flatMap((organisationId) =>
    evaluateAlerts(
      domainAlerts.filter((a) => a.organisationId === organisationId),
      latestRates
        .filter((r) => r.organisationId === organisationId)
        .map((r) => ({ currencyPair: r.currencyPair, rate: Number(r.rate), observedAt: r.observedAt })),
    ),
  )

  // Update triggered alerts
  for (const t of triggered) {
    await prisma.rateAlert.update({
      where: { id: t.alertId },
      data: { status: "triggered", triggeredAt: now },
    })
  }

  return NextResponse.json({
    success: true,
    timestamp: now.toISOString(),
    invoicesMarkedOverdue: overdueUpdate.count,
    alertsEvaluated: activeAlerts.length,
    alertsTriggered: triggered.length,
  })
}

export async function GET(request: NextRequest) {
  return handleScheduler(request)
}

export async function POST(request: NextRequest) {
  return handleScheduler(request)
}

