-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "Role" AS ENUM ('SHIPPER', 'CARRIER', 'ADMIN');

-- CreateEnum
CREATE TYPE "BodyType" AS ENUM ('FRIGORIFIK', 'TENTELI', 'DAMPERLI', 'ADR', 'ACIK');

-- CreateEnum
CREATE TYPE "CargoType" AS ENUM ('GENEL', 'GIDA', 'DONMUS_GIDA', 'TEKSTIL', 'INSAAT', 'DOKME', 'MAKINE', 'TEHLIKELI_MADDE');

-- CreateEnum
CREATE TYPE "VerificationStatus" AS ENUM ('PENDING', 'VERIFIED', 'REJECTED');

-- CreateEnum
CREATE TYPE "ShipmentStatus" AS ENUM ('TASLAK', 'ILAN_ACIK', 'TEKLIF_BEKLIYOR', 'ESLESTI', 'YOLDA', 'TESLIM_EDILDI', 'TAMAMLANDI', 'IPTAL_EDILDI');

-- CreateEnum
CREATE TYPE "VehicleListingStatus" AS ENUM ('ACTIVE', 'MATCHED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "OfferDirection" AS ENUM ('CARRIER_OFFER', 'SHIPPER_REQUEST');

-- CreateEnum
CREATE TYPE "OfferStatus" AS ENUM ('PENDING', 'ACCEPTED', 'REJECTED', 'WITHDRAWN');

-- CreateEnum
CREATE TYPE "DelayReason" AS ENUM ('ARIZA', 'KAZA', 'HAVA_MUHALEFETI');

-- CreateEnum
CREATE TYPE "RadarType" AS ENUM ('FIXED_RADAR', 'CHECKPOINT');

-- CreateEnum
CREATE TYPE "DataSource" AS ENUM ('SYNTHETIC', 'COMMUNITY');

-- CreateEnum
CREATE TYPE "NotificationType" AS ENUM ('OFFER_RECEIVED', 'OFFER_ACCEPTED', 'OFFER_REJECTED', 'SHIPMENT_DEPARTED', 'SHIPMENT_DELIVERED', 'SHIPMENT_CANCELLED', 'DELIVERY_CODE_LOCKED', 'DELAY_REPORTED', 'REVIEW_RECEIVED', 'VEHICLE_VERIFICATION');

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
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
    "bodyType" "BodyType" NOT NULL,
    "maxTonnage" DECIMAL(4,1) NOT NULL,
    "coolingMinC" INTEGER,
    "coolingMaxC" INTEGER,
    "documentNo" TEXT NOT NULL,
    "verificationStatus" "VerificationStatus" NOT NULL DEFAULT 'PENDING',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Vehicle_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LoadListing" (
    "id" TEXT NOT NULL,
    "listingNo" SERIAL NOT NULL,
    "shipperId" TEXT NOT NULL,
    "originCity" TEXT NOT NULL,
    "destinationCity" TEXT NOT NULL,
    "cargoType" "CargoType" NOT NULL,
    "weightTons" DECIMAL(4,1) NOT NULL,
    "loadingAt" TIMESTAMP(3) NOT NULL,
    "requiredBodyType" "BodyType",
    "requiresColdChain" BOOLEAN NOT NULL DEFAULT false,
    "requiredTempC" INTEGER,
    "requiresAdr" BOOLEAN NOT NULL DEFAULT false,
    "notes" TEXT,
    "status" "ShipmentStatus" NOT NULL DEFAULT 'ILAN_ACIK',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "LoadListing_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "VehicleListing" (
    "id" TEXT NOT NULL,
    "listingNo" SERIAL NOT NULL,
    "carrierId" TEXT NOT NULL,
    "vehicleId" TEXT NOT NULL,
    "originCity" TEXT NOT NULL,
    "destinationCity" TEXT NOT NULL,
    "availableFrom" TIMESTAMP(3) NOT NULL,
    "availableTo" TIMESTAMP(3) NOT NULL,
    "status" "VehicleListingStatus" NOT NULL DEFAULT 'ACTIVE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "VehicleListing_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Offer" (
    "id" TEXT NOT NULL,
    "direction" "OfferDirection" NOT NULL,
    "loadId" TEXT NOT NULL,
    "vehicleId" TEXT NOT NULL,
    "vehicleListingId" TEXT,
    "carrierId" TEXT NOT NULL,
    "shipperId" TEXT NOT NULL,
    "status" "OfferStatus" NOT NULL DEFAULT 'PENDING',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Offer_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Shipment" (
    "id" TEXT NOT NULL,
    "loadId" TEXT NOT NULL,
    "offerId" TEXT NOT NULL,
    "shipperId" TEXT NOT NULL,
    "carrierId" TEXT NOT NULL,
    "vehicleId" TEXT NOT NULL,
    "deliveryCode" TEXT NOT NULL,
    "failedCodeAttempts" INTEGER NOT NULL DEFAULT 0,
    "matchedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "departedAt" TIMESTAMP(3),
    "deliveredAt" TIMESTAMP(3),
    "completedAt" TIMESTAMP(3),
    "cancelledAt" TIMESTAMP(3),
    "cancelReason" TEXT,

    CONSTRAINT "Shipment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LocationPing" (
    "id" TEXT NOT NULL,
    "shipmentId" TEXT NOT NULL,
    "lat" DOUBLE PRECISION NOT NULL,
    "lng" DOUBLE PRECISION NOT NULL,
    "recordedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "LocationPing_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DelayReport" (
    "id" TEXT NOT NULL,
    "shipmentId" TEXT NOT NULL,
    "reason" "DelayReason" NOT NULL,
    "minutes" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DelayReport_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Review" (
    "id" TEXT NOT NULL,
    "shipmentId" TEXT NOT NULL,
    "authorId" TEXT NOT NULL,
    "targetId" TEXT NOT NULL,
    "rating" INTEGER NOT NULL,
    "comment" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Review_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RestStop" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "lat" DOUBLE PRECISION NOT NULL,
    "lng" DOUBLE PRECISION NOT NULL,
    "source" "DataSource" NOT NULL DEFAULT 'SYNTHETIC',

    CONSTRAINT "RestStop_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RadarPoint" (
    "id" TEXT NOT NULL,
    "type" "RadarType" NOT NULL,
    "lat" DOUBLE PRECISION NOT NULL,
    "lng" DOUBLE PRECISION NOT NULL,
    "speedLimit" INTEGER,
    "description" TEXT,
    "source" "DataSource" NOT NULL DEFAULT 'COMMUNITY',
    "status" "VerificationStatus" NOT NULL DEFAULT 'PENDING',
    "reportedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "RadarPoint_pkey" PRIMARY KEY ("id")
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
CREATE INDEX "User_role_ratingAvg_idx" ON "User"("role", "ratingAvg");

-- CreateIndex
CREATE UNIQUE INDEX "Vehicle_plate_key" ON "Vehicle"("plate");

-- CreateIndex
CREATE INDEX "Vehicle_carrierId_idx" ON "Vehicle"("carrierId");

-- CreateIndex
CREATE INDEX "Vehicle_bodyType_maxTonnage_idx" ON "Vehicle"("bodyType", "maxTonnage");

-- CreateIndex
CREATE UNIQUE INDEX "LoadListing_listingNo_key" ON "LoadListing"("listingNo");

-- CreateIndex
CREATE INDEX "LoadListing_status_originCity_destinationCity_loadingAt_idx" ON "LoadListing"("status", "originCity", "destinationCity", "loadingAt");

-- CreateIndex
CREATE INDEX "LoadListing_status_loadingAt_idx" ON "LoadListing"("status", "loadingAt");

-- CreateIndex
CREATE INDEX "LoadListing_shipperId_idx" ON "LoadListing"("shipperId");

-- CreateIndex
CREATE UNIQUE INDEX "VehicleListing_listingNo_key" ON "VehicleListing"("listingNo");

-- CreateIndex
CREATE INDEX "VehicleListing_status_originCity_destinationCity_availableF_idx" ON "VehicleListing"("status", "originCity", "destinationCity", "availableFrom");

-- CreateIndex
CREATE INDEX "VehicleListing_status_availableFrom_idx" ON "VehicleListing"("status", "availableFrom");

-- CreateIndex
CREATE INDEX "VehicleListing_carrierId_idx" ON "VehicleListing"("carrierId");

-- CreateIndex
CREATE INDEX "Offer_loadId_status_idx" ON "Offer"("loadId", "status");

-- CreateIndex
CREATE INDEX "Offer_vehicleListingId_status_idx" ON "Offer"("vehicleListingId", "status");

-- CreateIndex
CREATE INDEX "Offer_carrierId_status_idx" ON "Offer"("carrierId", "status");

-- CreateIndex
CREATE INDEX "Offer_shipperId_status_idx" ON "Offer"("shipperId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "Shipment_loadId_key" ON "Shipment"("loadId");

-- CreateIndex
CREATE UNIQUE INDEX "Shipment_offerId_key" ON "Shipment"("offerId");

-- CreateIndex
CREATE INDEX "Shipment_shipperId_idx" ON "Shipment"("shipperId");

-- CreateIndex
CREATE INDEX "Shipment_carrierId_idx" ON "Shipment"("carrierId");

-- CreateIndex
CREATE INDEX "LocationPing_shipmentId_recordedAt_idx" ON "LocationPing"("shipmentId", "recordedAt");

-- CreateIndex
CREATE INDEX "DelayReport_shipmentId_createdAt_idx" ON "DelayReport"("shipmentId", "createdAt");

-- CreateIndex
CREATE INDEX "Review_targetId_idx" ON "Review"("targetId");

-- CreateIndex
CREATE UNIQUE INDEX "Review_shipmentId_authorId_key" ON "Review"("shipmentId", "authorId");

-- CreateIndex
CREATE INDEX "RadarPoint_status_idx" ON "RadarPoint"("status");

-- CreateIndex
CREATE INDEX "Notification_userId_isRead_createdAt_idx" ON "Notification"("userId", "isRead", "createdAt");

-- AddForeignKey
ALTER TABLE "Vehicle" ADD CONSTRAINT "Vehicle_carrierId_fkey" FOREIGN KEY ("carrierId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LoadListing" ADD CONSTRAINT "LoadListing_shipperId_fkey" FOREIGN KEY ("shipperId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VehicleListing" ADD CONSTRAINT "VehicleListing_carrierId_fkey" FOREIGN KEY ("carrierId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VehicleListing" ADD CONSTRAINT "VehicleListing_vehicleId_fkey" FOREIGN KEY ("vehicleId") REFERENCES "Vehicle"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Offer" ADD CONSTRAINT "Offer_loadId_fkey" FOREIGN KEY ("loadId") REFERENCES "LoadListing"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Offer" ADD CONSTRAINT "Offer_vehicleId_fkey" FOREIGN KEY ("vehicleId") REFERENCES "Vehicle"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Offer" ADD CONSTRAINT "Offer_vehicleListingId_fkey" FOREIGN KEY ("vehicleListingId") REFERENCES "VehicleListing"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Offer" ADD CONSTRAINT "Offer_carrierId_fkey" FOREIGN KEY ("carrierId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Offer" ADD CONSTRAINT "Offer_shipperId_fkey" FOREIGN KEY ("shipperId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Shipment" ADD CONSTRAINT "Shipment_loadId_fkey" FOREIGN KEY ("loadId") REFERENCES "LoadListing"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Shipment" ADD CONSTRAINT "Shipment_offerId_fkey" FOREIGN KEY ("offerId") REFERENCES "Offer"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Shipment" ADD CONSTRAINT "Shipment_shipperId_fkey" FOREIGN KEY ("shipperId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Shipment" ADD CONSTRAINT "Shipment_carrierId_fkey" FOREIGN KEY ("carrierId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Shipment" ADD CONSTRAINT "Shipment_vehicleId_fkey" FOREIGN KEY ("vehicleId") REFERENCES "Vehicle"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LocationPing" ADD CONSTRAINT "LocationPing_shipmentId_fkey" FOREIGN KEY ("shipmentId") REFERENCES "Shipment"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DelayReport" ADD CONSTRAINT "DelayReport_shipmentId_fkey" FOREIGN KEY ("shipmentId") REFERENCES "Shipment"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Review" ADD CONSTRAINT "Review_shipmentId_fkey" FOREIGN KEY ("shipmentId") REFERENCES "Shipment"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Review" ADD CONSTRAINT "Review_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Review" ADD CONSTRAINT "Review_targetId_fkey" FOREIGN KEY ("targetId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RadarPoint" ADD CONSTRAINT "RadarPoint_reportedById_fkey" FOREIGN KEY ("reportedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Notification" ADD CONSTRAINT "Notification_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

