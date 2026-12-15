import { prisma } from "./prisma"

/** Counts one attempt in a fixed window and reports whether it is within the limit. Stored in the database. */
export async function rateLimit(key: string, max: number, windowMs: number) {
  const now = new Date()
  const resetAt = new Date(now.getTime() + windowMs)
  await prisma.rateLimit.updateMany({ where: { key, resetAt: { lte: now } }, data: { count: 0, resetAt } })
  const row = await prisma.rateLimit.upsert({ where: { key }, create: { key, count: 1, resetAt }, update: { count: { increment: 1 } } })
  return row.count <= max
}
