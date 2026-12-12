-- CreateEnum
CREATE TYPE "HostelGender" AS ENUM ('BOYS', 'GIRLS', 'UNISEX');

-- CreateEnum
CREATE TYPE "RoomType" AS ENUM ('SINGLE', 'SHARING', 'FLAT', 'PG');

-- AlterTable
ALTER TABLE "Listing" ADD COLUMN     "attachedBathroom" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "availableBeds" INTEGER,
ADD COLUMN     "deposit" DECIMAL(10,2),
ADD COLUMN     "foodAvailable" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "hostelGender" "HostelGender",
ADD COLUMN     "latitude" DOUBLE PRECISION,
ADD COLUMN     "laundryAvailable" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "longitude" DOUBLE PRECISION,
ADD COLUMN     "roomType" "RoomType",
ADD COLUMN     "wifiAvailable" BOOLEAN NOT NULL DEFAULT false;

-- CreateIndex
CREATE INDEX "Listing_hostelGender_idx" ON "Listing"("hostelGender");

-- CreateIndex
CREATE INDEX "Listing_roomType_idx" ON "Listing"("roomType");
