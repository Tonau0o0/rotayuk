-- CR-01: kilitlenen teslim kodunun yük sahibi tarafından yenilenmesi
ALTER TYPE "NotificationType" ADD VALUE 'DELIVERY_CODE_RENEWED';
ALTER TABLE "Shipment" ADD COLUMN "codeRenewals" INTEGER NOT NULL DEFAULT 0;
