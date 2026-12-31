import { db } from "@/lib/infra/db";
import { getPriceConfig, getPriceHistory } from "@/modules/settings/service";
import PricingPageClient from "./pricing-client";

type Props = { searchParams: Promise<{ ok?: string; error?: string }> };

export default async function PricingPage({ searchParams }: Props) {
  const [priceConfig, priceHistory, categories] = await Promise.all([
    getPriceConfig(),
    getPriceHistory(),
    db.category.findMany({
      where: { active: true },
      include: {
        subCategories: {
          where: { active: true },
          include: {
            courses: { where: { active: true }, orderBy: { title: "asc" } },
          },
          orderBy: { order: "asc" },
        },
      },
      orderBy: { order: "asc" },
    }),
  ]);

  return <PricingPageClient searchParams={searchParams} categories={categories as any} priceConfig={priceConfig} priceHistory={priceHistory} />;
}