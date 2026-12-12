
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

type Listing = {
  id: string;
  title: string;
  description: string;
  category: string;
  price: string | number | null;
  address: string;
  city: string;
  image: string | null;
  images: string[];
  phone: string | null;
  createdAt: string;
  hostelGender: string | null;
  roomType: string | null;
  deposit: string | number | null;
  foodAvailable: boolean;
  wifiAvailable: boolean;
  attachedBathroom: boolean;
  laundryAvailable: boolean;
  availableBeds: number | null;
  foodType: string | null;
  openingTime: string | null;
  closingTime: string | null;
  deliveryAvailable: boolean;
  latitude: number | null;
  longitude: number | null;
  owner: {
    name: string;
    email: string;
    phone: string | null;
  };
};

function formatLabel(value: string | null | undefined) {
  if (!value) return "Not provided";

  return value
    .split("_")
    .map((word) => word.charAt(0) + word.slice(1).toLowerCase())
    .join(" ");
}

function formatTime(value: string | null) {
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

async function requestListings() {
  const response = await fetch("/api/admin/listings", {
    cache: "no-store",
  });

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.message || "Unable to load listings.");
  }

  return (result.listings || []).map((listing: Listing) => ({
    ...listing,
    images:
      listing.images?.length > 0
        ? listing.images
        : listing.image
          ? [listing.image]
          : [],
  }));
}

