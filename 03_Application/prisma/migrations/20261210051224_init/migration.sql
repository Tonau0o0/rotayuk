-- CreateEnum
CREATE TYPE "Role" AS ENUM ('CARRIER', 'SHIPPER', 'ADMIN');

-- CreateEnum
CREATE TYPE "VehicleType" AS ENUM ('TRUCK_TRAILER', 'TRUCK', 'LIGHT_TRUCK', 'PANEL_VAN');

-- CreateEnum
CREATE TYPE "PriceType" AS ENUM ('PER_M3', 'PER_KG', 'FIXED');

-- CreateEnum
CREATE TYPE "CargoType" AS ENUM ('GENERAL', 'PALLET', 'PARCEL', 'FURNITURE', 'FOOD', 'TEXTILE', 'ELECTRONICS', 'CONSTRUCTION');

-- CreateEnum
CREATE TYPE "ListingStatus" AS ENUM ('ACTIVE', 'FULL', 'CANCELLED', 'COMPLETED');

-- CreateEnum
CREATE TYPE "BookingStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED', 'CANCELLED', 'LOADED', 'IN_TRANSIT', 'DELIVERED');

-- CreateEnum
CREATE TYPE "NotificationType" AS ENUM ('BOOKING_REQUESTED', 'BOOKING_APPROVED', 'BOOKING_REJECTED', 'BOOKING_CANCELLED', 'BOOKING_STATUS_CHANGED', 'LISTING_FULL', 'LISTING_CANCELLED', 'REVIEW_RECEIVED');

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "phone" TEXT,
    "role" "Role" NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "ratingAvg" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "ratingCount" INTEGER NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Vehicle" (
    "id" TEXT NOT NULL,
    "carrierId" TEXT NOT NULL,
    "plate" TEXT NOT NULL,
    "type" "VehicleType" NOT NULL,
    "totalVolumeM3" DECIMAL(10,2) NOT NULL,
    "maxWeightKg" INTEGER NOT NULL,
    "lengthCm" INTEGER,
    "widthCm" INTEGER,
    "heightCm" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Vehicle_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CapacityListing" (
    "id" TEXT NOT NULL,
    "vehicleId" TEXT NOT NULL,
    "carrierId" TEXT NOT NULL,
    "originCity" TEXT NOT NULL,
    "destinationCity" TEXT NOT NULL,
    "stops" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "departureAt" TIMESTAMP(3) NOT NULL,
    "arrivalAt" TIMESTAMP(3) NOT NULL,
    "emptyVolumeM3" DECIMAL(10,2) NOT NULL,
    "emptyWeightKg" INTEGER NOT NULL,
    "remainingVolumeM3" DECIMAL(10,2) NOT NULL,
    "remainingWeightKg" INTEGER NOT NULL,
    "priceType" "PriceType" NOT NULL,
    "price" DECIMAL(12,2) NOT NULL,
    "acceptedCargoTypes" "CargoType"[] DEFAULT ARRAY[]::"CargoType"[],
    "status" "ListingStatus" NOT NULL DEFAULT 'ACTIVE',
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CapacityListing_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Booking" (
    "id" TEXT NOT NULL,
    "listingId" TEXT NOT NULL,
    "shipperId" TEXT NOT NULL,
    "volumeM3" DECIMAL(10,2) NOT NULL,
    "weightKg" INTEGER NOT NULL,
    "cargoType" "CargoType" NOT NULL,
    "isFragile" BOOLEAN NOT NULL DEFAULT false,
    "lengthCm" INTEGER,
    "widthCm" INTEGER,
    "heightCm" INTEGER,
    "description" TEXT,
    "offeredPrice" DECIMAL(12,2),
    "status" "BookingStatus" NOT NULL DEFAULT 'PENDING',
    "rejectionReason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Booking_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Review" (
    "id" TEXT NOT NULL,
    "bookingId" TEXT NOT NULL,
    "authorId" TEXT NOT NULL,
    "targetId" TEXT NOT NULL,
    "rating" INTEGER NOT NULL,
    "comment" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Review_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Notification" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "type" "NotificationType" NOT NULL,
    "message" TEXT NOT NULL,
    "link" TEXT,
    "isRead" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Notification_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE UNIQUE INDEX "Vehicle_plate_key" ON "Vehicle"("plate");

-- CreateIndex
CREATE INDEX "Vehicle_carrierId_idx" ON "Vehicle"("carrierId");

-- CreateIndex
CREATE INDEX "CapacityListing_originCity_destinationCity_departureAt_idx" ON "CapacityListing"("originCity", "destinationCity", "departureAt");

-- CreateIndex
CREATE INDEX "CapacityListing_status_departureAt_idx" ON "CapacityListing"("status", "departureAt");

-- CreateIndex
CREATE INDEX "CapacityListing_carrierId_idx" ON "CapacityListing"("carrierId");

-- CreateIndex
CREATE INDEX "Booking_listingId_status_idx" ON "Booking"("listingId", "status");

-- CreateIndex
CREATE INDEX "Booking_shipperId_idx" ON "Booking"("shipperId");

-- CreateIndex
CREATE INDEX "Review_targetId_idx" ON "Review"("targetId");

-- CreateIndex
CREATE UNIQUE INDEX "Review_bookingId_authorId_key" ON "Review"("bookingId", "authorId");

-- CreateIndex
CREATE INDEX "Notification_userId_isRead_createdAt_idx" ON "Notification"("userId", "isRead", "createdAt");

-- AddForeignKey
ALTER TABLE "Vehicle" ADD CONSTRAINT "Vehicle_carrierId_fkey" FOREIGN KEY ("carrierId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CapacityListing" ADD CONSTRAINT "CapacityListing_vehicleId_fkey" FOREIGN KEY ("vehicleId") REFERENCES "Vehicle"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CapacityListing" ADD CONSTRAINT "CapacityListing_carrierId_fkey" FOREIGN KEY ("carrierId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Booking" ADD CONSTRAINT "Booking_listingId_fkey" FOREIGN KEY ("listingId") REFERENCES "CapacityListing"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Booking" ADD CONSTRAINT "Booking_shipperId_fkey" FOREIGN KEY ("shipperId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Review" ADD CONSTRAINT "Review_bookingId_fkey" FOREIGN KEY ("bookingId") REFERENCES "Booking"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Review" ADD CONSTRAINT "Review_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Review" ADD CONSTRAINT "Review_targetId_fkey" FOREIGN KEY ("targetId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Notification" ADD CONSTRAINT "Notification_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- ---------------------------------------------------------------------------
-- Integrity guards (defense in depth against overbooking / invalid data).
-- The application already enforces these inside a row-locked transaction;
-- the database refuses any write that would violate them regardless.
-- ---------------------------------------------------------------------------
ALTER TABLE "CapacityListing"
  ADD CONSTRAINT "CapacityListing_remaining_non_negative"
    CHECK ("remainingVolumeM3" >= 0 AND "remainingWeightKg" >= 0),
  ADD CONSTRAINT "CapacityListing_remaining_within_empty"
    CHECK ("remainingVolumeM3" <= "emptyVolumeM3" AND "remainingWeightKg" <= "emptyWeightKg"),
  ADD CONSTRAINT "CapacityListing_empty_positive"
    CHECK ("emptyVolumeM3" > 0 AND "emptyWeightKg" > 0),
  ADD CONSTRAINT "CapacityListing_price_non_negative"
    CHECK ("price" >= 0),
  ADD CONSTRAINT "CapacityListing_dates_ordered"
    CHECK ("arrivalAt" >= "departureAt");

ALTER TABLE "Booking"
  ADD CONSTRAINT "Booking_cargo_positive"
    CHECK ("volumeM3" > 0 AND "weightKg" > 0);

ALTER TABLE "Vehicle"
  ADD CONSTRAINT "Vehicle_capacity_positive"
    CHECK ("totalVolumeM3" > 0 AND "maxWeightKg" > 0);

ALTER TABLE "Review"
  ADD CONSTRAINT "Review_rating_range"
    CHECK ("rating" BETWEEN 1 AND 5);