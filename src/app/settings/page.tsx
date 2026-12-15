import { requireAuth } from "@/lib/auth"
import { MEMBER_ROLES, ROLE_LABELS, type MemberRole } from "@/lib/roles"
import { redirect } from "next/navigation"
import { prisma } from "@/lib/prisma"
import { addMemberAction, setTemporaryPasswordAction, updateOrgSettings } from "./actions"

export default async function SettingsPage({ searchParams }: { searchParams: Promise<{ notice?: string; error?: string }> }) {
  const auth = await requireAuth()
  if (auth.role !== "admin") redirect("/dashboard")
  const { notice, error } = await searchParams

  const org = auth.organisation

  const [members, auditEvents] = await Promise.all([
    prisma.organisationMember.findMany({
      where: { organisationId: org.id },
      include: { user: true },
    }),
    prisma.auditEvent.findMany({
      where: { organisationId: org.id },
      orderBy: { createdAt: "desc" },
      take: 20,
      include: { auditActor: true },
    }),
  ])

  return (
    <main className="app-main space-y-6 pt-6">
      <div className="border-b border-slate-200 pb-4">
        <h1 className="text-2xl font-serif font-bold text-slate-900">Settings & Administration</h1>
        <p className="text-xs text-slate-500">Configure parameters, manage members, and inspect the audit trail.</p>
      </div>

      {notice && <p role="status" className="rounded border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800">{notice}</p>}
      {error && <p role="alert" className="rounded border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">{error}</p>}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-3">
          <h2 className="text-sm font-serif font-bold text-slate-900">Organisation Parameters</h2>
          <form action={updateOrgSettings} className="space-y-3 text-xs">
            <div>
              <label className="block text-slate-600 mb-1 font-semibold">Name</label>
              <input name="name" defaultValue={org.name} required className="w-full border rounded p-1.5" />
            </div>
            <div>
              <label className="block text-slate-600 mb-1 font-semibold">Base Currency</label>
              <input name="baseCurrency" defaultValue={org.baseCurrency} required className="w-full font-mono uppercase border rounded p-1.5" />
            </div>
            <div>
              <label className="block text-slate-600 mb-1 font-semibold">Risk Appetite</label>
              <select name="riskAppetite" defaultValue={org.riskAppetite} className="w-full border rounded p-1.5 bg-white">
                <option value="low">Low (Conservative)</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </div>
            <button type="submit" className="rounded bg-slate-900 text-white font-medium py-1.5 px-4">Save</button>
          </form>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-3">
          <h2 className="text-sm font-serif font-bold text-slate-900">Add a team member</h2>
          <form action={addMemberAction} className="space-y-3 text-xs">
            <input name="name" required placeholder="Full name" aria-label="Full name" className="w-full border rounded p-1.5" />
            <input name="email" type="email" required placeholder="Work email" aria-label="Work email" className="w-full border rounded p-1.5" />
            <input name="password" type="password" required minLength={10} autoComplete="new-password" placeholder="Temporary password (10+ characters)" aria-label="Temporary password" className="w-full border rounded p-1.5" />
            <select name="role" defaultValue="officer" aria-label="Role" className="w-full border rounded p-1.5 bg-white">
              {MEMBER_ROLES.map((r) => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}
            </select>
            <button type="submit" className="rounded bg-slate-900 text-white font-medium py-1.5 px-4">Add member</button>
          </form>
        </div>
      </div>

      <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-3">
        <h2 className="text-sm font-serif font-bold text-slate-900">Members</h2>
        <div className="divide-y divide-slate-100 text-xs">
          {members.map((m) => (
            <div key={m.userId} className="py-2 flex flex-wrap justify-between items-center gap-3">
              <div>
                <span className="font-semibold text-slate-800">{m.user.name || "Unnamed"}</span>
                <p className="text-[11px] text-slate-500 font-mono">{m.user.email} · {ROLE_LABELS[m.role as MemberRole] ?? m.role}</p>
              </div>
              {m.userId !== auth.user.id && (
                <form action={setTemporaryPasswordAction.bind(null, m.userId)} className="flex gap-2">
                  <input name="password" type="password" required minLength={10} autoComplete="new-password" placeholder="Temporary password" aria-label={`Temporary password for ${m.user.email}`} className="border rounded p-1.5" />
                  <button type="submit" className="rounded border border-slate-300 px-3 py-1.5 font-medium">Reset password</button>
                </form>
              )}
            </div>
          ))}
        </div>
      </div>

      <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-3">
        <h2 className="text-sm font-serif font-bold text-slate-900">Audit Trail (Append-Only)</h2>
        <table className="w-full text-left text-xs font-mono">
          <thead>
            <tr className="border-b text-slate-500 font-sans">
              <th className="py-1">Timestamp</th>
              <th className="py-1">Action</th>
              <th className="py-1">User</th>
              <th className="py-1">Entity</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {auditEvents.map((e) => (
              <tr key={e.id}>
                <td className="py-1 text-slate-400">{new Date(e.createdAt).toLocaleTimeString()}</td>
                <td className="py-1 font-bold text-slate-800">{e.action}</td>
                <td className="py-1 text-slate-600">{e.auditActor?.email || "System"}</td>
                <td className="py-1 text-slate-500">{e.entityType}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </main>
  )
}
