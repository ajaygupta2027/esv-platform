import type { Metadata } from "next";
import { db } from "@/lib/infra/db";
import { ApplyForm } from "@/components/public/apply-form";

export const metadata: Metadata = {
  title: "Franchise application",
  description:
    "Apne institute ko EduSkillVision centre banayein. Online apply karein — review 3-5 working din me.",
};

export default async function ApplyPage() {
  const categories = (
    await db.course.groupBy({ by: ["category"], where: { active: true } })
  ).map((c) => c.category);

  return (
    <main className="mx-auto max-w-6xl px-4 py-16">
      <div className="grid gap-10 lg:grid-cols-[1fr_1.4fr]">
        <aside>
          <h1 className="font-display text-3xl font-bold text-navy-900">
            Franchise ke liye apply karein
          </h1>
          <p className="mt-3 text-sm leading-6 text-navy-700/80">
            ESV centre banne par aapko affiliation certificate, partner portal aur
            certificate generation ki suvidha milti hai. Model simple hai: wallet
            recharge karo, jitne certificates generate karo utna hi deduct hota
            hai - koi hidden franchise fee nahi.
          </p>
          <ol className="mt-6 space-y-3 text-sm text-navy-700/90">
            <li>
              <b>1.</b> Form bharein - 2 minute lagte hain.
            </li>
            <li>
              <b>2.</b> Team 3-5 working din me review karti hai (zaroorat par
              call/document mangwaya jata hai).
            </li>
            <li>
              <b>3.</b> Approval par affiliation certificate + portal credentials
              milte hain.
            </li>
          </ol>
          <p className="mt-6 rounded-lg bg-paper p-4 text-xs leading-5 text-navy-700/70">
            Application ka status <b>/franchise/status</b> par Application ID se
            kabhi bhi dekh sakte hain.
          </p>
        </aside>
        <ApplyForm categories={categories} />
      </div>
    </main>
  );
}
