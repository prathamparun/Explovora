-- AlterTable
ALTER TABLE "ItineraryStop" ADD COLUMN     "visitStartTime" TEXT,
ADD COLUMN     "waitingDurationMinutes" INTEGER NOT NULL DEFAULT 0;
