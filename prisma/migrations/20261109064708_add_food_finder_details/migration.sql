-- CreateEnum
CREATE TYPE "FoodType" AS ENUM ('RESTAURANT', 'CAFE', 'MESS', 'FAST_FOOD');

-- AlterTable
ALTER TABLE "Listing" ADD COLUMN     "closingTime" TEXT,
ADD COLUMN     "deliveryAvailable" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "foodType" "FoodType",
ADD COLUMN     "openingTime" TEXT;

-- CreateIndex
CREATE INDEX "Listing_foodType_idx" ON "Listing"("foodType");
