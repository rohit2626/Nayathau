-- CreateEnum
CREATE TYPE "CollegeType" AS ENUM ('GOVERNMENT', 'PRIVATE', 'COMMUNITY');

-- AlterTable
ALTER TABLE "Listing" ADD COLUMN     "affiliation" TEXT,
ADD COLUMN     "collegeFacilities" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "collegeType" "CollegeType",
ADD COLUMN     "establishedYear" INTEGER,
ADD COLUMN     "programs" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "website" TEXT;

-- CreateIndex
CREATE INDEX "Listing_collegeType_idx" ON "Listing"("collegeType");

-- CreateIndex
CREATE INDEX "Listing_affiliation_idx" ON "Listing"("affiliation");
