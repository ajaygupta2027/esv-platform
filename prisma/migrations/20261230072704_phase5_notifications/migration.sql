/*
  Warnings:

  - Changed the type of `channel` on the `NotificationLog` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.
  - Changed the type of `channel` on the `NotificationTemplate` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.

*/
-- AlterEnum
ALTER TYPE "DeliveryStatus" ADD VALUE 'SKIPPED';

-- DropIndex
DROP INDEX "NotificationLog_eventKey_status_idx";

-- AlterTable
ALTER TABLE "NotificationLog" ADD COLUMN     "bodySnapshot" TEXT,
ADD COLUMN     "subjectSnapshot" TEXT,
DROP COLUMN "channel",
ADD COLUMN     "channel" TEXT NOT NULL,
ALTER COLUMN "attempts" SET DEFAULT 1;

-- AlterTable
ALTER TABLE "NotificationTemplate" DROP COLUMN "channel",
ADD COLUMN     "channel" TEXT NOT NULL;

-- CreateTable
CREATE TABLE "AppNotification" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "eventKey" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "readAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AppNotification_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "AppNotification_userId_readAt_idx" ON "AppNotification"("userId", "readAt");

-- CreateIndex
CREATE UNIQUE INDEX "NotificationTemplate_channel_eventKey_key" ON "NotificationTemplate"("channel", "eventKey");
