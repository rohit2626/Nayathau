
"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import CategoryFields, {
  categoryFormData,
} from "@/components/listings/CategoryFields";

type Listing = {
  id: string;
  title: string;
  description: string;
  category: string;
  price: string | number | null;
  address: string;
  city: string;
  status: "PENDING" | "APPROVED" | "REJECTED";
  createdAt: string;
  hostelGender: "BOYS" | "GIRLS" | "UNISEX" | null;
  roomType: "SINGLE" | "SHARING" | "FLAT" | "PG" | null;
  deposit: string | number | null;
  foodAvailable: boolean;
  wifiAvailable: boolean;
  attachedBathroom: boolean;
  laundryAvailable: boolean;
  availableBeds: number | null;
  latitude: number | null;
  longitude: number | null;
  availabilityStatus: string;
  educationLevel: string | null;
  collegeType: string | null;
  affiliation: string | null;
  programs: string[];
  collegeFacilities: string[];
  establishedYear: number | null;
  website: string | null;
  admissionInfo: string | null;
  eligibility: string | null;
  contactEmail: string | null;
  roomSharingOptions: string[];
  hostelRules: string[];
  hostelFacilities: string[];
  rentalRules: string[];
  cuisine: string[];
  menuItems: string[];
  priceRange: string | null;
  subjects: string[];
  classLevels: string[];
  tutorQualifications: string[];
  teachingMode: string | null;
  tutorExperience: number | null;
  tutorAvailability: string | null;
  companyName: string | null;
  salaryMin: string | number | null;
  salaryMax: string | number | null;
  jobType: string | null;
  skills: string[];
  qualifications: string[];
  applicationDeadline: string | null;
  applicationInstructions: string | null;
  applicationUrl: string | null;
  applicationEmail: string | null;
  serviceCategories: string[];
  serviceArea: string | null;
  serviceAvailability: string | null;
};

type EditForm = {
  title: string;
  description: string;
  price: string;
  address: string;
  city: string;
  hostelGender: string;
  roomType: string;
  deposit: string;
  availableBeds: string;
  foodAvailable: boolean;
  wifiAvailable: boolean;
  attachedBathroom: boolean;
  laundryAvailable: boolean;
  latitude: string;
  longitude: string;
  categoryFields: Record<string, string | number | null>;
};

const initialEditForm: EditForm = {
  title: "",
  description: "",
  price: "",
  address: "",
  city: "",
  hostelGender: "",
  roomType: "",
  deposit: "",
  availableBeds: "",
  foodAvailable: false,
  wifiAvailable: false,
  attachedBathroom: false,
  laundryAvailable: false,
  latitude: "",
  longitude: "",
  categoryFields: {},
};

async function requestListings() {
  const response = await fetch("/api/listings/my", {
    cache: "no-store",
  });

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.message || "Unable to load listings.");
  }

  return result.listings || [];
}

