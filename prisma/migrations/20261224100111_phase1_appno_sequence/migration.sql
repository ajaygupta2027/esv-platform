/*
  Warnings:

  - A unique constraint covering the columns `[applicationNo]` on the table `Franchise` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterTable
ALTER TABLE "Franchise" ADD COLUMN     "applicationNo" TEXT;

-- CreateTable
CREATE TABLE "sequences" (
    "key" TEXT NOT NULL,
    "value" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "sequences_pkey" PRIMARY KEY ("key")
);

-- CreateIndex
CREATE UNIQUE INDEX "Franchise_applicationNo_key" ON "Franchise"("applicationNo");
