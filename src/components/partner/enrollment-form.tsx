"use client";

import { useState } from "react";
import { createEnrollmentAction } from "@/modules/enrollment/actions";

type CourseOpt = {
  id: string;
  slug: string;
  title: string;
  durationMonths: number;
  admissionFeePaise: number;
  certificateFeePaise: number;
  bagsFeePaise: number;
  penFeePaise: number;
  diaryFeePaise: number;
  totalFeePaise: number;
  subCategory?: { name: string; category?: { name: string } };
};

type CategoryWithSubs = {
  id: string;
  name: string;
  subCategories: {
    id: string;
    name: string;
    courses: CourseOpt[];
  }[];
};

const rs = (p: number) => `₹${(p / 100).toLocaleString("en-IN")}`;

export function EnrollmentForm({
  categories,
  sessions,
  error,
}: {
  categories: CategoryWithSubs[];
  sessions: string[];
  error?: string | null;
}) {
  const [step, setStep] = useState(1);
  const [selectedCourse, setSelectedCourse] = useState<CourseOpt | null>(null);

  const input = "mt-1 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white";
  const label = "block text-xs font-semibold text-slate-700 dark:text-slate-300";

  const totalSteps = 5;

  function handleCourseSelect(slug: string) {
    for (const cat of categories) {
      for (const sub of cat.subCategories) {
        const c = sub.courses.find((x) => x.slug === slug);
        if (c) { setSelectedCourse(c); return; }
      }
    }
  }

  return (
    <form action={createEnrollmentAction} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
      {error && (
        <p role="alert" className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-500/30 dark:bg-red-950/50 dark:text-red-200">
          {error}
        </p>
      )}

      {/* Progress bar */}
      <div className="mb-6">
        <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400">
          <span>Step {step} of {totalSteps}</span>
          <span>{["Personal", "Education", "Course & Session", "Fee Summary", "Review"][step - 1]}</span>
        </div>
        <div className="mt-2 h-2 rounded-full bg-slate-100 dark:bg-slate-800">
          <div className="h-2 rounded-full bg-gradient-to-r from-amber-500 to-orange-500 transition-all" style={{ width: `${(step / totalSteps) * 100}%` }} />
        </div>
      </div>

      {/* Step 1: Personal Details */}
      {step === 1 && (
        <div className="space-y-4">
          <h3 className="text-base font-bold text-slate-900 dark:text-white">Personal Details</h3>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className={label}>Student Name *</label>
              <input name="studentName" required className={input} />
            </div>
            <div>
              <label className={label}>Father Name</label>
              <input name="fatherName" className={input} />
            </div>
            <div>
              <label className={label}>Mother Name</label>
              <input name="motherName" className={input} />
            </div>
            <div>
              <label className={label}>Mobile * (OTP login ke liye)</label>
              <input name="phone" maxLength={10} required className={input} />
            </div>
            <div>
              <label className={label}>Email (optional)</label>
              <input name="email" type="email" className={input} />
            </div>
            <div>
              <label className={label}>Date of Birth</label>
              <input name="dob" type="date" className={input} />
            </div>
            <div>
              <label className={label}>Gender</label>
              <select name="gender" className={input}>
                <option value="">— Select —</option>
                <option value="MALE">Male</option>
                <option value="FEMALE">Female</option>
                <option value="OTHER">Other</option>
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className={label}>Address</label>
              <textarea name="address" rows={2} className={input} />
            </div>
            <div>
              <label className={label}>City</label>
              <input name="city" className={input} />
            </div>
            <div>
              <label className={label}>State</label>
              <input name="state" className={input} />
            </div>
            <div>
              <label className={label}>Pincode</label>
              <input name="pincode" maxLength={6} className={input} />
            </div>
          </div>
          <div className="sm:col-span-2 border-t border-slate-100 pt-4 dark:border-slate-800">
            <label className={label}>Student Photo (optional, max 2MB)</label>
            <input name="photo" type="file" accept="image/jpeg,image/png" className="mt-1 block text-sm" />
          </div>
          <div className="sm:col-span-2">
            <label className={label}>Documents (Aadhar, Marksheet - max 5MB each)</label>
            <input name="documents" type="file" multiple accept=".pdf,.jpg,.jpeg,.png" className="mt-1 block text-sm" />
            <p className="mt-1 text-[11px] text-slate-500">Multiple files select kar sakte hain.</p>
          </div>
          <div className="flex justify-end">
            <button type="button" onClick={() => setStep(2)} className="rounded-xl bg-[#0f2342] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#173563]">
              Next: Education →
            </button>
          </div>
        </div>
      )}

      {/* Step 2: Education */}
      {step === 2 && (
        <div className="space-y-4">
          <h3 className="text-base font-bold text-slate-900 dark:text-white">Education Details</h3>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className={label}>Highest Qualification</label>
              <select name="qualification" className={input}>
                <option value="">— Select —</option>
                <option>Below 10th</option>
                <option>10th Pass</option>
                <option>12th Pass</option>
                <option>Graduate</option>
                <option>Post Graduate</option>
                <option>Diploma</option>
                <option>Other</option>
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className={label}>Education Note (optional)</label>
              <textarea name="educationNote" rows={2} placeholder="School/College name, year, etc." className={input} />
            </div>
          </div>
          <div className="flex justify-between">
            <button type="button" onClick={() => setStep(1)} className="rounded-xl border border-slate-300 px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300">
              ← Back
            </button>
            <button type="button" onClick={() => setStep(3)} className="rounded-xl bg-[#0f2342] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#173563]">
              Next: Course →
            </button>
          </div>
        </div>
      )}

      {/* Step 3: Course & Session */}
      {step === 3 && (
        <div className="space-y-4">
          <h3 className="text-base font-bold text-slate-900 dark:text-white">Programme & Course</h3>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className={label}>Session *</label>
              <select name="session" required className={input}>
                <option value="">— Select —</option>
                {sessions.map((s) => <option key={s}>{s}</option>)}
              </select>
            </div>
            <div>
              <label className={label}>Grade (optional)</label>
              <input name="grade" placeholder="A+, A, B..." className={input} />
            </div>
            <div className="sm:col-span-2">
              <label className={label}>Category → Sub-Category → Course *</label>
              <div className="mt-2 space-y-3 max-h-96 overflow-y-auto rounded-xl border border-slate-200 p-3 dark:border-slate-700">
                {categories.map((cat) => (
                  <div key={cat.id} className="space-y-2">
                    <p className="text-sm font-bold text-[#0f2342] dark:text-amber-400">{cat.name}</p>
                    {cat.subCategories.map((sub) => (
                      <div key={sub.id} className="ml-3 space-y-1">
                        <p className="text-xs font-semibold text-slate-600 dark:text-slate-400">{sub.name}</p>
                        {sub.courses.map((c) => (
                          <label key={c.id} className={`flex cursor-pointer items-start gap-2 rounded-lg border p-2 text-xs transition ${selectedCourse?.slug === c.slug
                            ? "border-amber-500 bg-amber-50 dark:bg-amber-950/30"
                            : "border-slate-200 hover:border-amber-300 dark:border-slate-700"
                            }`}>
                            <input
                              type="radio"
                              name="courseSlug"
                              value={c.slug}
                              required
                              checked={selectedCourse?.slug === c.slug}
                              onChange={() => handleCourseSelect(c.slug)}
                              className="mt-0.5 accent-amber-500"
                            />
                            <div className="flex-1">
                              <p className="font-semibold text-slate-900 dark:text-white">{c.title}</p>
                              <p className="text-[11px] text-slate-500">Duration: {c.durationMonths} months · Total: {rs(c.totalFeePaise)}</p>
                            </div>
                          </label>
                        ))}
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            </div>
          </div>
          <div className="flex justify-between">
            <button type="button" onClick={() => setStep(2)} className="rounded-xl border border-slate-300 px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300">
              ← Back
            </button>
            <button type="button" onClick={() => setStep(4)} className="rounded-xl bg-[#0f2342] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#173563]">
              Next: Fee Summary →
            </button>
          </div>
        </div>
      )}

      {/* Step 4: Fee Summary */}
      {step === 4 && (
        <div className="space-y-4">
          <h3 className="text-base font-bold text-slate-900 dark:text-white">Fee Breakdown</h3>
          {selectedCourse ? (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-800/60">
              <p className="font-semibold text-slate-900 dark:text-white">{selectedCourse.title}</p>
              <p className="text-xs text-slate-500">{selectedCourse.subCategory?.category?.name} → {selectedCourse.subCategory?.name} · {selectedCourse.durationMonths} months</p>
              <dl className="mt-3 space-y-1.5 text-sm">
                <div className="flex justify-between"><dt className="text-slate-600 dark:text-slate-400">Admission Fee</dt><dd className="font-mono font-semibold">{rs(selectedCourse.admissionFeePaise)}</dd></div>
                <div className="flex justify-between"><dt className="text-slate-600 dark:text-slate-400">Certificate Fee</dt><dd className="font-mono font-semibold">{rs(selectedCourse.certificateFeePaise)}</dd></div>
                <div className="flex justify-between"><dt className="text-slate-600 dark:text-slate-400">Bags</dt><dd className="font-mono font-semibold">{rs(selectedCourse.bagsFeePaise)}</dd></div>
                <div className="flex justify-between"><dt className="text-slate-600 dark:text-slate-400">Pen</dt><dd className="font-mono font-semibold">{rs(selectedCourse.penFeePaise)}</dd></div>
                <div className="flex justify-between"><dt className="text-slate-600 dark:text-slate-400">Diary</dt><dd className="font-mono font-semibold">{rs(selectedCourse.diaryFeePaise)}</dd></div>
                <div className="mt-2 flex justify-between border-t border-slate-300 pt-2 dark:border-slate-600">
                  <dt className="font-bold text-slate-900 dark:text-white">Total</dt>
                  <dd className="font-mono text-lg font-bold text-amber-600 dark:text-amber-400">{rs(selectedCourse.totalFeePaise)}</dd>
                </div>
              </dl>
            </div>
          ) : (
            <p className="rounded-xl bg-amber-50 p-4 text-sm text-amber-900 dark:bg-amber-950/30 dark:text-amber-200">
              Pehle Step 3 me course select karein.
            </p>
          )}
          <div className="flex justify-between">
            <button type="button" onClick={() => setStep(3)} className="rounded-xl border border-slate-300 px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300">
              ← Back
            </button>
            <button type="button" onClick={() => setStep(5)} className="rounded-xl bg-[#0f2342] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#173563]">
              Next: Review →
            </button>
          </div>
        </div>
      )}

      {/* Step 5: Review & Submit */}
      {step === 5 && (
        <div className="space-y-4">
          <h3 className="text-base font-bold text-slate-900 dark:text-white">Review & Submit</h3>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm dark:border-slate-700 dark:bg-slate-800/60">
            <p className="text-xs font-semibold uppercase text-slate-500">Note</p>
            <p className="mt-1 text-slate-700 dark:text-slate-300">
              Submit karne par student turant enable ho jayega aur OTP login kar sakega (agar phone/email diya hai).
              Certificate issue karne ke liye wallet me sufficient balance hona chahiye.
            </p>
          </div>
          <div className="flex justify-between">
            <button type="button" onClick={() => setStep(4)} className="rounded-xl border border-slate-300 px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300">
              ← Back
            </button>
            <button type="submit" className="rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 px-5 py-2.5 text-sm font-bold text-slate-950 hover:brightness-105">
              ✓ Create Student & Enroll
            </button>
          </div>
        </div>
      )}
    </form>
  );
}