export default function MyListingsPage() {
  const [listings, setListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<EditForm>(initialEditForm);
  const [locationLoading, setLocationLoading] = useState(false);

  async function fetchListings() {
    try {
      setListings(await requestListings());
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again."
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
            err instanceof Error
              ? err.message
              : "Something went wrong. Please try again."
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

  function getStatusStyle(status: Listing["status"]) {
    if (status === "APPROVED") return "bg-green-100 text-green-700";
    if (status === "REJECTED") return "bg-red-100 text-red-700";
    return "bg-yellow-100 text-yellow-700";
  }

  function startEditing(listing: Listing) {
    setEditingId(listing.id);
    setError("");
    setSuccess("");

    setEditForm({
      title: listing.title,
      description: listing.description,
      price: listing.price === null ? "" : String(listing.price),
      address: listing.address,
      city: listing.city,
      hostelGender: listing.hostelGender || "",
      roomType: listing.roomType || "",
      deposit: listing.deposit === null ? "" : String(listing.deposit),
      availableBeds:
        listing.availableBeds === null
          ? ""
          : String(listing.availableBeds),
      foodAvailable: listing.foodAvailable,
      wifiAvailable: listing.wifiAvailable,
      attachedBathroom: listing.attachedBathroom,
      laundryAvailable: listing.laundryAvailable,
      latitude:
        listing.latitude === null ? "" : String(listing.latitude),
      longitude:
        listing.longitude === null ? "" : String(listing.longitude),
      categoryFields: {
        availabilityStatus: listing.availabilityStatus,
        educationLevel: listing.educationLevel,
        collegeType: listing.collegeType,
        affiliation: listing.affiliation,
        programs: listing.programs.join(", "),
        collegeFacilities: listing.collegeFacilities.join(", "),
        establishedYear: listing.establishedYear,
        website: listing.website,
        admissionInfo: listing.admissionInfo,
        eligibility: listing.eligibility,
        contactEmail: listing.contactEmail,
        roomSharingOptions: listing.roomSharingOptions.join(", "),
        hostelRules: listing.hostelRules.join(", "),
        hostelFacilities: listing.hostelFacilities.join(", "),
        rentalRules: listing.rentalRules.join(", "),
        cuisine: listing.cuisine.join(", "),
        menuItems: listing.menuItems.join(", "),
        priceRange: listing.priceRange,
        subjects: listing.subjects.join(", "),
        classLevels: listing.classLevels.join(", "),
        tutorQualifications: listing.tutorQualifications.join(", "),
        teachingMode: listing.teachingMode,
        tutorExperience: listing.tutorExperience,
        tutorAvailability: listing.tutorAvailability,
        companyName: listing.companyName,
        salaryMin: listing.salaryMin,
        salaryMax: listing.salaryMax,
        jobType: listing.jobType,
        skills: listing.skills.join(", "),
        qualifications: listing.qualifications.join(", "),
        applicationDeadline: listing.applicationDeadline,
        applicationInstructions: listing.applicationInstructions,
        applicationUrl: listing.applicationUrl,
        applicationEmail: listing.applicationEmail,
        serviceCategories: listing.serviceCategories.join(", "),
        serviceArea: listing.serviceArea,
        serviceAvailability: listing.serviceAvailability,
      },
    });
  }

  function handleGetCurrentLocation() {
    if (!navigator.geolocation) {
      setError("Geolocation is not supported by your browser.");
      return;
    }

    setLocationLoading(true);
    setError("");
    setSuccess("");

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setEditForm((previous) => ({
          ...previous,
          latitude: String(position.coords.latitude),
          longitude: String(position.coords.longitude),
        }));

        setLocationLoading(false);
        setSuccess("GPS location captured successfully.");
      },
      (locationError) => {
        let message = "Unable to get your location.";

        if (locationError.code === locationError.PERMISSION_DENIED) {
          message =
            "Location permission denied. Please allow location access in your browser.";
        } else if (
          locationError.code === locationError.POSITION_UNAVAILABLE
        ) {
          message = "Your current location is unavailable.";
        } else if (locationError.code === locationError.TIMEOUT) {
          message = "Location request timed out. Please try again.";
        }

        setError(message);
        setLocationLoading(false);
      },
      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 0,
      }
    );
  }

  function handleClearLocation() {
    setEditForm((previous) => ({
      ...previous,
      latitude: "",
      longitude: "",
    }));

    setSuccess("GPS location will be removed when you save changes.");
    setError("");
  }

  async function handleUpdate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!editingId) return;

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const currentListing = listings.find(
        (listing) => listing.id === editingId
      );

      if (!currentListing) {
        throw new Error("Listing not found.");
      }

      const isAccommodation =
        currentListing.category === "HOSTEL" ||
        currentListing.category === "ROOM";

      const hasLatitude = editForm.latitude.trim() !== "";
      const hasLongitude = editForm.longitude.trim() !== "";

      if (hasLatitude !== hasLongitude) {
        throw new Error("Latitude and longitude must both be provided.");
      }

      const categoryForm = new FormData();

      Object.entries(editForm.categoryFields).forEach(
        ([field, value]) => {
          if (value !== null) {
            categoryForm.set(field, String(value));
          }
        }
      );

      const categoryFields = categoryFormData(
        categoryForm,
        currentListing.category as
          | "COLLEGE"
          | "HOSTEL"
          | "ROOM"
          | "FOOD"
          | "TUITION"
          | "JOB"
          | "LOCAL_SERVICE"
      );

      const response = await fetch(`/api/listings/${editingId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: editForm.title,
          description: editForm.description,
          price: editForm.price.trim()
            ? Number(editForm.price)
            : null,
          address: editForm.address,
          city: editForm.city,
          ...categoryFields,

          ...(isAccommodation && {
            hostelGender:
              currentListing.category === "HOSTEL"
                ? editForm.hostelGender
                : null,

            roomType:
              currentListing.category === "ROOM"
                ? editForm.roomType
                : null,

            deposit: editForm.deposit.trim()
              ? Number(editForm.deposit)
              : null,

            availableBeds: editForm.availableBeds.trim()
              ? Number(editForm.availableBeds)
              : null,

            foodAvailable: editForm.foodAvailable,
            wifiAvailable: editForm.wifiAvailable,
            attachedBathroom: editForm.attachedBathroom,
            laundryAvailable: editForm.laundryAvailable,

            latitude: hasLatitude
              ? Number(editForm.latitude)
              : null,

            longitude: hasLongitude
              ? Number(editForm.longitude)
              : null,
          }),
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Unable to update listing.");
      }

      await fetchListings();

      setEditingId(null);
      setSuccess(
        "Listing updated successfully. It is now waiting for admin approval."
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to update listing."
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    const confirmed = window.confirm(
      "Are you sure you want to permanently delete this listing?"
    );

    if (!confirmed) return;

    setDeletingId(id);
    setError("");
    setSuccess("");

    try {
      const response = await fetch(`/api/listings/${id}`, {
        method: "DELETE",
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Unable to delete listing.");
      }

      setListings((previous) =>
        previous.filter((listing) => listing.id !== id)
      );

      setSuccess("Listing deleted successfully.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to delete listing."
      );
    } finally {
      setDeletingId(null);
    }
  }

  const isEditingAccommodation = listings.some(
    (listing) =>
      listing.id === editingId &&
      (listing.category === "HOSTEL" || listing.category === "ROOM")
  );

  const editingListing = listings.find(
    (listing) => listing.id === editingId
  );

  const editGoogleMapsLink =
    editForm.latitude.trim() !== "" &&
    editForm.longitude.trim() !== ""
      ? `https://www.google.com/maps?q=${editForm.latitude},${editForm.longitude}`
      : null;

  return (
    <main className="min-h-screen bg-gray-50 px-4 py-12">
      <div className="mx-auto max-w-5xl">
        <Link
          href="/"
          className="text-sm font-semibold text-[#1877F2] hover:underline"
        >
          ← Back to Home
        </Link>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-black text-[#111111]">
              My Listings
            </h1>
            <p className="mt-2 text-sm text-gray-500">
              Manage and track the listings you have submitted.
            </p>
          </div>

          <Link
            href="/listings/create"
            className="rounded-lg bg-[#1877F2] px-5 py-3 text-sm font-bold text-white hover:bg-[#1666D1]"
          >
            + Create Listing
          </Link>
        </div>

        {error && (
          <p
            role="alert"
            className="mt-6 rounded-lg bg-red-50 p-4 text-sm text-red-600"
          >
            {error}
          </p>
        )}

        {success && (
          <p className="mt-6 rounded-lg bg-green-50 p-4 text-sm text-green-700">
            {success}
          </p>
        )}

        {loading && (
          <p className="mt-10 text-sm text-gray-500">
            Loading your listings...
          </p>
        )}

        {!loading && !error && listings.length === 0 && (
          <div className="mt-10 rounded-2xl border border-gray-200 bg-white p-10 text-center">
            <h2 className="text-xl font-bold text-[#111111]">
              No listings yet
            </h2>
            <p className="mt-2 text-sm text-gray-500">
              You have not submitted any listings yet.
            </p>
            <Link
              href="/listings/create"
              className="mt-5 inline-block rounded-lg bg-[#1877F2] px-5 py-3 text-sm font-bold text-white"
            >
              Create Your First Listing
            </Link>
          </div>
        )}

        {!loading && listings.length > 0 && (
          <div className="mt-8 grid gap-5">
            {listings.map((listing) => (
              <article
                key={listing.id}
                className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="min-w-0 flex-1">
                    <h2 className="text-xl font-bold text-[#111111]">
                      {listing.title}
                    </h2>

                    <p className="mt-2 text-sm text-gray-500">
                      {listing.category.replaceAll("_", " ")} ·{" "}
                      {listing.city}
                    </p>
                  </div>

                  <span
                    className={`rounded-full px-3 py-1.5 text-xs font-bold ${getStatusStyle(
                      listing.status
                    )}`}
                  >
                    {listing.status}
                  </span>
                </div>

                <p className="mt-4 text-sm leading-6 text-gray-600">
                  {listing.description}
                </p>

                <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm text-gray-500">
                  <span>Address: {listing.address}</span>

                  {listing.price !== null && (
                    <span>
                      Monthly Rent / Price: NPR{" "}
                      {Number(listing.price).toLocaleString()}
                    </span>
                  )}

                  {listing.deposit !== null && (
                    <span>
                      Deposit: NPR{" "}
                      {Number(listing.deposit).toLocaleString()}
                    </span>
                  )}
                </div>

                {(listing.category === "HOSTEL" ||
                  listing.category === "ROOM") && (
                  <div className="mt-4 rounded-xl bg-blue-50 p-4">
                    <h3 className="font-bold text-gray-800">
                      Accommodation Details
                    </h3>

                    <div className="mt-3 flex flex-wrap gap-2 text-sm">
                      {listing.hostelGender && (
                        <span className="rounded-full bg-white px-3 py-1">
                          {listing.hostelGender}
                        </span>
                      )}

                      {listing.roomType && (
                        <span className="rounded-full bg-white px-3 py-1">
                          {listing.roomType}
                        </span>
                      )}

                      {listing.availableBeds !== null && (
                        <span className="rounded-full bg-white px-3 py-1">
                          {listing.availableBeds} Available Beds
                        </span>
                      )}
                    </div>

                    <div className="mt-3 flex flex-wrap gap-3 text-sm text-gray-700">
                      {listing.foodAvailable && <span>✓ Food</span>}
                      {listing.wifiAvailable && <span>✓ Wi-Fi</span>}
                      {listing.attachedBathroom && (
                        <span>✓ Attached Bathroom</span>
                      )}
                      {listing.laundryAvailable && (
                        <span>✓ Laundry</span>
                      )}
                    </div>

                    {listing.latitude !== null &&
                      listing.longitude !== null && (
                        <a
                          href={`https://www.google.com/maps?q=${listing.latitude},${listing.longitude}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-3 inline-block text-sm font-bold text-[#1877F2] hover:underline"
                        >
                          View Saved GPS Location ↗
                        </a>
                      )}
                  </div>
                )}

                <p className="mt-4 text-xs text-gray-400">
                  Submitted:{" "}
                  {new Date(listing.createdAt).toLocaleDateString()}
                </p>

                {editingId === listing.id ? (
                  <form
                    onSubmit={handleUpdate}
                    className="mt-6 space-y-4 border-t border-gray-100 pt-5"
                  >
                    <h3 className="text-lg font-bold">Edit Listing</h3>

                    <input
                      required
                      minLength={3}
                      maxLength={120}
                      value={editForm.title}
                      onChange={(e) =>
                        setEditForm({
                          ...editForm,
                          title: e.target.value,
                        })
                      }
                      placeholder="Listing title"
                      className="w-full rounded-lg border border-gray-300 p-3 text-sm"
                    />

                    <textarea
                      required
                      minLength={10}
                      maxLength={3000}
                      value={editForm.description}
                      onChange={(e) =>
                        setEditForm({
                          ...editForm,
                          description: e.target.value,
                        })
                      }
                      placeholder="Description"
                      rows={4}
                      className="w-full rounded-lg border border-gray-300 p-3 text-sm"
                    />

                    <input
                      type="number"
                      min="0.01"
                      step="0.01"
                      value={editForm.price}
                      onChange={(e) =>
                        setEditForm({
                          ...editForm,
                          price: e.target.value,
                        })
                      }
                      placeholder="Monthly Rent / Price (NPR)"
                      className="w-full rounded-lg border border-gray-300 p-3 text-sm"
                    />

                    <input
                      required
                      minLength={3}
                      maxLength={200}
                      value={editForm.address}
                      onChange={(e) =>
                        setEditForm({
                          ...editForm,
                          address: e.target.value,
                        })
                      }
                      placeholder="Address"
                      className="w-full rounded-lg border border-gray-300 p-3 text-sm"
                    />

                    <input
                      required
                      minLength={2}
                      maxLength={100}
                      value={editForm.city}
                      onChange={(e) =>
                        setEditForm({
                          ...editForm,
                          city: e.target.value,
                        })
                      }
                      placeholder="City"
                      className="w-full rounded-lg border border-gray-300 p-3 text-sm"
                    />

                    {editingListing && (
                      <CategoryFields
                        category={
                          editingListing.category as
                            | "COLLEGE"
                            | "HOSTEL"
                            | "ROOM"
                            | "FOOD"
                            | "TUITION"
                            | "JOB"
                            | "LOCAL_SERVICE"
                        }
                        values={editForm.categoryFields}
                        onChange={(field, value) =>
                          setEditForm({
                            ...editForm,
                            categoryFields: {
                              ...editForm.categoryFields,
                              [field]: value,
                            },
                          })
                        }
                        inputClass="w-full rounded-lg border border-gray-300 bg-white p-3 text-sm"
                        labelClass="mb-2 block text-sm font-semibold"
                      />
                    )}

                    {isEditingAccommodation && (
                      <div className="space-y-4 rounded-xl border border-blue-200 bg-blue-50 p-4">
                        <h4 className="font-bold text-gray-800">
                          Accommodation Information
                        </h4>

                        {editingListing?.category === "HOSTEL" && (
                          <div>
                            <label className="mb-2 block text-sm font-semibold">
                              Hostel Gender
                            </label>

                            <select
                              required
                              value={editForm.hostelGender}
                              onChange={(e) =>
                                setEditForm({
                                  ...editForm,
                                  hostelGender: e.target.value,
                                })
                              }
                              className="w-full rounded-lg border border-gray-300 bg-white p-3 text-sm"
                            >
                              <option value="">Select Gender</option>
                              <option value="BOYS">Boys</option>
                              <option value="GIRLS">Girls</option>
                              <option value="UNISEX">Unisex</option>
                            </select>
                          </div>
                        )}

                        {editingListing?.category === "ROOM" && (
                          <div>
                            <label className="mb-2 block text-sm font-semibold">
                              Room Type
                            </label>

                            <select
                              required
                              value={editForm.roomType}
                              onChange={(e) =>
                                setEditForm({
                                  ...editForm,
                                  roomType: e.target.value,
                                })
                              }
                              className="w-full rounded-lg border border-gray-300 bg-white p-3 text-sm"
                            >
                              <option value="">Select Room Type</option>
                              <option value="SINGLE">Single Room</option>
                              <option value="SHARING">Sharing Room</option>
                              <option value="FLAT">Flat</option>
                              <option value="PG">Paying Guest (PG)</option>
                            </select>
                          </div>
                        )}

                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          value={editForm.deposit}
                          onChange={(e) =>
                            setEditForm({
                              ...editForm,
                              deposit: e.target.value,
                            })
                          }
                          placeholder="Security Deposit (NPR)"
                          className="w-full rounded-lg border border-gray-300 bg-white p-3 text-sm"
                        />

                        <input
                          type="number"
                          min="1"
                          step="1"
                          value={editForm.availableBeds}
                          onChange={(e) =>
                            setEditForm({
                              ...editForm,
                              availableBeds: e.target.value,
                            })
                          }
                          placeholder="Available Beds"
                          className="w-full rounded-lg border border-gray-300 bg-white p-3 text-sm"
                        />

                        <div className="grid gap-3 sm:grid-cols-2">
                          {(
                            [
                              ["foodAvailable", "Food Available"],
                              ["wifiAvailable", "Wi-Fi Available"],
                              ["attachedBathroom", "Attached Bathroom"],
                              ["laundryAvailable", "Laundry Available"],
                            ] as const
                          ).map(([field, label]) => (
                            <label
                              key={field}
                              className="flex items-center gap-3 rounded-lg bg-white p-3 text-sm"
                            >
                              <input
                                type="checkbox"
                                checked={editForm[field]}
                                onChange={(e) =>
                                  setEditForm({
                                    ...editForm,
                                    [field]: e.target.checked,
                                  })
                                }
                                className="h-4 w-4 accent-[#1877F2]"
                              />
                              {label}
                            </label>
                          ))}
                        </div>

                        {/* GPS Location */}
                        <div className="space-y-3 rounded-xl border border-blue-200 bg-white p-4">
                          <div>
                            <h4 className="font-bold text-gray-800">
                              GPS Location
                            </h4>
                            <p className="mt-1 text-xs leading-5 text-gray-500">
                              Add or update the exact location of your hostel or room.
                            </p>
                          </div>

                          <button
                            type="button"
                            onClick={handleGetCurrentLocation}
                            disabled={locationLoading}
                            className="w-full rounded-lg bg-[#1877F2] px-4 py-3 text-sm font-bold text-white hover:bg-[#1666D1] disabled:opacity-50 sm:w-auto"
                          >
                            {locationLoading
                              ? "Getting Location..."
                              : "Use My Current Location"}
                          </button>

                          {editGoogleMapsLink ? (
                            <div className="rounded-lg bg-blue-50 p-3">
                              <p className="text-sm font-semibold text-gray-800">
                                GPS Location Added
                              </p>

                              <p className="mt-2 break-all text-xs text-gray-600">
                                Latitude: {editForm.latitude}
                              </p>

                              <p className="break-all text-xs text-gray-600">
                                Longitude: {editForm.longitude}
                              </p>

                              <a
                                href={editGoogleMapsLink}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="mt-3 inline-block text-sm font-bold text-[#1877F2] hover:underline"
                              >
                                Preview on Google Maps ↗
                              </a>

                              <button
                                type="button"
                                onClick={handleClearLocation}
                                className="mt-3 block text-sm font-semibold text-red-600 hover:underline"
                              >
                                Remove GPS Location
                              </button>
                            </div>
                          ) : (
                            <p className="text-xs text-gray-500">
                              No GPS location selected. Your listing will be saved without an exact map location.
                            </p>
                          )}
                        </div>
                      </div>
                    )}

                    <div className="flex flex-wrap gap-3">
                      <button
                        type="submit"
                        disabled={saving || locationLoading}
                        className="rounded-lg bg-[#1877F2] px-5 py-3 text-sm font-bold text-white disabled:opacity-50"
                      >
                        {saving ? "Saving..." : "Save Changes"}
                      </button>

                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="rounded-lg border border-gray-300 px-5 py-3 text-sm font-bold text-gray-700"
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                ) : (
                  <div className="mt-5 flex flex-wrap gap-3 border-t border-gray-100 pt-5">
                    <button
                      type="button"
                      onClick={() => startEditing(listing)}
                      className="rounded-lg bg-[#1877F2] px-5 py-3 text-sm font-bold text-white hover:bg-[#1666D1]"
                    >
                      Edit Listing
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDelete(listing.id)}
                      disabled={deletingId === listing.id}
                      className="rounded-lg border border-red-500 px-5 py-3 text-sm font-bold text-red-600 hover:bg-red-50 disabled:opacity-50"
                    >
                      {deletingId === listing.id
                        ? "Deleting..."
                        : "Delete Listing"}
                    </button>
                  </div>
                )}
              </article>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
