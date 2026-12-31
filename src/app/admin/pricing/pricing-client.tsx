"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { db } from "@/lib/infra/db";
import { Banner } from "@/components/admin/bits";
import { updatePriceAction } from "@/modules/settings/admin.actions";
import { getPriceConfig, getPriceHistory } from "@/modules/settings/service";
import { updateCourseFeesAction } from "@/modules/course/admin.actions";

type CategoryWithCourses = {
    id: string;
    name: string;
    slug: string;
    subCategories: {
        id: string;
        name: string;
        courses: {
            id: string;
            title: string;
            slug: string;
            durationMonths: number;
            admissionFeePaise: number;
            certificateFeePaise: number;
            bagsFeePaise: number;
            penFeePaise: number;
            diaryFeePaise: number;
            totalFeePaise: number;
        }[];
    }[];
};

type Props = {
    searchParams: Promise<{ ok?: string; error?: string }>;
    categories: CategoryWithCourses[];
    priceConfig: { valuePaise: number; effectiveFrom: Date; note?: string | null } | null;
    priceHistory: { id: string; oldPaise: number; newPaise: number; changedAt: Date; noticeSent: boolean }[];
};

const rs = (p: number) => `₹${(p / 100).toLocaleString("en-IN")}`;

export default function PricingPageClient({ searchParams, categories, priceConfig, priceHistory }: Props) {
    const [sp, setSp] = useState<{ ok?: string; error?: string } | null>(null);
    const [selectedCategoryId, setSelectedCategoryId] = useState("");
    const [fees, setFees] = useState<Record<string, { admission: number; certificate: number; bags: number; pen: number; diary: number }>>({});
    const [dirtyCourses, setDirtyCourses] = useState<Set<string>>(new Set());
    const [note, setNote] = useState("");
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        searchParams.then(setSp);
    }, [searchParams]);

    useEffect(() => {
        if (selectedCategoryId) {
            const cat = categories.find((c) => c.id === selectedCategoryId);
            if (cat) {
                const initialFees: Record<string, any> = {};
                cat.subCategories.forEach((sub) => {
                    sub.courses.forEach((c) => {
                        initialFees[c.id] = {
                            admission: c.admissionFeePaise / 100,
                            certificate: c.certificateFeePaise / 100,
                            bags: c.bagsFeePaise / 100,
                            pen: c.penFeePaise / 100,
                            diary: c.diaryFeePaise / 100,
                        };
                    });
                });
                setFees(initialFees);
                setDirtyCourses(new Set());
                setNote("");
            }
        }
    }, [selectedCategoryId, categories]);

    const selectedCategory = categories.find((c) => c.id === selectedCategoryId);

    function updateFee(courseId: string, field: string, value: string) {
        const num = parseFloat(value) || 0;
        setFees((prev) => ({
            ...prev,
            [courseId]: { ...prev[courseId], [field]: num },
        }));
        setDirtyCourses((prev) => new Set(prev).add(courseId));
    }

    function getTotal(courseId: string) {
        const f = fees[courseId];
        if (!f) return 0;
        return f.admission + f.certificate + f.bags + f.pen + f.diary;
    }

    async function handleSave(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault();
        if (dirtyCourses.size === 0) {
            alert("Pehle kisi course ka fee change karein.");
            return;
        }
        setSaving(true);

        const feesArray = Array.from(dirtyCourses).map((courseId) => ({
            courseId,
            admissionFee: fees[courseId].admission,
            certificateFee: fees[courseId].certificate,
            bagsFee: fees[courseId].bags,
            penFee: fees[courseId].pen,
            diaryFee: fees[courseId].diary,
        }));

        const fd = new FormData();
        fd.set("categoryId", selectedCategoryId);
        fd.set("feesJson", JSON.stringify(feesArray));
        fd.set("note", note);

        const res = await updateCourseFeesAction(fd);
        setSaving(false);
        // Server redirect karega
    }

    const input = "mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white";
    const label = "block text-[11px] font-semibold text-slate-600 dark:text-slate-400";

    return (
        <div className="space-y-6">
            <div className="rounded-2xl border border-slate-200 bg-gradient-to-r from-[#0b132b] via-[#132043] to-[#1e2f5b] p-6 text-white shadow-sm dark:border-slate-800">
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-300">Billing & Fee Management</p>
                <h1 className="mt-1 text-2xl font-bold">Pricing & Course Fees</h1>
                <p className="mt-1 text-sm text-slate-300">
                    Course fee management — Ye fees franchise ke wallet se deduct hoti hain jab wo student enroll karta hai
                </p>
            </div>

            {sp?.ok && <Banner ok={sp.ok} error={undefined} />}
            {sp?.error && <Banner ok={undefined} error={sp.error} />}

            {/* Category-wise Course Fee Editor */}
            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3 dark:border-slate-800">
                    <div>
                        <h2 className="text-base font-bold text-slate-900 dark:text-white">Category-wise Course Fee Editor</h2>
                        <p className="text-xs text-slate-500">Category select karein → fees edit karein → save + notify franchises</p>
                    </div>
                    <Link href="/admin/courses" className="text-xs font-semibold text-indigo-600 hover:underline dark:text-amber-400">
                        Manage Courses →
                    </Link>
                </div>

                {/* Category Selector */}
                <div className="mt-4">
                    <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Select Category</label>
                    <select
                        value={selectedCategoryId}
                        onChange={(e) => setSelectedCategoryId(e.target.value)}
                        className={input}
                    >
                        <option value="">— Category chunein —</option>
                        {categories.map((c) => (
                            <option key={c.id} value={c.id}>
                                {c.name} ({c.subCategories.reduce((a, s) => a + s.courses.length, 0)} courses)
                            </option>
                        ))}
                    </select>
                </div>

                {/* Fee Editor */}
                {selectedCategory && (
                    <form onSubmit={handleSave} className="mt-6 space-y-6">
                        {selectedCategory.subCategories.map((sub) => (
                            <div key={sub.id}>
                                <h3 className="text-sm font-bold text-slate-900 dark:text-white">{sub.name}</h3>
                                <div className="mt-2 overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-700">
                                    <table className="w-full text-sm">
                                        <thead className="bg-slate-50 text-left text-[10px] font-semibold uppercase tracking-wider text-slate-600 dark:bg-slate-800/70 dark:text-slate-300">
                                            <tr>
                                                <th className="px-3 py-2">Course</th>
                                                <th className="px-3 py-2 text-right">Duration</th>
                                                <th className="px-3 py-2 text-right">Admission</th>
                                                <th className="px-3 py-2 text-right">Certificate</th>
                                                <th className="px-3 py-2 text-right">Bags</th>
                                                <th className="px-3 py-2 text-right">Pen</th>
                                                <th className="px-3 py-2 text-right">Diary</th>
                                                <th className="px-3 py-2 text-right">Total</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                                            {sub.courses.map((c) => {
                                                const f = fees[c.id] ?? { admission: 0, certificate: 0, bags: 0, pen: 0, diary: 0 };
                                                const isDirty = dirtyCourses.has(c.id);
                                                const total = getTotal(c.id);
                                                const oldTotal = c.totalFeePaise / 100;

                                                return (
                                                    <tr key={c.id} className={isDirty ? "bg-amber-50 dark:bg-amber-950/20" : "hover:bg-slate-50 dark:hover:bg-slate-800/50"}>
                                                        <td className="px-3 py-2">
                                                            <p className="font-semibold text-slate-900 dark:text-white">{c.title}</p>
                                                            <p className="font-mono text-[10px] text-slate-400">{c.slug}</p>
                                                        </td>
                                                        <td className="px-3 py-2 text-right font-mono text-xs">{c.durationMonths} mo</td>
                                                        {(["admission", "certificate", "bags", "pen", "diary"] as const).map((field) => (
                                                            <td key={field} className="px-2 py-2">
                                                                <input
                                                                    type="number"
                                                                    min={0}
                                                                    step={100}
                                                                    value={f[field]}
                                                                    onChange={(e) => updateFee(c.id, field, e.target.value)}
                                                                    className={`w-20 rounded border px-2 py-1 text-right text-xs font-mono ${isDirty
                                                                            ? "border-amber-400 bg-amber-50 dark:border-amber-500/50 dark:bg-amber-950/30"
                                                                            : "border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-800"
                                                                        }`}
                                                                />
                                                            </td>
                                                        ))}
                                                        <td className="px-3 py-2 text-right">
                                                            <p className={`font-mono font-bold ${isDirty ? "text-amber-600 dark:text-amber-400" : "text-slate-900 dark:text-white"}`}>
                                                                {rs(total * 100)}
                                                            </p>
                                                            {isDirty && oldTotal !== total && (
                                                                <p className="text-[10px] text-slate-500">
                                                                    was {rs(oldTotal * 100)}
                                                                </p>
                                                            )}
                                                        </td>
                                                    </tr>
                                                );
                                            })}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        ))}

                        {selectedCategory.subCategories.length === 0 && (
                            <p className="py-4 text-center text-sm text-slate-500">Is category me koi sub-category nahi hai.</p>
                        )}

                        {/* Save Bar */}
                        {dirtyCourses.size > 0 && (
                            <div className="sticky bottom-4 rounded-xl border-2 border-amber-300 bg-amber-50 p-4 shadow-lg dark:border-amber-500/50 dark:bg-amber-950/30">
                                <div className="flex flex-wrap items-center justify-between gap-3">
                                    <div>
                                        <p className="text-sm font-bold text-amber-900 dark:text-amber-200">
                                            {dirtyCourses.size} course(s) modified
                                        </p>
                                        <p className="text-xs text-amber-800 dark:text-amber-300">
                                            Save karne par sab active franchises ko email notification jayega.
                                        </p>
                                    </div>
                                    <div className="flex gap-2">
                                        <input
                                            type="text"
                                            value={note}
                                            onChange={(e) => setNote(e.target.value)}
                                            placeholder="Optional note for franchise notification"
                                            className="w-64 rounded-lg border border-amber-300 bg-white px-3 py-2 text-sm dark:border-amber-500/50 dark:bg-slate-900"
                                        />
                                        <button
                                            type="submit"
                                            disabled={saving}
                                            className="rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 px-5 py-2.5 text-sm font-bold text-slate-950 hover:brightness-105 disabled:opacity-60"
                                        >
                                            {saving ? "Saving & Notifying..." : `Save & Notify ${dirtyCourses.size} Change(s)`}
                                        </button>
                                    </div>
                                </div>
                            </div>
                        )}
                    </form>
                )}

                {!selectedCategory && (
                    <div className="mt-6 rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 p-10 text-center dark:border-slate-700 dark:bg-slate-800/50">
                        <p className="text-sm text-slate-600 dark:text-slate-400">
                            Upar se category select karein fees edit karne ke liye.
                        </p>
                    </div>
                )}
            </section>

            {/* Price History */}
            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
                <h2 className="border-b border-slate-100 pb-3 text-base font-bold text-slate-900 dark:text-white dark:border-slate-800">
                    Global Price Revision History
                </h2>
                <div className="mt-4 overflow-x-auto">
                    <table className="w-full text-sm">
                        <thead className="bg-slate-50 text-left text-[11px] font-semibold uppercase tracking-wider text-slate-600 dark:bg-slate-800/70 dark:text-slate-300">
                            <tr>
                                <th className="px-3 py-2">Old</th>
                                <th className="px-3 py-2">New</th>
                                <th className="px-3 py-2">Changed</th>
                                <th className="px-3 py-2 text-right">Notice</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                            {priceHistory.map((h) => (
                                <tr key={h.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                                    <td className="px-3 py-2.5 font-mono text-xs text-slate-600 dark:text-slate-400">₹{(h.oldPaise / 100).toFixed(2)}</td>
                                    <td className="px-3 py-2.5 font-mono text-xs font-semibold text-slate-900 dark:text-white">₹{(h.newPaise / 100).toFixed(2)}</td>
                                    <td className="px-3 py-2.5 font-mono text-xs text-slate-500 dark:text-slate-400">
                                        {new Date(h.changedAt).toLocaleDateString("en-IN")}
                                    </td>
                                    <td className="px-3 py-2.5 text-right">
                                        <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${h.noticeSent
                                                ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300"
                                                : "bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300"
                                            }`}>
                                            {h.noticeSent ? "Sent" : "Pending"}
                                        </span>
                                    </td>
                                </tr>
                            ))}
                            {priceHistory.length === 0 && (
                                <tr><td colSpan={4} className="px-3 py-6 text-center text-sm text-slate-500">No price changes yet.</td></tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </section>
        </div>
    );
}