export default function AdminListingsPage() {
  const [listings, setListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionId, setActionId] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function fetchListings() {
    setLoading(true);
    setError("");

    try {
      setListings(await requestListings());
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let cancelled = false;

    async function loadInitialListings() {
      try {
        const initialListings = await requestListings();

        if (!cancelled) {
          setListings(initialListings);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Something went wrong."
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void loadInitialListings();

    return () => {
      cancelled = true;
    };
  }, []);

  async function updateStatus(
    listingId: string,
    status: "APPROVED" | "REJECTED"
  ) {
    const action = status === "APPROVED" ? "approve" : "reject";

    if (!window.confirm(`Are you sure you want to ${action} this listing?`)) {
      return;
    }

    setActionId(listingId);
    setError("");
    setSuccess("");

    try {
      const response = await fetch("/api/admin/listings", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ listingId, status }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Unable to update listing.");
      }

      setListings((current) =>
        current.filter((listing) => listing.id !== listingId)
      );

      setSuccess(result.message || "Listing updated successfully.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setActionId("");
    }
  }

  function formatMoney(value: string | number | null) {
    if (value === null || value === undefined) {
      return "Not provided";
    }

    return `NPR ${Number(value).toLocaleString("en-IN")}`;
  }

  function InfoRow({
    label,
    value,
  }: {
    label: string;
    value: string | number;
  }) {
    return (
      <div className="flex flex-wrap justify-between gap-2 border-b border-gray-100 py-2 text-sm last:border-0">
        <span className="font-medium text-gray-500">{label}</span>
        <span className="text-right font-semibold text-gray-900">
          {value}
        </span>
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-gray-50 px-4 py-8 sm:py-12">
      <div className="mx-auto max-w-6xl">
        <Link
          href="/"
          className="text-sm font-semibold text-[#1877F2] hover:underline"
        >
          ← Back to Home
        </Link>

        <div className="mt-8">
          <p className="text-sm font-bold uppercase tracking-widest text-[#1877F2]">
            Naya Thau Administration
          </p>

          <h1 className="mt-3 text-3xl font-black text-[#111111] md:text-4xl">
            Manage Listings
          </h1>

          <p className="mt-2 text-gray-500">
            Review submitted listings and approve or reject them.
          </p>
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-bold text-[#111111]">
            Pending Listings
          </h2>

          <div className="flex items-center gap-3">
            <span className="rounded-full bg-blue-50 px-4 py-2 text-sm font-bold text-[#1877F2]">
              {listings.length} Pending
            </span>

            <button
              onClick={fetchListings}
              disabled={loading}
              className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-100 disabled:opacity-50"
            >
              Refresh
            </button>
          </div>
        </div>

        {success && (
          <p
            role="status"
            className="mt-5 rounded-lg bg-green-50 p-4 text-sm text-green-700"
          >
            {success}
          </p>
        )}

        {error && (
          <p
            role="alert"
            className="mt-5 rounded-lg bg-red-50 p-4 text-sm text-red-600"
          >
            {error}
          </p>
        )}

        {loading && (
          <p className="mt-10 text-center text-gray-500">
            Loading pending listings...
          </p>
        )}

        {!loading && !error && listings.length === 0 && (
          <div className="mt-10 rounded-2xl border border-gray-200 bg-white p-12 text-center">
            <h3 className="text-xl font-bold text-[#111111]">
              No pending listings
            </h3>
            <p className="mt-2 text-gray-500">
              All submitted listings have been reviewed.
            </p>
          </div>
        )}

        {!loading && listings.length > 0 && (
          <div className="mt-8 grid gap-6 md:grid-cols-2">
            {listings.map((listing) => {
              const isAccommodation =
                listing.category === "HOSTEL" ||
                listing.category === "ROOM";

              const isFood = listing.category === "FOOD";

              const hasCoordinates =
                typeof listing.latitude === "number" &&
                typeof listing.longitude === "number";

              const googleMapsLink = hasCoordinates
                ? `https://www.google.com/maps?q=${listing.latitude},${listing.longitude}`
                : null;

              return (
                <article
                  key={listing.id}
                  className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm"
                >
                  {listing.images.length > 0 ? (
                    <div className="grid grid-cols-2 gap-2 bg-gray-100 p-2 sm:grid-cols-3">
                      {listing.images.map((imageUrl, index) => (
                        <img
                          key={`${listing.id}-${index}`}
                          src={imageUrl}
                          alt={`${listing.title} photo ${index + 1}`}
                          loading="lazy"
                          className={`h-36 w-full rounded-lg object-cover ${
                            index === 0 && listing.images.length === 1
                              ? "col-span-2 sm:col-span-3"
                              : ""
                          }`}
                        />
                      ))}
                    </div>
                  ) : (
                    <div className="flex h-40 items-center justify-center bg-gray-100">
                      <span className="text-5xl text-gray-400">⌂</span>
                    </div>
                  )}

                  <div className="p-5 sm:p-6">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-yellow-100 px-3 py-1 text-xs font-bold text-yellow-800">
                        PENDING
                      </span>

                      <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-[#1877F2]">
                        {formatLabel(listing.category)}
                      </span>

                      {isFood && (
                        <span className="rounded-full bg-orange-50 px-3 py-1 text-xs font-bold text-orange-700">
                          FOOD FINDER
                        </span>
                      )}
                    </div>

                    <h3 className="mt-4 text-xl font-bold text-[#111111]">
                      {listing.title}
                    </h3>

                    <p className="mt-2 text-sm text-gray-500">
                      {listing.city}
                    </p>

                    <p className="mt-3 text-sm leading-6 text-gray-600">
                      {listing.description}
                    </p>

                    <div className="mt-5 rounded-xl border border-gray-200 p-4">
                      <h4 className="mb-2 font-bold text-gray-900">
                        Listing Information
                      </h4>

                      <InfoRow label="Address" value={listing.address} />

                      <InfoRow
                        label={isFood ? "Average Food Price" : "Price / Monthly Rent"}
                        value={formatMoney(listing.price)}
                      />

                      {isAccommodation && (
                        <>
                          {listing.category === "HOSTEL" && (
                            <InfoRow
                              label="Hostel Gender"
                              value={formatLabel(listing.hostelGender)}
                            />
                          )}

                          {listing.category === "ROOM" && (
                            <InfoRow
                              label="Room Type"
                              value={formatLabel(listing.roomType)}
                            />
                          )}

                          <InfoRow
                            label="Security Deposit"
                            value={formatMoney(listing.deposit)}
                          />

                          <InfoRow
                            label="Available Beds"
                            value={listing.availableBeds ?? "Not provided"}
                          />
                        </>
                      )}

                      {isFood && (
                        <>
                          <InfoRow
                            label="Food Type"
                            value={formatLabel(listing.foodType)}
                          />

                          <InfoRow
                            label="Opening Time"
                            value={formatTime(listing.openingTime)}
                          />

                          <InfoRow
                            label="Closing Time"
                            value={formatTime(listing.closingTime)}
                          />

                          <InfoRow
                            label="Home Delivery"
                            value={
                              listing.deliveryAvailable
                                ? "Available"
                                : "Not Available"
                            }
                          />
                        </>
                      )}
                    </div>

                    {isAccommodation && (
                      <div className="mt-5 rounded-xl border border-gray-200 p-4">
                        <h4 className="mb-3 font-bold text-gray-900">
                          GPS Location Verification
                        </h4>

                        {googleMapsLink ? (
                          <>
                            <p className="text-sm font-semibold text-green-700">
                              ✓ GPS coordinates provided
                            </p>

                            <p className="mt-2 break-all text-xs text-gray-500">
                              Latitude: {listing.latitude}
                              <br />
                              Longitude: {listing.longitude}
                            </p>

                            <a
                              href={googleMapsLink}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="mt-4 inline-flex items-center gap-2 rounded-lg bg-[#1877F2] px-4 py-3 text-sm font-bold text-white transition hover:bg-blue-700"
                            >
                              📍 Verify Location on Google Maps
                            </a>
                          </>
                        ) : (
                          <p className="text-sm text-gray-500">
                            GPS location was not provided for this listing.
                          </p>
                        )}
                      </div>
                    )}

                    {isFood && (
                      <div className="mt-5 rounded-xl border border-orange-100 bg-orange-50/50 p-4">
                        <h4 className="mb-3 font-bold text-gray-900">
                          Food Listing Verification
                        </h4>

                        <p className="text-sm text-gray-600">
                          Check the restaurant or food business details before approval.
                        </p>

                        {googleMapsLink ? (
                          <a
                            href={googleMapsLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="mt-4 inline-flex items-center gap-2 rounded-lg bg-[#1877F2] px-4 py-3 text-sm font-bold text-white transition hover:bg-blue-700"
                          >
                            📍 Verify Food Location on Google Maps
                          </a>
                        ) : (
                          <p className="mt-3 text-sm text-gray-500">
                            No GPS coordinates provided.
                          </p>
                        )}
                      </div>
                    )}

                    {isAccommodation && (
                      <div className="mt-5 rounded-xl border border-gray-200 p-4">
                        <h4 className="mb-3 font-bold text-gray-900">
                          Accommodation Facilities
                        </h4>

                        <div className="grid grid-cols-2 gap-3 text-sm">
                          {[
                            ["Food Available", listing.foodAvailable],
                            ["Wi-Fi Available", listing.wifiAvailable],
                            ["Attached Bathroom", listing.attachedBathroom],
                            ["Laundry Available", listing.laundryAvailable],
                          ].map(([label, available]) => (
                            <div
                              key={String(label)}
                              className="flex items-center gap-2"
                            >
                              <span
                                className={
                                  available
                                    ? "font-bold text-green-600"
                                    : "font-bold text-gray-400"
                                }
                              >
                                {available ? "✓" : "✕"}
                              </span>
                              <span className="text-gray-700">{label}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    <div className="mt-5 rounded-xl border border-gray-200 p-4">
                      <h4 className="mb-2 font-bold text-gray-900">
                        Owner Information
                      </h4>

                      <InfoRow label="Owner" value={listing.owner.name} />
                      <InfoRow label="Email" value={listing.owner.email} />
                      <InfoRow
                        label="Phone"
                        value={
                          listing.owner.phone ||
                          listing.phone ||
                          "Not provided"
                        }
                      />

                      <p className="mt-3 text-xs text-gray-400">
                        Submitted:{" "}
                        {new Date(listing.createdAt).toLocaleDateString()}
                      </p>
                    </div>

                    <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                      <button
                        onClick={() =>
                          updateStatus(listing.id, "APPROVED")
                        }
                        disabled={actionId !== ""}
                        className="flex-1 rounded-lg bg-green-600 px-4 py-3 text-sm font-bold text-white hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {actionId === listing.id
                          ? "Processing..."
                          : "Approve"}
                      </button>

                      <button
                        onClick={() =>
                          updateStatus(listing.id, "REJECTED")
                        }
                        disabled={actionId !== ""}
                        className="flex-1 rounded-lg bg-red-600 px-4 py-3 text-sm font-bold text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {actionId === listing.id
                          ? "Processing..."
                          : "Reject"}
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
}
