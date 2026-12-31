import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Plus, Trash2 } from "lucide-react";
import { db } from "@/lib/infra/db";
import { publicUrl } from "@/lib/infra/storage";
import { Banner } from "@/components/admin/bits";
import {
  updateCategoryAction,
  createSubCategoryAction,
  updateSubCategoryAction,
  deleteSubCategoryAction,
} from "@/modules/category/admin.actions";
import { ConfirmForm } from "@/components/admin/confirm-form";

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ ok?: string; error?: string }>;
};

export default async function EditCategoryPage({ params, searchParams }: Props) {
  const { id } = await params;
  const sp = await searchParams;
  const cat = await db.category.findUnique({
    where: { id },
    include: {
      subCategories: {
        include: { courses: { where: { active: true } } },
        orderBy: { order: "asc" },
      },
      _count: { select: { courses: true } },
    },
  });
  if (!cat) notFound();

  const input =
    "mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white";
  const label = "text-xs font-semibold text-slate-700 dark:text-slate-300";

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-gradient-to-r from-[#0b132b] via-[#132043] to-[#1e2f5b] p-6 text-white shadow-sm dark:border-slate-800">
        <Link
          href="/admin/categories"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-300 hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Categories
        </Link>
        <h1 className="mt-2 text-2xl font-bold">Manage: {cat.name}</h1>
        <p className="text-xs text-slate-300">
          {cat._count.courses} courses · {cat.subCategories.length} sub-categories
        </p>
      </div>

      <Banner ok={sp.ok} error={sp.error} />

      <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
        {/* Category Edit Form */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <h2 className="border-b border-slate-100 pb-3 text-base font-bold text-slate-900 dark:border-slate-800 dark:text-white">
            Category Details
          </h2>
          <form action={updateCategoryAction} className="mt-4 space-y-4">
            <input type="hidden" name="id" value={cat.id} />
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className={label}>Name *</label>
                <input name="name" defaultValue={cat.name} required className={input} />
              </div>
              <div className="sm:col-span-2">
                <label className={label}>Description</label>
                <textarea
                  name="description"
                  rows={2}
                  defaultValue={cat.description ?? ""}
                  className={input}
                />
              </div>
              <div>
                <label className={label}>Icon</label>
                <input name="icon" defaultValue={cat.icon ?? ""} className={input} />
              </div>
              <div>
                <label className={label}>Order</label>
                <input name="order" type="number" defaultValue={cat.order} className={input} />
              </div>
              <div className="sm:col-span-2">
                <label className={label}>Image (replace)</label>
                <input
                  name="image"
                  type="file"
                  accept="image/png,image/jpeg,image/svg+xml"
                  className="mt-1.5 block text-sm"
                />
                {cat.imageKey && publicUrl(cat.imageKey) && (
                  <img
                    src={publicUrl(cat.imageKey)!}
                    alt={cat.name}
                    className="mt-2 h-16 w-16 rounded-lg object-cover"
                  />
                )}
              </div>
              <div className="sm:col-span-2">
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    name="active"
                    defaultChecked={cat.active}
                    className="accent-amber-500"
                  />
                  <span className="font-semibold text-slate-700 dark:text-slate-300">
                    Active (public site par dikhe)
                  </span>
                </label>
              </div>
            </div>
            <div className="flex justify-end">
              <button
                type="submit"
                className="rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 px-5 py-2.5 text-sm font-bold text-white hover:brightness-110"
              >
                Save Category
              </button>
            </div>
          </form>
        </section>

        {/* SubCategories Management */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <h2 className="border-b border-slate-100 pb-3 text-base font-bold text-slate-900 dark:border-slate-800 dark:text-white">
            Sub-Categories
          </h2>

          {/* Add new sub-category */}
          <form
            action={createSubCategoryAction}
            className="mt-4 space-y-3 rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60"
          >
            <input type="hidden" name="categoryId" value={cat.id} />
            <div>
              <label className={label}>New Sub-Category Name *</label>
              <input
                name="name"
                required
                placeholder="e.g. Basic Computer, Bridal Makeup"
                className={input}
              />
            </div>
            <div>
              <label className={label}>Description</label>
              <input name="description" className={input} />
            </div>
            <div className="flex items-end gap-2">
              <div className="flex-1">
                <label className={label}>Order</label>
                <input name="order" type="number" defaultValue={0} className={input} />
              </div>
              <button
                type="submit"
                className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-bold text-white hover:bg-emerald-500"
              >
                <Plus className="h-3.5 w-3.5" /> Add
              </button>
            </div>
          </form>

          {/* Existing sub-categories */}
          <div className="mt-4 space-y-2">
            {cat.subCategories.map((sub) => {
              const formId = `update-sub-${sub.id}`;
              return (
                <div
                  key={sub.id}
                  className="space-y-2 rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-700 dark:bg-slate-800"
                >
                  <form id={formId} action={updateSubCategoryAction} className="space-y-2">
                    <input type="hidden" name="id" value={sub.id} />
                    <input type="hidden" name="categoryId" value={cat.id} />
                    <div className="grid grid-cols-[1fr_auto] gap-2">
                      <input name="name" defaultValue={sub.name} required className={input} />
                      <label className="flex items-center gap-1 text-xs">
                        <input
                          type="checkbox"
                          name="active"
                          defaultChecked={sub.active}
                          className="accent-amber-500"
                        />
                        <span className="text-slate-600 dark:text-slate-400">Active</span>
                      </label>
                    </div>
                    <div className="grid grid-cols-[1fr_auto] gap-2">
                      <input
                        name="description"
                        defaultValue={sub.description ?? ""}
                        placeholder="Description"
                        className={input}
                      />
                      <input
                        name="order"
                        type="number"
                        defaultValue={sub.order}
                        className={`${input} w-20`}
                      />
                    </div>
                  </form>

                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-500">{sub.courses.length} courses</span>
                    <div className="flex items-center gap-2">
                      <button
                        type="submit"
                        form={formId}
                        className="rounded-lg bg-amber-500 px-3 py-1 text-xs font-bold text-slate-950 hover:bg-amber-400"
                      >
                        Save
                      </button>
                      {sub.courses.length === 0 && (
                        <ConfirmForm
                          message={`"${sub.name}" ko permanently delete karein?`}
                          action={deleteSubCategoryAction}
                        >
                          <input type="hidden" name="id" value={sub.id} />
                          <input type="hidden" name="categoryId" value={cat.id} />
                          <button
                            type="submit"
                            className="rounded-lg bg-red-100 p-1 text-red-600 hover:bg-red-200 dark:bg-red-900/30 dark:text-red-400"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </ConfirmForm>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
            {cat.subCategories.length === 0 && (
              <p className="py-4 text-center text-sm text-slate-500">
                Koi sub-category nahi. Upar se add karein.
              </p>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
