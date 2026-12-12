-- Reviews are one-way from now on: only SHIPPER -> CARRIER.
-- 1) Remove every review whose target is a shipper (i.e. written by a carrier).
DELETE FROM "Review" r
USING "User" u
WHERE r."targetId" = u."id"
  AND u."role" = 'SHIPPER';

-- 2) Shippers are customers and are never rated: reset their rating fields.
UPDATE "User"
SET "ratingAvg" = 0,
    "ratingCount" = 0
WHERE "role" = 'SHIPPER';
