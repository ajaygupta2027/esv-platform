"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { saveCourseAction } from "@/modules/course/admin.actions";
import { quickCreateSubCategoryAction } from "@/modules/category/admin.actions";

type SubCategoryOpt = { id: string; name: string; categoryId: string; active?: boolean };
type CategoryOpt = { id: string; name: string; subCategories: SubCategoryOpt[] };

type Course = {
  id: string;
  title: string;
  categoryId: string | null;
  subCategoryId: string | null;
  durationMonths: number;
  active: boolean;
  admissionFeePaise: number;
  certificateFeePaise: number;
  bagsFeePaise: number;
  penFeePaise: number;
  diaryFeePaise: number;
};

const rs = (p: number) => `₹${(p / 100).toLocaleString("en-IN")}`;

export function CourseForm({
  course,
  categories,
  error,
}: {
  course: Course | null;
  categories: CategoryOpt[];
  error?: string | null;
}) {
  const searchParams = useSearchParams();
  const preselectedSubId = searchParams.get("subCategoryId") ?? course?.subCategoryId ?? "";

  const [selectedCategoryId, setSelectedCategoryId] = useState(course?.categoryId ?? "");
  const [selectedSubCategoryId, setSelectedSubCategoryId] = useState(preselectedSubId);
  const [showNewSubForm, setShowNewSubForm] = useState(false);
  const [newSubName, setNewSubName] = useState("");
  const [creatingSub, setCreatingSub] = useState(false);

  // Sync if URL query or course prop updates after quick-create redirect
  useEffect(() => {
    if (preselectedSubId) {
      setSelectedSubCategoryId(preselectedSubId);
      const ownerCat = categories.find((c) =>
        c.subCategories.some((s) => s.id === preselectedSubId)
      );
      if (ownerCat) {
        setSelectedCategoryId(ownerCat.id);
      }
    }
  }, [preselectedSubId, categories]);

  const input =
    "mt-1 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white";
  const label = "block text-xs font-semibold text-slate-700 dark:text-slate-300";

  const filteredSubs =
    categories
      .find((c) => c.id === selectedCategoryId)
      ?.subCategories.filter((s) => s.active !== false) ?? [];

  const total =
    (course?.admissionFeePaise ?? 0) +
    (course?.certificateFeePaise ?? 0) +
    (course?.bagsFeePaise ?? 0) +
    (course?.penFeePaise ?? 0) +
    (course?.diaryFeePaise ?? 0);

  async function handleQuickCreateSub() {
    if (!selectedCategoryId || !newSubName.trim()) return;
    setCreatingSub(true);
    const fd = new FormData();
    fd.set("categoryId", selectedCategoryId);
    fd.set("name", newSubName.trim());
    fd.set("redirectBack", "/admin/courses/new");
    await quickCreateSubCategoryAction(fd);
    // Redirect happens server-side
  }

  return (
    <form
      action={saveCourseAction}
      className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900"
    >
      {error && (
        <p
          role="alert"
          className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-500/30 dark:bg-red-950/50 dark:text-red-200"
        >
          {error}
        </p>
      )}
      {searchParams.get("ok") === "subcat-created" && (
        <p className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-950/50 dark:text-emerald-200">
          ✓ Naya sub-category ban gaya — ab isko course se link karein.
        </p>
      )}
      {searchParams.get("ok") === "subcat-exists" && (
        <p className="mb-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-700 dark:border-amber-500/30 dark:bg-amber-950/50 dark:text-amber-200">
          Ye sub-category pehle se exist karti hai — dropdown se select karein.
        </p>
      )}

      {course && <input type="hidden" name="id" value={course.id} />}

      {/* Basic Info */}
      <fieldset className="space-y-4 border-b border-slate-100 pb-6 dark:border-slate-800">
        <legend className="text-sm font-bold text-slate-900 dark:text-white">
          Basic Information
        </legend>

        <div>
          <label className={label} htmlFor="title">
            Course Title *
          </label>
          <input
            id="title"
            name="title"
            required
            defaultValue={course?.title}
            placeholder="e.g. Diploma in Computer Applications"
            className={input}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className={label} htmlFor="categoryId">
              Category *
            </label>
            <select
              id="categoryId"
              name="categoryId"
              required
              value={selectedCategoryId}
              onChange={(e) => {
                setSelectedCategoryId(e.target.value);
                setSelectedSubCategoryId("");
                setShowNewSubForm(false);
              }}
              className={input}
            >
              <option value="">— Select Category —</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className={label} htmlFor="subCategoryId">
              Sub-Category
            </label>
            <div className="flex gap-2">
              <select
                id="subCategoryId"
                name="subCategoryId"
                value={selectedSubCategoryId}
                onChange={(e) => {
                  const val = e.target.value;
                  if (val === "__new__") {
                    setShowNewSubForm(true);
                    return;
                  }
                  setShowNewSubForm(false);
                  setSelectedSubCategoryId(val);
                }}
                className={input}
                disabled={!selectedCategoryId}
              >
                <option value="">— None (direct under category) —</option>
                {filteredSubs.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
                {selectedCategoryId && (
                  <option value="__new__">+ Create new sub-category...</option>
                )}
              </select>
            </div>
          </div>
        </div>

        {/* Inline new sub-category panel (no nested <form>) */}
        {showNewSubForm && selectedCategoryId && (
          <div className="rounded-xl border-2 border-amber-300 bg-amber-50 p-4 dark:border-amber-500/50 dark:bg-amber-950/30">
            <div className="flex flex-wrap items-end gap-3">
              <div className="min-w-[200px] flex-1">
                <label className={label}>New Sub-Category Name</label>
                <input
                  value={newSubName}
                  onChange={(e) => setNewSubName(e.target.value)}
                  placeholder="e.g. Basic Computer"
                  className={input}
                />
              </div>
              <button
                type="button"
                onClick={handleQuickCreateSub}
                disabled={creatingSub || !newSubName.trim()}
                className="rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-emerald-500 disabled:opacity-60"
              >
                {creatingSub ? "Creating..." : "Create & Continue"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowNewSubForm(false);
                  setNewSubName("");
                }}
                className="rounded-xl border border-slate-300 px-3 py-2.5 text-sm text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
              >
                Cancel
              </button>
            </div>
            <p className="mt-2 text-[11px] text-amber-800 dark:text-amber-200">
              Sub-category banne ke baad page reload hoga aur ye dropdown me automatically select ho jayega.
            </p>
          </div>
        )}

        <div>
          <label className={label} htmlFor="durationMonths">
            Duration (months) *
          </label>
          <input
            id="durationMonths"
            name="durationMonths"
            type="number"
            min={1}
            max={36}
            required
            defaultValue={course?.durationMonths ?? 3}
            className={input}
          />
        </div>

        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            name="active"
            defaultChecked={course?.active ?? true}
            className="accent-amber-500"
          />
          <span className="font-semibold text-slate-700 dark:text-slate-300">
            Active (public site + partner portal me dikhe)
          </span>
        </label>
      </fieldset>

      {/* Fee Components */}
      <fieldset className="mt-6 space-y-4 border-b border-slate-100 pb-6 dark:border-slate-800">
        <legend className="text-sm font-bold text-slate-900 dark:text-white">
          Fee Components (₹)
        </legend>
        <p className="text-xs text-slate-500">
          Har component separately track hota hai. Total auto-calculate hoga.
        </p>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className={label}>Admission Fee</label>
            <input
              name="admissionFee"
              type="number"
              min={0}
              defaultValue={course?.admissionFeePaise ? course.admissionFeePaise / 100 : 0}
              className={input}
            />
          </div>
          <div>
            <label className={label}>Certificate Fee</label>
            <input
              name="certificateFee"
              type="number"
              min={0}
              defaultValue={course?.certificateFeePaise ? course.certificateFeePaise / 100 : 0}
              className={input}
            />
          </div>
          <div>
            <label className={label}>Bags</label>
            <input
              name="bagsFee"
              type="number"
              min={0}
              defaultValue={course?.bagsFeePaise ? course.bagsFeePaise / 100 : 0}
              className={input}
            />
          </div>
          <div>
            <label className={label}>Pen</label>
            <input
              name="penFee"
              type="number"
              min={0}
              defaultValue={course?.penFeePaise ? course.penFeePaise / 100 : 0}
              className={input}
            />
          </div>
          <div>
            <label className={label}>Diary</label>
            <input
              name="diaryFee"
              type="number"
              min={0}
              defaultValue={course?.diaryFeePaise ? course.diaryFeePaise / 100 : 0}
              className={input}
            />
          </div>
        </div>

        <div className="rounded-xl bg-gradient-to-r from-amber-50 to-orange-50 p-4 dark:from-amber-950/30 dark:to-orange-950/30">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-slate-700 dark:text-slate-300">
              Total Course Fee
            </span>
            <span className="font-display text-2xl font-bold text-amber-600 dark:text-amber-400">
              {rs(total)}
            </span>
          </div>
          <p className="mt-1 text-[11px] text-slate-500">
            Ye total student ko dikhega aur franchise ke liye bhi reference hai.
          </p>
        </div>
      </fieldset>

      {/* Submit */}
      <div className="mt-6 flex items-center justify-between">
        <a
          href="/admin/courses"
          className="text-sm text-slate-600 hover:underline dark:text-slate-400"
        >
          Cancel
        </a>
        <button
          type="submit"
          className="rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 px-6 py-2.5 text-sm font-bold text-slate-950 hover:brightness-105"
        >
          {course ? "Save Changes" : "Create Course"}
        </button>
      </div>
    </form>
  );
}
