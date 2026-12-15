
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import AdminNav from "@/components/admin/AdminNav";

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
  status: "PENDING" | "APPROVED" | "REJECTED";
  rejectionReason: string | null;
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
  categoryDetails: Record<string, unknown> | null;
  statusHistory: Array<{
    id: string;
    fromStatus: string;
    toStatus: string;
    rejectionReason: string | null;
    createdAt: string;
    actor: {
      name: string;
      email: string;
    };
  }>;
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

async function requestListings(filters?: {
  status?: string;
  category?: string;
  search?: string;
}) {
  const params = new URLSearchParams();

  if (filters?.status) params.set("status", filters.status);
  if (filters?.category) params.set("category", filters.category);
  if (filters?.search) params.set("search", filters.search);

  const response = await fetch(
    `/api/admin/listings?${params.toString()}`,
    {
    cache: "no-store",
    }
  );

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
  const [statusFilter, setStatusFilter] = useState("PENDING");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [search, setSearch] = useState("");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  async function fetchListings() {
    setLoading(true);
    setError("");

    try {
      setListings(
        await requestListings({
          status: statusFilter,
          category: categoryFilter,
          search,
        })
      );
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
        const initialListings = await requestListings({
          status: "PENDING",
        });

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

    let rejectionReason: string | null = null;

    if (status === "REJECTED") {
      rejectionReason = window.prompt(
        "Enter the reason for rejecting this listing:"
      );

      if (!rejectionReason?.trim()) {
        return;
      }
    }

    try {
      const response = await fetch("/api/admin/listings", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          listingId,
          status,
          ...(rejectionReason
            ? { rejectionReason: rejectionReason.trim() }
            : {}),
        }),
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

  async function bulkUpdateStatus(
    status: "APPROVED" | "REJECTED"
  ) {
    if (selectedIds.length === 0) {
      setError("Select at least one listing.");
      return;
    }

    let rejectionReason: string | null = null;

    if (status === "REJECTED") {
      rejectionReason = window.prompt(
        "Enter the reason for rejecting the selected listings:"
      );

      if (!rejectionReason?.trim()) {
        return;
      }
    }

    setActionId("bulk");
    setError("");
    setSuccess("");

    try {
      const response = await fetch("/api/admin/listings", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          listingIds: selectedIds,
          status,
          ...(rejectionReason
            ? { rejectionReason: rejectionReason.trim() }
            : {}),
        }),
      });
      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.message || "Unable to update listings."
        );
      }

      setSelectedIds([]);
      setSuccess(result.message || "Listings updated.");
      await fetchListings();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to update listings."
      );
    } finally {
      setActionId("");
    }
  }

  function toggleSelected(listingId: string) {
    setSelectedIds((current) =>
      current.includes(listingId)
        ? current.filter((id) => id !== listingId)
        : [...current, listingId]
    );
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

        <AdminNav />

        <section className="mt-8 grid gap-3 rounded-2xl border border-gray-200 bg-white p-5 sm:grid-cols-4">
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") void fetchListings();
            }}
            placeholder="Search title, address or city"
            className="rounded-lg border border-gray-300 px-3 py-2 text-sm"
          />
          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            className="rounded-lg border border-gray-300 px-3 py-2 text-sm"
          >
            <option value="PENDING">Pending</option>
            <option value="APPROVED">Approved</option>
            <option value="REJECTED">Rejected</option>
          </select>
          <select
            value={categoryFilter}
            onChange={(event) =>
              setCategoryFilter(event.target.value)
            }
            className="rounded-lg border border-gray-300 px-3 py-2 text-sm"
          >
            <option value="">All categories</option>
            <option value="COLLEGE">College</option>
            <option value="HOSTEL">Hostel</option>
            <option value="ROOM">Room</option>
            <option value="FOOD">Food</option>
            <option value="TUITION">Tuition</option>
            <option value="JOB">Job</option>
            <option value="LOCAL_SERVICE">Local service</option>
          </select>
          <button
            type="button"
            onClick={() => void fetchListings()}
            className="rounded-lg bg-[#1877F2] px-4 py-2 text-sm font-bold text-white"
          >
            Apply filters
          </button>
        </section>

        {statusFilter === "PENDING" && selectedIds.length > 0 && (
          <div className="mt-5 flex flex-wrap gap-3 rounded-xl border border-blue-100 bg-blue-50 p-4">
            <span className="text-sm font-bold text-blue-900">
              {selectedIds.length} selected
            </span>
            <button
              type="button"
              disabled={actionId !== ""}
              onClick={() => void bulkUpdateStatus("APPROVED")}
              className="rounded-lg bg-green-600 px-4 py-2 text-sm font-bold text-white disabled:opacity-50"
            >
              Approve selected
            </button>
            <button
              type="button"
              disabled={actionId !== ""}
              onClick={() => void bulkUpdateStatus("REJECTED")}
              className="rounded-lg bg-red-600 px-4 py-2 text-sm font-bold text-white disabled:opacity-50"
            >
              Reject selected
            </button>
          </div>
        )}

        <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-bold text-[#111111]">
            {formatLabel(statusFilter)} Listings
          </h2>

          <div className="flex items-center gap-3">
            <span className="rounded-full bg-blue-50 px-4 py-2 text-sm font-bold text-[#1877F2]">
              {listings.length} {formatLabel(statusFilter)}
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
            Loading listings...
          </p>
        )}

        {!loading && !error && listings.length === 0 && (
          <div className="mt-10 rounded-2xl border border-gray-200 bg-white p-12 text-center">
            <h3 className="text-xl font-bold text-[#111111]">
              No {formatLabel(statusFilter).toLowerCase()} listings
            </h3>
            <p className="mt-2 text-gray-500">
              No listings match the current filters.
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
                      {statusFilter === "PENDING" && (
                        <input
                          type="checkbox"
                          checked={selectedIds.includes(listing.id)}
                          onChange={() => toggleSelected(listing.id)}
                          aria-label={`Select ${listing.title}`}
                          className="h-4 w-4"
                        />
                      )}

                      <span
                        className={`rounded-full px-3 py-1 text-xs font-bold ${
                          listing.status === "APPROVED"
                            ? "bg-green-100 text-green-800"
                            : listing.status === "REJECTED"
                              ? "bg-red-100 text-red-800"
                              : "bg-yellow-100 text-yellow-800"
                        }`}
                      >
                        {listing.status}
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

                          {listing.categoryDetails && (
                            <div className="mt-5 rounded-xl border border-gray-200 p-4">
                              <h4 className="mb-3 font-bold text-gray-900">
                                Category Information
                              </h4>
                              <div className="space-y-2 text-sm">
                                {Object.entries(listing.categoryDetails).map(
                                  ([label, value]) => (
                                    <div
                                      key={label}
                                      className="flex flex-wrap justify-between gap-2 border-b border-gray-100 py-2 last:border-0"
                                    >
                                      <span className="font-medium text-gray-500">
                                        {formatLabel(label)}
                                      </span>
                                      <span className="text-right text-gray-900">
                                        {Array.isArray(value)
                                          ? value.join(", ")
                                          : value === null ||
                                              value === undefined
                                            ? "Not provided"
                                            : String(value)}
                                      </span>
                                    </div>
                                  )
                                )}
                              </div>
                            </div>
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

                    {listing.status === "PENDING" && (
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
                    )}

                    {listing.rejectionReason && (
                      <p className="mt-5 rounded-lg bg-red-50 p-4 text-sm text-red-700">
                        Rejection reason: {listing.rejectionReason}
                      </p>
                    )}

                    {listing.statusHistory.length > 0 && (
                      <div className="mt-5 rounded-xl border border-gray-200 p-4">
                        <h4 className="font-bold text-gray-900">
                          Status history
                        </h4>
                        <div className="mt-3 space-y-3">
                          {listing.statusHistory.map((history) => (
                            <div
                              key={history.id}
                              className="border-t border-gray-100 pt-3 text-sm first:border-0 first:pt-0"
                            >
                              <p className="font-semibold text-gray-800">
                                {history.fromStatus} → {history.toStatus}
                              </p>
                              <p className="mt-1 text-xs text-gray-500">
                                {history.actor.name} ·{" "}
                                {new Date(
                                  history.createdAt
                                ).toLocaleString()}
                              </p>
                              {history.rejectionReason && (
                                <p className="mt-1 text-xs text-red-600">
                                  {history.rejectionReason}
                                </p>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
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
