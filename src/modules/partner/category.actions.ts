"use server";

import { db } from "@/lib/infra/db";
import { requireRoles } from "@/modules/auth/guard";
import { emit } from "@/modules/notification/service";

export type CategoryRequestState = { ok?: boolean; error?: string } | null;

export async function requestCategoryAction(_prev: CategoryRequestState, formData: FormData): Promise<CategoryRequestState> {
  try {
    const { userId } = await requireRoles("FRANCHISE");
    const franchiseId = String(formData.get("franchiseId"));
    const categoryId = String(formData.get("categoryId"));
    const additionalFeePaise = Number(formData.get("additionalFee"));

    const me = await db.user.findUnique({ where: { id: userId }, select: { franchiseId: true } });
    if (!me?.franchiseId || me.franchiseId !== franchiseId) {
      return { error: "Franchise mismatch." };
    }

    const franchise = await db.franchise.findUnique({
      where: { id: franchiseId },
      select: { registeredCategories: true, wallet: { select: { id: true, balancePaise: true, isFrozen: true } } },
    });

    if (!franchise) return { error: "Franchise nahi mila." };
    if (franchise.wallet?.isFrozen) return { error: "Wallet frozen hai." };

    const registeredIds = (franchise.registeredCategories as string[]) ?? [];
    if (registeredIds.includes(categoryId)) {
      return { error: "Ye category already registered hai." };
    }

    if ((franchise.wallet?.balancePaise ?? 0) < additionalFeePaise) {
      return { error: `Wallet me ₹${(additionalFeePaise / 100).toLocaleString("en-IN")} chahiye. Pehle recharge karein.` };
    }

    // Create pending request
    await db.franchiseCategoryRequest.create({
      data: {
        franchiseId,
        categoryId,
        feePaise: additionalFeePaise,
        status: "PENDING",
        requestedBy: userId,
      },
    });

    await emit("category.requested", {
      franchiseId,
      categoryId,
      feePaise: additionalFeePaise,
    });

    return { ok: true };
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Request fail hui.";
    return { error: msg };
  }
}