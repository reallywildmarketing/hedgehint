/** Role checks from the PRD permission matrix. Viewers are read-only. */
export const MEMBER_ROLES = ["admin", "manager", "officer", "viewer"] as const
export type MemberRole = (typeof MEMBER_ROLES)[number]
export const ROLE_LABELS: Record<MemberRole, string> = {
  admin: "Administrator",
  manager: "Finance manager",
  officer: "Finance officer",
  viewer: "Viewer",
}
export const canWrite = (role: string) => role === "admin" || role === "manager" || role === "officer"
export const canApprove = (role: string) => role === "admin" || role === "manager"
export function assertAllowed(allowed: boolean, message = "You do not have permission to do that.") {
  if (!allowed) throw new Error(message)
}
