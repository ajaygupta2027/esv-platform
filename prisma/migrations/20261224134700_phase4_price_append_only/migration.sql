/*
  Warnings:

  - A unique constraint covering the columns `[key,effectiveFrom]` on the table `PriceConfig` will be added. If there are existing duplicate values, this will fail.

*/
-- DropIndex
DROP INDEX "PriceConfig_key_key";

-- CreateIndex
CREATE UNIQUE INDEX "PriceConfig_key_effectiveFrom_key" ON "PriceConfig"("key", "effectiveFrom");
