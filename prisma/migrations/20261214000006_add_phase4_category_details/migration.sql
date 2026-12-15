ALTER TYPE "ListingCategory" ADD VALUE 'LOCAL_SERVICE';

CREATE TYPE "EducationLevel" AS ENUM ('SCHOOL', 'COLLEGE', 'INSTITUTE');
CREATE TYPE "ListingAvailability" AS ENUM (
    'AVAILABLE',
    'UNAVAILABLE',
    'CONTACT_FOR_AVAILABILITY'
);
CREATE TYPE "PriceRange" AS ENUM ('BUDGET', 'MODERATE', 'PREMIUM');
CREATE TYPE "TeachingMode" AS ENUM ('ONLINE', 'OFFLINE', 'BOTH');
CREATE TYPE "JobType" AS ENUM (
    'FULL_TIME',
    'PART_TIME',
    'INTERNSHIP',
    'CONTRACT',
    'FREELANCE'
);

ALTER TABLE "Listing"
ADD COLUMN "availabilityStatus" "ListingAvailability"
NOT NULL DEFAULT 'CONTACT_FOR_AVAILABILITY',
ADD COLUMN "roomSharingOptions" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
ADD COLUMN "hostelRules" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
ADD COLUMN "hostelFacilities" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
ADD COLUMN "rentalRules" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
ADD COLUMN "cuisine" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
ADD COLUMN "menuItems" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
ADD COLUMN "priceRange" "PriceRange",
ADD COLUMN "educationLevel" "EducationLevel",
ADD COLUMN "admissionInfo" TEXT,
ADD COLUMN "eligibility" TEXT,
ADD COLUMN "contactEmail" TEXT,
ADD COLUMN "subjects" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
ADD COLUMN "classLevels" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
ADD COLUMN "tutorQualifications" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
ADD COLUMN "teachingMode" "TeachingMode",
ADD COLUMN "tutorExperience" INTEGER,
ADD COLUMN "tutorAvailability" TEXT,
ADD COLUMN "companyName" TEXT,
ADD COLUMN "salaryMin" DECIMAL(10,2),
ADD COLUMN "salaryMax" DECIMAL(10,2),
ADD COLUMN "jobType" "JobType",
ADD COLUMN "skills" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
ADD COLUMN "qualifications" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
ADD COLUMN "applicationDeadline" TIMESTAMP(3),
ADD COLUMN "applicationInstructions" TEXT,
ADD COLUMN "applicationUrl" TEXT,
ADD COLUMN "applicationEmail" TEXT,
ADD COLUMN "serviceCategories" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
ADD COLUMN "serviceArea" TEXT,
ADD COLUMN "serviceAvailability" TEXT;

CREATE INDEX "Listing_availabilityStatus_idx"
ON "Listing"("availabilityStatus");

CREATE INDEX "Listing_educationLevel_idx"
ON "Listing"("educationLevel");

CREATE INDEX "Listing_teachingMode_idx"
ON "Listing"("teachingMode");

CREATE INDEX "Listing_jobType_idx"
ON "Listing"("jobType");

CREATE INDEX "Listing_priceRange_idx"
ON "Listing"("priceRange");
