-- AlterTable
ALTER TABLE "Franchise" ADD COLUMN     "registeredCategories" JSONB NOT NULL DEFAULT '[]';
