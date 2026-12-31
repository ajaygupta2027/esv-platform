-- CreateTable
CREATE TABLE "PaymentIntimation" (
    "id" TEXT NOT NULL,
    "franchiseId" TEXT NOT NULL,
    "amountPaise" INTEGER NOT NULL,
    "method" TEXT NOT NULL,
    "utr" TEXT NOT NULL,
    "paidOn" TIMESTAMP(3),
    "screenshotKey" TEXT,
    "status" TEXT NOT NULL,
    "adminNote" TEXT,
    "approvedBy" TEXT,
    "approvedAt" TIMESTAMP(3),
    "paymentId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PaymentIntimation_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "PaymentIntimation_franchiseId_status_idx" ON "PaymentIntimation"("franchiseId", "status");

-- AddForeignKey
ALTER TABLE "PaymentIntimation" ADD CONSTRAINT "PaymentIntimation_franchiseId_fkey" FOREIGN KEY ("franchiseId") REFERENCES "Franchise"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
