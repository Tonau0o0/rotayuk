-- CreateEnum
CREATE TYPE "VehicleBlockReason" AS ENUM ('RENTED', 'MAINTENANCE', 'OTHER');

-- AlterEnum
ALTER TYPE "ListingStatus" ADD VALUE 'INACTIVE';

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "bio" TEXT,
ADD COLUMN     "city" TEXT,
ADD COLUMN     "companyName" TEXT,
ADD COLUMN     "logoKey" TEXT;

-- AlterTable
ALTER TABLE "CapacityListing" ADD COLUMN     "inactiveReason" "VehicleBlockReason",
ADD COLUMN     "inactiveUntil" TIMESTAMP(3);

-- CreateTable
CREATE TABLE "VehiclePhoto" (
    "id" TEXT NOT NULL,
    "vehicleId" TEXT NOT NULL,
    "storageKey" TEXT NOT NULL,
    "isCover" BOOLEAN NOT NULL DEFAULT false,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "VehiclePhoto_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "VehicleBlock" (
    "id" TEXT NOT NULL,
    "vehicleId" TEXT NOT NULL,
    "startAt" TIMESTAMP(3) NOT NULL,
    "endAt" TIMESTAMP(3) NOT NULL,
    "reason" "VehicleBlockReason" NOT NULL,
    "note" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "VehicleBlock_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "VehiclePhoto_storageKey_key" ON "VehiclePhoto"("storageKey");

-- CreateIndex
CREATE INDEX "VehiclePhoto_vehicleId_sortOrder_idx" ON "VehiclePhoto"("vehicleId", "sortOrder");

-- CreateIndex
CREATE INDEX "VehicleBlock_vehicleId_startAt_endAt_idx" ON "VehicleBlock"("vehicleId", "startAt", "endAt");

-- CreateIndex
CREATE INDEX "CapacityListing_vehicleId_status_idx" ON "CapacityListing"("vehicleId", "status");

-- AddForeignKey
ALTER TABLE "VehiclePhoto" ADD CONSTRAINT "VehiclePhoto_vehicleId_fkey" FOREIGN KEY ("vehicleId") REFERENCES "Vehicle"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VehicleBlock" ADD CONSTRAINT "VehicleBlock_vehicleId_fkey" FOREIGN KEY ("vehicleId") REFERENCES "Vehicle"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- ---------------------------------------------------------------------------
-- Hand-written integrity constraints (Prisma does not model CHECK constraints)
-- ---------------------------------------------------------------------------
ALTER TABLE "VehicleBlock" ADD CONSTRAINT "VehicleBlock_range_check" CHECK ("endAt" > "startAt");
ALTER TABLE "VehiclePhoto" ADD CONSTRAINT "VehiclePhoto_sortOrder_check" CHECK ("sortOrder" >= 0);
ALTER TABLE "User" ADD CONSTRAINT "User_bio_length_check" CHECK ("bio" IS NULL OR char_length("bio") <= 500);
