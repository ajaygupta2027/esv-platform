import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, UserPlus, Trash2 } from "lucide-react";
import { db } from "@/lib/infra/db";
import { Banner } from "@/components/admin/bits";
import { ConfirmForm } from "@/components/admin/confirm-form";
import { addFranchiseUserAction, removeFranchiseUserAction } from "@/modules/franchise/admin.actions";

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ ok?: string; error?: string }> };

export default async function FranchiseUsersPage({ params, searchParams }: Props) {
  const { id } = await params;
  const sp = await searchParams;
  const fr = await db.franchise.findUnique({ where: { id } });
  if (!fr) notFound();

  const users = await db.user.findMany({
    where: { franchiseId: id },
    orderBy: { createdAt: "asc" },
    select: { id: true, name: true, email: true, phone: true, role: true, isActive: true, createdAt: true },
  });

  const input = "mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none transition focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white";

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-gradient-to-r from-[#0b132b] via-[#132043] to-[#1e2f5b] p-6 text-white shadow-sm dark:border-slate-800">
        <Link href={`/admin/franchises/${id}`} className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-300 hover:underline">
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Centre
        </Link>
        <h1 className="mt-2 text-2xl font-bold">Users: {fr.instituteName}</h1>
        <p className="text-xs text-slate-300">{fr.code} · {users.length} user(s)</p>
      </div>

      <Banner ok={sp.ok} error={sp.error} />

      <div className="grid gap-6 lg:grid-cols-[1fr_1.2fr]">
        {/* Add user form */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3 dark:border-slate-800">
            <UserPlus className="h-4 w-4 text-amber-500" />
            <h2 className="text-base font-bold text-slate-900 dark:text-white">Add Sub-User</h2>
          </div>
          <form action={addFranchiseUserAction} className="mt-4 space-y-3">
            <input type="hidden" name="franchiseId" value={fr.id} />
            <div>
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Full Name</label>
              <input name="name" required className={input} />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Email (login ke liye)</label>
              <input name="email" type="email" required className={input} />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Mobile (optional)</label>
              <input name="phone" maxLength={10} className={input} />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Role</label>
              <select name="role" className={input}>
                <option value="FRANCHISE">Franchise (full access)</option>
                <option value="FRANCHISE_ADMIN">Franchise Admin (same as Franchise for now)</option>
              </select>
            </div>
            <p className="text-[11px] text-slate-500">Temporary password email par bheja jayega. User pehle login par password change karega.</p>
            <button type="submit" className="w-full rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 px-4 py-2.5 text-sm font-bold text-white transition hover:brightness-110">
              Add User & Send Credentials
            </button>
          </form>
        </section>

        {/* Existing users */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <h2 className="border-b border-slate-100 pb-3 text-base font-bold text-slate-900 dark:text-white dark:border-slate-800">Existing Users</h2>
          <ul className="mt-4 space-y-3">
            {users.map((u) => {
              const isOwner = u.email?.toLowerCase() === fr.ownerEmail.toLowerCase();
              return (
                <li key={u.id} className="rounded-xl border border-slate-100 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-800/60">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                        {u.name} {isOwner && <span className="ml-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-700 dark:bg-amber-500/20 dark:text-amber-300">OWNER</span>}
                      </p>
                      <p className="truncate font-mono text-xs text-slate-600 dark:text-slate-300">{u.email}</p>
                      <p className="text-xs text-slate-500">{u.phone ?? "no phone"} · {u.role} · {u.isActive ? "active" : "disabled"}</p>
                    </div>
                    {!isOwner && u.isActive && (
                      <ConfirmForm message={`${u.name} ko disable karein? User login nahi kar payega.`} action={removeFranchiseUserAction}>
                        <input type="hidden" name="franchiseId" value={fr.id} />
                        <input type="hidden" name="targetUserId" value={u.id} />
                        <button className="rounded-lg bg-red-50 p-2 text-red-600 hover:bg-red-100 dark:bg-red-500/10 dark:text-red-400">
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </ConfirmForm>
                    )}
                  </div>
                </li>
              );
            })}
            {users.length === 0 && <li className="py-4 text-center text-sm text-slate-500">No users.</li>}
          </ul>
        </section>
      </div>
    </div>
  );
}