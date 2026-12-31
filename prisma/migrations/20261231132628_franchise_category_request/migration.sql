-- CreateTable
CREATE TABLE "FranchiseCategoryRequest" (
    "id" TEXT NOT NULL,
    "franchiseId" TEXT NOT NULL,
    "categoryId" TEXT NOT NULL,
    "feePaise" INTEGER NOT NULL,
    "status" TEXT NOT NULL,
    "requestedBy" TEXT NOT NULL,
    "approvedBy" TEXT,
    "approvedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FranchiseCategoryRequest_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "FranchiseCategoryRequest_franchiseId_status_idx" ON "FranchiseCategoryRequest"("franchiseId", "status");

-- AddForeignKey
ALTER TABLE "FranchiseCategoryRequest" ADD CONSTRAINT "FranchiseCategoryRequest_franchiseId_fkey" FOREIGN KEY ("franchiseId") REFERENCES "Franchise"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FranchiseCategoryRequest" ADD CONSTRAINT "FranchiseCategoryRequest_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "Category"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
