
import { notFound } from "next/navigation";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { verifySession } from "@/lib/auth";
import EnquiryForm from "@/components/listings/EnquiryForm";
import ReportListingForm from "@/components/listings/ReportListingForm";
import VerificationRequestForm from "@/components/listings/VerificationRequestForm";

export const instant = false;

type Props = {
  params: Promise<{ id: string }>;
};

function formatMoney(value: unknown) {
  if (value === null || value === undefined || value === "") {
    return "Contact for price";
  }

  return `NPR ${Number(value).toLocaleString("en-IN")}`;
}

function formatLabel(value: string | null | undefined) {
  if (!value) return "";

  return value
    .split("_")
    .map((word) => word.charAt(0) + word.slice(1).toLowerCase())
    .join(" ");
}

function formatList(values: string[] | null | undefined) {
  return values?.length ? values.join(", ") : "Not provided";
}

function formatTime(value: string | null | undefined) {
  if (!value) return "Not provided";

  const [hours, minutes] = value.split(":").map(Number);

  if (
    !Number.isInteger(hours) ||
    !Number.isInteger(minutes) ||
    hours < 0 ||
    hours > 23 ||
    minutes < 0 ||
    minutes > 59
  ) {
    return value;
  }

  const period = hours >= 12 ? "PM" : "AM";
  const displayHours = hours % 12 || 12;

  return `${displayHours}:${String(minutes).padStart(2, "0")} ${period}`;
}

function getWhatsAppLink(phone: string | null) {
  if (!phone) return null;

  let digits = phone.replace(/\D/g, "");

  if (digits.length === 10 && digits.startsWith("9")) {
    digits = `977${digits}`;
  }

  if (digits.length < 8) return null;

  return `https://wa.me/${digits}`;
}

