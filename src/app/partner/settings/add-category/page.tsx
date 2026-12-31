import { auth } from "@/modules/auth/auth";
import { db } from "@/lib/infra/db";
import { AddCategoryForm } from "@/components/partner/add-category-form";

export default async function AddCategoryPage() {
  const session = await auth();
  const user = session?.user?.id
    ? await db.user.findUnique({ where: { id: session.user.id }, select: { franchiseId: true } })
    : null;

  const franchise = user?.franchiseId
    ? await db.franchise.findUnique({
        where: { id: user.franchiseId },
        select: { id: true, registeredCategories: true, instituteName: true, code: true },
      })
    : null;

  const registeredIds = Array.isArray(franchise?.registeredCategories)
    ? (franchise.registeredCategories as string[])
    : [];

  const allCategories = await db.category.findMany({
    where: { active: true },
    select: { id: true, name: true, description: true },
    orderBy: { name: "asc" },
  });

  const availableCategories = allCategories.filter((c) => !registeredIds.includes(c.id));

  const additionalFeeSetting = await db.appSetting.findUnique({
    where: { key: "ADDITIONAL_CATEGORY_FEE" },
  });
  const additionalFee = Number(additionalFeeSetting?.value ?? 50000) / 100;

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-gradient-to-r from-[#0b132b] via-[#132043] to-[#1e2f5b] p-6 text-white shadow-sm dark:border-slate-800">
        <h1 className="text-2xl font-bold">Add New Category</h1>
        <p className="mt-1 text-sm text-slate-300">
          {franchise?.instituteName} ({franchise?.code}) — apne existing account me nayi category add karein
        </p>
      </div>

      <div className="rounded-xl bg-emerald-50 p-4 dark:bg-emerald-950/30">
        <p className="text-sm font-semibold text-emerald-900 dark:text-emerald-200">Current Categories</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {registeredIds.length > 0 ? (
            allCategories
              .filter((c) => registeredIds.includes(c.id))
              .map((c) => (
                <span
                  key={c.id}
                  className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300"
                >
                  {c.name} ✓
                </span>
              ))
          ) : (
            <p className="text-xs text-emerald-700">No categories registered yet.</p>
          )}
        </div>
      </div>

      {!franchise ? (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-800 dark:border-amber-500/30 dark:bg-amber-950/30 dark:text-amber-200">
          Franchise account linked nahi mila.
        </div>
      ) : availableCategories.length > 0 ? (
        <AddCategoryForm
          franchiseId={franchise.id}
          availableCategories={availableCategories}
          additionalFee={additionalFee}
        />
      ) : (
        <div className="rounded-xl border-2 border-dashed border-slate-300 bg-white p-10 text-center dark:border-slate-700 dark:bg-slate-900">
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Aap already sab categories me registered hain. 🎉
          </p>
        </div>
      )}
    </div>
  );
}