export default async function ListingDetailsPage({ params }: Props) {
  const { id } = await params;
  const session = await verifySession();

  const listing = await prisma.listing.findFirst({
    where: {
      id,
      status: "APPROVED",
    },
    include: {
      owner: {
        select: {
          name: true,
          phone: true,
        },
      },
    },
  });

  if (!listing) {
    notFound();
  }

  const isOwner = session?.userId === listing.ownerId;

  const images =
    listing.images.length > 0
      ? listing.images
      : listing.image
        ? [listing.image]
        : [];

  const contactPhone = listing.phone || listing.owner.phone;
  const whatsappLink = getWhatsAppLink(contactPhone);

  const isAccommodation =
    listing.category === "HOSTEL" || listing.category === "ROOM";

  const isFood = listing.category === "FOOD";

  const hasCoordinates =
    listing.latitude !== null &&
    listing.latitude !== undefined &&
    listing.longitude !== null &&
    listing.longitude !== undefined;

  const googleMapsLink = hasCoordinates
    ? `https://www.google.com/maps?q=${listing.latitude},${listing.longitude}`
    : null;

  const facilities = [
    {
      name: "Food Available",
      available: listing.foodAvailable,
    },
    {
      name: "Wi-Fi Available",
      available: listing.wifiAvailable,
    },
    {
      name: "Attached Bathroom",
      available: listing.attachedBathroom,
    },
    {
      name: "Laundry Available",
      available: listing.laundryAvailable,
    },
  ];

  const categoryDetails: Array<{
    label: string;
    value: string;
  }> = [];

  if (listing.category === "COLLEGE") {
    categoryDetails.push(
      {
        label: "Education Level",
        value: formatLabel(listing.educationLevel),
      },
      {
        label: "Programs / Courses",
        value: formatList(listing.programs),
      },
      {
        label: "Facilities",
        value: formatList(listing.collegeFacilities),
      },
      {
        label: "Admission Information",
        value: listing.admissionInfo || "Not provided",
      },
      {
        label: "Eligibility",
        value: listing.eligibility || "Not provided",
      },
      {
        label: "Affiliation",
        value: listing.affiliation || "Not provided",
      },
      {
        label: "Website",
        value: listing.website || "Not provided",
      },
      {
        label: "Contact Email",
        value: listing.contactEmail || "Not provided",
      }
    );
  }

  if (listing.category === "HOSTEL") {
    categoryDetails.push(
      {
        label: "Room Sharing Options",
        value: formatList(listing.roomSharingOptions),
      },
      {
        label: "Additional Facilities",
        value: formatList(listing.hostelFacilities),
      },
      {
        label: "Rules and Restrictions",
        value: formatList(listing.hostelRules),
      }
    );
  }

  if (listing.category === "ROOM") {
    categoryDetails.push({
      label: "Rental Rules and Conditions",
      value: formatList(listing.rentalRules),
    });
  }

  if (listing.category === "FOOD") {
    categoryDetails.push(
      {
        label: "Cuisine",
        value: formatList(listing.cuisine),
      },
      {
        label: "Menu / Food Items",
        value: formatList(listing.menuItems),
      },
      {
        label: "Price Range",
        value: formatLabel(listing.priceRange),
      }
    );
  }

  if (listing.category === "TUITION") {
    categoryDetails.push(
      {
        label: "Subjects",
        value: formatList(listing.subjects),
      },
      {
        label: "Class Levels",
        value: formatList(listing.classLevels),
      },
      {
        label: "Qualifications",
        value: formatList(listing.tutorQualifications),
      },
      {
        label: "Teaching Mode",
        value: formatLabel(listing.teachingMode),
      },
      {
        label: "Experience",
        value:
          listing.tutorExperience === null
            ? "Not provided"
            : `${listing.tutorExperience} years`,
      },
      {
        label: "Availability",
        value: listing.tutorAvailability || "Not provided",
      }
    );
  }

  if (listing.category === "JOB") {
    categoryDetails.push(
      {
        label: "Company",
        value: listing.companyName || "Not provided",
      },
      {
        label: "Job Type",
        value: formatLabel(listing.jobType),
      },
      {
        label: "Salary Range",
        value:
          listing.salaryMin !== null || listing.salaryMax !== null
            ? `NPR ${listing.salaryMin ?? "?"} - ${listing.salaryMax ?? "?"}`
            : "Contact for salary",
      },
      {
        label: "Required Skills",
        value: formatList(listing.skills),
      },
      {
        label: "Qualifications",
        value: formatList(listing.qualifications),
      },
      {
        label: "Application Deadline",
        value: listing.applicationDeadline
          ? new Date(listing.applicationDeadline).toLocaleString()
          : "Not provided",
      },
      {
        label: "Application Instructions",
        value:
          listing.applicationInstructions || "Not provided",
      },
      {
        label: "Application URL",
        value: listing.applicationUrl || "Not provided",
      },
      {
        label: "Application Email",
        value: listing.applicationEmail || "Not provided",
      }
    );
  }

  if (listing.category === "LOCAL_SERVICE") {
    categoryDetails.push(
      {
        label: "Service Categories",
        value: formatList(listing.serviceCategories),
      },
      {
        label: "Service Area",
        value: listing.serviceArea || "Not provided",
      },
      {
        label: "Availability",
        value: listing.serviceAvailability || "Not provided",
      }
    );
  }

  return (
    <main className="min-h-screen bg-gray-50 px-4 py-8 text-[#111111] sm:px-5 sm:py-12">
      <div className="mx-auto max-w-5xl">
        <Link
          href="/listings"
          className="mb-6 inline-block font-semibold text-[#1877F2] hover:underline"
        >
          ← Back to Listings
        </Link>

        <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
          {/* Complete Image Gallery */}
          {images.length > 0 ? (
            <div className="bg-gray-100 p-3">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {images.map((image, index) => (
                  <a
                    key={`${image}-${index}`}
                    href={image}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`group relative block overflow-hidden rounded-xl bg-gray-200 ${
                      index === 0
                        ? "col-span-2 aspect-[16/9] sm:col-span-2 sm:row-span-2 sm:aspect-auto"
                        : "aspect-[4/3]"
                    }`}
                  >
                    <img
                      src={image}
                      alt={`${listing.title} - Photo ${index + 1}`}
                      loading={index === 0 ? "eager" : "lazy"}
                      className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                    />

                    <div className="absolute bottom-2 right-2 rounded-lg bg-black/70 px-3 py-1 text-xs font-semibold text-white">
                      Photo {index + 1}
                    </div>
                  </a>
                ))}
              </div>

              <p className="mt-3 text-center text-xs font-medium text-gray-500">
                {images.length} {images.length === 1 ? "Photo" : "Photos"} •
                Click any photo to view full size
              </p>
            </div>
          ) : (
            <div className="flex h-64 items-center justify-center bg-gray-100 text-gray-400">
              No Image Available
            </div>
          )}

          {/* Main Details */}
          <div className="space-y-7 p-5 sm:p-8 md:p-10">
            {/* Category */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-blue-50 px-4 py-2 text-sm font-bold text-[#1877F2]">
                {formatLabel(listing.category)}
              </span>

              {listing.category === "HOSTEL" &&
                listing.hostelGender && (
                  <span className="rounded-full bg-gray-100 px-4 py-2 text-sm font-semibold text-gray-700">
                    {formatLabel(listing.hostelGender)} Hostel
                  </span>
                )}

              {listing.category === "ROOM" && listing.roomType && (
                <span className="rounded-full bg-gray-100 px-4 py-2 text-sm font-semibold text-gray-700">
                  {formatLabel(listing.roomType)} Room
                </span>
              )}

              {isFood && listing.foodType && (
                <span className="rounded-full bg-orange-50 px-4 py-2 text-sm font-bold text-orange-700">
                  {formatLabel(listing.foodType)}
                </span>
              )}

              {listing.verificationStatus === "VERIFIED" && (
                <span className="rounded-full bg-green-50 px-4 py-2 text-sm font-bold text-green-700">
                  ✓ Verified by Admin
                </span>
              )}
            </div>

            {/* Title and Location */}
            <div>
              <h1 className="text-3xl font-black leading-tight sm:text-4xl">
                {listing.title}
              </h1>

              <p className="mt-3 text-sm text-gray-500">
                {listing.address}, {listing.city}
              </p>
            </div>

            {/* Rent, Deposit and Food Price */}
            {isAccommodation ? (
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-xl border border-blue-100 bg-blue-50 p-5">
                  <p className="text-sm font-medium text-gray-600">
                    Monthly Rent
                  </p>

                  <p className="mt-2 text-2xl font-black text-[#1877F2]">
                    {formatMoney(listing.price)}
                  </p>
                </div>

                <div className="rounded-xl border border-gray-200 bg-gray-50 p-5">
                  <p className="text-sm font-medium text-gray-600">
                    Security Deposit
                  </p>

                  <p className="mt-2 text-2xl font-black text-[#111111]">
                    {formatMoney(listing.deposit)}
                  </p>
                </div>

                {listing.availableBeds !== null && (
                  <div className="rounded-xl border border-gray-200 bg-white p-5 sm:col-span-2">
                    <p className="text-sm font-medium text-gray-500">
                      Available Beds
                    </p>

                    <p className="mt-1 text-xl font-bold text-[#111111]">
                      {listing.availableBeds} Beds
                    </p>
                  </div>
                )}
              </div>
            ) : isFood ? (
              <div className="rounded-xl border border-orange-100 bg-orange-50 p-5">
                <p className="text-sm font-semibold text-gray-600">
                  Average Food Price
                </p>

                <p className="mt-2 text-3xl font-black text-[#111111]">
                  {formatMoney(listing.price)}
                </p>

                <p className="mt-2 text-xs text-gray-500">
                  Approximate meal price. Contact the owner for exact prices.
                </p>
              </div>
            ) : (
              <p className="text-2xl font-black text-[#1877F2]">
                {formatMoney(listing.price)}
              </p>
            )}

            {/* Food Finder Details */}
            {isFood && (
              <>
                <section className="rounded-2xl border border-orange-100 bg-orange-50/50 p-5 sm:p-7">
                  <h2 className="mb-5 text-xl font-bold">
                    Food & Restaurant Information
                  </h2>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="rounded-xl border border-gray-200 bg-white p-5">
                      <p className="text-sm font-medium text-gray-500">
                        Food Category
                      </p>

                      <p className="mt-2 text-lg font-bold text-[#111111]">
                        {formatLabel(listing.foodType) || "Not provided"}
                      </p>
                    </div>

                    <div className="rounded-xl border border-gray-200 bg-white p-5">
                      <p className="text-sm font-medium text-gray-500">
                        Home Delivery
                      </p>

                      <p
                        className={`mt-2 text-lg font-bold ${
                          listing.deliveryAvailable
                            ? "text-green-700"
                            : "text-gray-500"
                        }`}
                      >
                        {listing.deliveryAvailable
                          ? "✓ Available"
                          : "✕ Not Available"}
                      </p>
                    </div>

                    <div className="rounded-xl border border-gray-200 bg-white p-5">
                      <p className="text-sm font-medium text-gray-500">
                        Opening Time
                      </p>

                      <p className="mt-2 text-lg font-bold text-[#111111]">
                        {formatTime(listing.openingTime)}
                      </p>
                    </div>

                    <div className="rounded-xl border border-gray-200 bg-white p-5">
                      <p className="text-sm font-medium text-gray-500">
                        Closing Time
                      </p>

                      <p className="mt-2 text-lg font-bold text-[#111111]">
                        {formatTime(listing.closingTime)}
                      </p>
                    </div>
                  </div>
                </section>

                <section className="rounded-xl border border-amber-200 bg-amber-50 p-5">
                  <h2 className="text-lg font-bold text-amber-900">
                    Safety Notice
                  </h2>
                  <p className="mt-2 text-sm leading-6 text-amber-900">
                    Verify accommodation, fees, documents, availability and
                    service providers before making a payment. A verified badge
                    means an admin reviewed this listing; it does not guarantee
                    every claim.
                  </p>
                </section>
              </>
            )}

            {categoryDetails.length > 0 && (
              <section className="rounded-2xl border border-gray-200 p-5 sm:p-7">
                <h2 className="mb-5 text-xl font-bold">
                  Category Information
                </h2>
                <div className="grid gap-4 sm:grid-cols-2">
                  {categoryDetails.map((detail) => (
                    <div
                      key={detail.label}
                      className="rounded-xl border border-gray-100 bg-gray-50 p-4"
                    >
                      <p className="text-sm font-medium text-gray-500">
                        {detail.label}
                      </p>
                      <p className="mt-2 whitespace-pre-wrap text-sm font-semibold text-[#111111]">
                        {detail.value}
                      </p>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Description */}
            <section>
              <h2 className="mb-3 text-xl font-bold">
                Description
              </h2>

              <p className="whitespace-pre-wrap leading-7 text-gray-600">
                {listing.description}
              </p>
            </section>

            {/* Accommodation Facilities */}
            {isAccommodation && (
              <section>
                <h2 className="mb-4 text-xl font-bold">
                  Facilities & Amenities
                </h2>

                <div className="grid gap-3 sm:grid-cols-2">
                  {facilities.map((facility) => (
                    <div
                      key={facility.name}
                      className="flex items-center gap-3 rounded-xl border border-gray-200 p-4"
                    >
                      <span
                        className={`flex h-8 w-8 items-center justify-center rounded-full text-sm font-bold ${
                          facility.available
                            ? "bg-blue-50 text-[#1877F2]"
                            : "bg-gray-100 text-gray-400"
                        }`}
                      >
                        {facility.available ? "✓" : "—"}
                      </span>

                      <span
                        className={`text-sm font-semibold ${
                          facility.available
                            ? "text-[#111111]"
                            : "text-gray-400"
                        }`}
                      >
                        {facility.name}
                      </span>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Location */}
            <section>
              <h2 className="mb-3 text-xl font-bold">
                Location
              </h2>

              <div className="rounded-xl border border-gray-200 bg-gray-50 p-5">
                <p className="font-semibold text-[#111111]">
                  {listing.address}
                </p>

                <p className="mt-1 text-gray-600">
                  {listing.city}
                </p>

                {googleMapsLink ? (
                  <div className="mt-5 space-y-3">
                    <p className="text-sm text-gray-500">
                      GPS location is available for this listing.
                    </p>

                    <a
                      href={googleMapsLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#1877F2] px-5 py-3 font-bold text-white transition hover:bg-blue-700"
                    >
                      Open in Google Maps
                      <span aria-hidden="true">↗</span>
                    </a>

                    <p className="break-all text-xs text-gray-400">
                      Coordinates: {listing.latitude}, {listing.longitude}
                    </p>
                  </div>
                ) : (
                  <p className="mt-4 text-sm text-gray-400">
                    Exact GPS location has not been added by the owner.
                  </p>
                )}
              </div>
            </section>

            {/* Owner Information */}
            <section className="rounded-xl border border-gray-200 bg-white p-5 sm:p-6">
              <h2 className="mb-4 text-xl font-bold">
                Owner Information
              </h2>

              <div className="space-y-3 text-sm">
                <p>
                  <strong>Name:</strong>{" "}
                  {listing.owner.name || "Not provided"}
                </p>

                <p>
                  <strong>Phone:</strong>{" "}
                  {contactPhone || "Not provided"}
                </p>
              </div>

              {contactPhone && (
                <div className="mt-6 grid gap-3 sm:grid-cols-2">
                  <a
                    href={`tel:${contactPhone}`}
                    className="rounded-xl bg-[#1877F2] px-6 py-3 text-center font-bold text-white transition hover:bg-blue-700"
                  >
                    Call Owner
                  </a>

                  {whatsappLink && (
                    <a
                      href={whatsappLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="rounded-xl bg-[#111111] px-6 py-3 text-center font-bold text-white transition hover:bg-gray-800"
                    >
                      WhatsApp Owner
                    </a>
                  )}
                </div>
              )}
            </section>

            <section className="rounded-xl border border-gray-200 bg-white p-5 sm:p-6">
              <EnquiryForm
                listingId={listing.id}
                isAuthenticated={Boolean(session)}
                isOwner={isOwner}
              />
            </section>

            <section className="rounded-xl border border-gray-200 bg-white p-5 sm:p-6">
              <ReportListingForm
                listingId={listing.id}
                isAuthenticated={Boolean(session)}
                isOwner={isOwner}
              />
            </section>

            <section className="rounded-xl border border-gray-200 bg-white p-5 sm:p-6">
              <VerificationRequestForm
                listingId={listing.id}
                isOwner={isOwner}
                verificationStatus={listing.verificationStatus}
              />
            </section>

            {/* Posted Date */}
            <p className="border-t border-gray-100 pt-5 text-xs text-gray-400">
              Posted on{" "}
              {new Date(listing.createdAt).toLocaleDateString()}
            </p>
          </div>
        </div>

        <div className="mt-6 text-center">
          <Link
            href="/listings"
            className="inline-block rounded-xl border border-[#1877F2] px-6 py-3 font-semibold text-[#1877F2] transition hover:bg-blue-50"
          >
            Browse More Listings
          </Link>
        </div>
      </div>
    </main>
  );
}
