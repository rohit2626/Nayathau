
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
  images?: string[];
  phone: string | null;
  createdAt: string;

  hostelGender?: string | null;
  roomType?: string | null;
  deposit?: string | number | null;
  availableBeds?: number | null;

  foodAvailable?: boolean;
  wifiAvailable?: boolean;
  attachedBathroom?: boolean;
  laundryAvailable?: boolean;

  // Food Finder
  foodType?: string | null;
  openingTime?: string | null;
  closingTime?: string | null;
  deliveryAvailable?: boolean;

  latitude?: number | null;
  longitude?: number | null;
  distanceKm?: number | null;
};

type FavoriteResponse = {
  listing?: {
    id?: string;
  };
};

function formatMoney(value: string | number | null | undefined) {
  if (value === null || value === undefined || value === "") {
    return "Contact for price";
  }

  return `NPR ${Number(value).toLocaleString("en-IN")}`;
}

function formatLabel(value?: string | null) {
  if (!value) return "";

  return value
    .split("_")
    .map(
      (word) => word.charAt(0) + word.slice(1).toLowerCase()
    )
    .join(" ");
}

function formatTime(value?: string | null) {
  if (!value) return "";

  const [hours, minutes] = value.split(":").map(Number);

  if (Number.isNaN(hours) || Number.isNaN(minutes)) {
    return value;
  }

  const period = hours >= 12 ? "PM" : "AM";
  const displayHours = hours % 12 || 12;

  return `${displayHours}:${String(minutes).padStart(2, "0")} ${period}`;
}

export default function ListingsPage() {
  const [listings, setListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [totalListings, setTotalListings] = useState(0);
  const [serverTotalPages, setServerTotalPages] = useState(1);
  const [cities, setCities] = useState<string[]>([]);
  const [categories, setCategories] = useState<string[]>([]);

  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCity, setSelectedCity] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("");
  const [selectedGender, setSelectedGender] = useState("");
  const [selectedRoomType, setSelectedRoomType] = useState("");
  const [selectedFoodType, setSelectedFoodType] = useState("");
  const [sortBy, setSortBy] = useState("newest");
  const [educationLevel, setEducationLevel] = useState("");
  const [teachingMode, setTeachingMode] = useState("");
  const [jobType, setJobType] = useState("");
  const [priceRange, setPriceRange] = useState("");
  const [availabilityStatus, setAvailabilityStatus] =
    useState("");
  const [serviceCategory, setServiceCategory] = useState("");
  const [latitude, setLatitude] = useState<number | null>(null);
  const [longitude, setLongitude] = useState<number | null>(null);
  const [radiusKm, setRadiusKm] = useState(5);
  const [locationError, setLocationError] = useState("");

  const [favoriteIds, setFavoriteIds] = useState<string[]>([]);
  const [pendingFavoriteIds, setPendingFavoriteIds] = useState<string[]>([]);
  const [favoriteMessage, setFavoriteMessage] = useState("");

  const [currentPage, setCurrentPage] = useState(1);
  const listingsPerPage = 6;

  useEffect(() => {
    const controller = new AbortController();

    async function fetchListings() {
      setLoading(true);
      setError("");

      try {
        const params = new URLSearchParams({
          page: String(currentPage),
          pageSize: String(listingsPerPage),
          sort: sortBy,
        });

        if (searchTerm.trim()) {
          params.set("search", searchTerm.trim());
        }
        if (selectedCity) params.set("city", selectedCity);
        if (selectedCategory) {
          params.set("category", selectedCategory);
        }
        if (selectedGender) {
          params.set("hostelGender", selectedGender);
        }
        if (selectedRoomType) {
          params.set("roomType", selectedRoomType);
        }
        if (selectedFoodType) {
          params.set("foodType", selectedFoodType);
        }
        if (educationLevel) {
          params.set("educationLevel", educationLevel);
        }
        if (teachingMode) {
          params.set("teachingMode", teachingMode);
        }
        if (jobType) params.set("jobType", jobType);
        if (priceRange) params.set("priceRange", priceRange);
        if (availabilityStatus) {
          params.set("availabilityStatus", availabilityStatus);
        }
        if (serviceCategory) {
          params.set("serviceCategory", serviceCategory);
        }
        if (latitude !== null && longitude !== null) {
          params.set("latitude", String(latitude));
          params.set("longitude", String(longitude));
          params.set("radiusKm", String(radiusKm));
        }

        const response = await fetch(
          `/api/listings?${params.toString()}`,
          {
          cache: "no-store",
            signal: controller.signal,
          }
        );

        const result = await response.json();

        if (!response.ok) {
          throw new Error(result.message || "Unable to load listings.");
        }

        setListings(result.listings || []);
        setTotalListings(
          result.pagination?.total || 0
        );
        setServerTotalPages(
          result.pagination?.totalPages || 1
        );
        setCities(result.cities || []);
        setCategories(result.categories || []);
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") {
          return;
        }

        setError(
          err instanceof Error ? err.message : "Something went wrong."
        );
      } finally {
        setLoading(false);
      }
    }

    const timeout = setTimeout(
      fetchListings,
      searchTerm ? 300 : 0
    );

    return () => {
      clearTimeout(timeout);
      controller.abort();
    };
  }, [
    currentPage,
    searchTerm,
    selectedCity,
    selectedCategory,
    selectedGender,
    selectedRoomType,
    selectedFoodType,
    educationLevel,
    teachingMode,
    jobType,
    priceRange,
    availabilityStatus,
    serviceCategory,
    sortBy,
    latitude,
    longitude,
    radiusKm,
  ]);

  useEffect(() => {
    async function fetchFavorites() {
      try {
        const response = await fetch("/api/favorites", {
          cache: "no-store",
        });

        if (!response.ok) return;

        const result: { favorites?: FavoriteResponse[] } =
          await response.json();

        const ids = (result.favorites || [])
          .map((favorite) => favorite.listing?.id)
          .filter((id): id is string => Boolean(id));

        setFavoriteIds(ids);
      } catch (err) {
        console.error("Fetch favorites error:", err);
      }
    }

    fetchFavorites();
  }, []);

  async function toggleFavorite(listingId: string) {
    if (pendingFavoriteIds.includes(listingId)) return;

    const isFavorite = favoriteIds.includes(listingId);

    setFavoriteMessage("");
    setPendingFavoriteIds((previous) => [...previous, listingId]);

    try {
      const response = await fetch("/api/favorites", {
        method: isFavorite ? "DELETE" : "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ listingId }),
      });

      const result: { message?: string } = await response
        .json()
        .catch(() => ({}));

      if (response.status === 401) {
        setFavoriteMessage(
          "Please login to save listings to your favorites."
        );
        return;
      }

      if (!response.ok) {
        throw new Error(result.message || "Unable to update favorites.");
      }

      if (isFavorite) {
        setFavoriteIds((previous) =>
          previous.filter((id) => id !== listingId)
        );
        setFavoriteMessage("Removed from your favorites.");
      } else {
        setFavoriteIds((previous) =>
          previous.includes(listingId)
            ? previous
            : [...previous, listingId]
        );
        setFavoriteMessage("Added to your favorites successfully.");
      }
    } catch (err) {
      setFavoriteMessage(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setPendingFavoriteIds((previous) =>
        previous.filter((id) => id !== listingId)
      );
    }
  }

  const sortedListings = listings;
  const currentListings = listings;
  const totalPages = serverTotalPages;

  function clearFilters() {
    setSearchTerm("");
    setSelectedCity("");
    setSelectedCategory("");
    setSelectedGender("");
    setSelectedRoomType("");
    setSelectedFoodType("");
    setSortBy("newest");
    setEducationLevel("");
    setTeachingMode("");
    setJobType("");
    setPriceRange("");
    setAvailabilityStatus("");
    setServiceCategory("");
    setLatitude(null);
    setLongitude(null);
    setRadiusKm(5);
    setLocationError("");
    setCurrentPage(1);
  }

  function getCurrentLocation() {
    setLocationError("");

    if (!navigator.geolocation) {
      setLocationError("Location is not supported by your browser.");
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLatitude(position.coords.latitude);
        setLongitude(position.coords.longitude);
        setCurrentPage(1);
      },
      () => {
        setLocationError(
          "Unable to get your location. Please check browser permission."
        );
      },
      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 0,
      }
    );
  }

  function getWhatsAppLink(phone: string) {
    let digits = phone.replace(/\D/g, "");

    if (digits.length === 10 && digits.startsWith("9")) {
      digits = `977${digits}`;
    }

    if (digits.length < 8) return null;

    return `https://wa.me/${digits}`;
  }

  return (
    <main className="min-h-screen bg-gray-50 px-4 py-10 sm:py-12">
      <div className="mx-auto max-w-7xl">
        <Link
          href="/"
          className="text-sm font-bold text-[#1877F2] hover:underline"
        >
          ← Back to Home
        </Link>

        <div className="mt-8">
          <p className="text-sm font-bold uppercase tracking-widest text-[#1877F2]">
            Explore Naya Thau
          </p>

          <h1 className="mt-3 text-3xl font-black text-[#111111] md:text-5xl">
            Discover places near you.
          </h1>

          <p className="mt-3 max-w-2xl text-gray-600">
            Find rooms, hostels, colleges, restaurants, cafes and
            services around your preferred location.
          </p>
        </div>

        <div className="mt-8 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
          <h2 className="mb-4 text-lg font-bold text-[#111111]">
            Find Your Place
          </h2>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Search title, location, food..."
              className="w-full rounded-xl border border-gray-300 px-4 py-3 text-sm text-[#111111] outline-none focus:border-[#1877F2] focus:ring-2 focus:ring-blue-100"
            />

            <select
              value={selectedCity}
              onChange={(e) => {
                setSelectedCity(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full rounded-xl border border-gray-300 bg-white px-4 py-3 text-sm text-[#111111] outline-none focus:border-[#1877F2]"
            >
              <option value="">All Cities</option>
              {cities.map((city) => (
                <option key={city} value={city}>
                  {city}
                </option>
              ))}
            </select>

            <select
              value={selectedCategory}
              onChange={(e) => {
                setSelectedCategory(e.target.value);
                setSelectedFoodType("");
                setSelectedGender("");
                setSelectedRoomType("");
                setEducationLevel("");
                setTeachingMode("");
                setJobType("");
                setPriceRange("");
                setServiceCategory("");
                setCurrentPage(1);
              }}
              className="w-full rounded-xl border border-gray-300 bg-white px-4 py-3 text-sm text-[#111111] outline-none focus:border-[#1877F2]"
            >
              <option value="">All Categories</option>
              {categories.map((category) => (
                <option key={category} value={category}>
                  {formatLabel(category)}
                </option>
              ))}
            </select>

            {selectedCategory === "HOSTEL" && (
              <select
                value={selectedGender}
                onChange={(e) => {
                  setSelectedGender(e.target.value);
                  setCurrentPage(1);
                }}
                className="w-full rounded-xl border border-gray-300 bg-white px-4 py-3 text-sm text-[#111111] outline-none focus:border-[#1877F2]"
              >
                <option value="">All Hostel Types</option>
                <option value="BOYS">Boys Hostel</option>
                <option value="GIRLS">Girls Hostel</option>
                <option value="UNISEX">Unisex Hostel</option>
              </select>
            )}

            {selectedCategory === "ROOM" && (
              <select
                value={selectedRoomType}
                onChange={(e) => {
                  setSelectedRoomType(e.target.value);
                  setCurrentPage(1);
                }}
                className="w-full rounded-xl border border-gray-300 bg-white px-4 py-3 text-sm text-[#111111] outline-none focus:border-[#1877F2]"
              >
                <option value="">All Room Types</option>
                <option value="SINGLE">Single Room</option>
                <option value="SHARING">Sharing Room</option>
                <option value="FLAT">Flat</option>
                <option value="PG">PG</option>
              </select>
            )}

            {selectedCategory === "FOOD" && (
              <select
                value={selectedFoodType}
                onChange={(e) => {
                  setSelectedFoodType(e.target.value);
                  setCurrentPage(1);
                }}
                className="w-full rounded-xl border border-gray-300 bg-white px-4 py-3 text-sm text-[#111111] outline-none focus:border-[#1877F2]"
              >
                <option value="">All Food Types</option>
                <option value="RESTAURANT">Restaurant</option>
                <option value="CAFE">Cafe</option>
                <option value="MESS">Mess</option>
                <option value="FAST_FOOD">Fast Food</option>
              </select>
            )}

            {selectedCategory === "COLLEGE" && (
              <select
                value={educationLevel}
                onChange={(event) => {
                  setEducationLevel(event.target.value);
                  setCurrentPage(1);
                }}
                className="w-full rounded-xl border border-gray-300 bg-white px-4 py-3 text-sm"
              >
                <option value="">All Education Levels</option>
                <option value="SCHOOL">School</option>
                <option value="COLLEGE">College</option>
                <option value="INSTITUTE">Institute</option>
              </select>
            )}

            {selectedCategory === "TUITION" && (
              <select
                value={teachingMode}
                onChange={(event) => {
                  setTeachingMode(event.target.value);
                  setCurrentPage(1);
                }}
                className="w-full rounded-xl border border-gray-300 bg-white px-4 py-3 text-sm"
              >
                <option value="">All Teaching Modes</option>
                <option value="ONLINE">Online</option>
                <option value="OFFLINE">Offline</option>
                <option value="BOTH">Online and Offline</option>
              </select>
            )}

            {selectedCategory === "JOB" && (
              <select
                value={jobType}
                onChange={(event) => {
                  setJobType(event.target.value);
                  setCurrentPage(1);
                }}
                className="w-full rounded-xl border border-gray-300 bg-white px-4 py-3 text-sm"
              >
                <option value="">All Job Types</option>
                <option value="FULL_TIME">Full Time</option>
                <option value="PART_TIME">Part Time</option>
                <option value="INTERNSHIP">Internship</option>
                <option value="CONTRACT">Contract</option>
                <option value="FREELANCE">Freelance</option>
              </select>
            )}

            {selectedCategory === "FOOD" && (
              <select
                value={priceRange}
                onChange={(event) => {
                  setPriceRange(event.target.value);
                  setCurrentPage(1);
                }}
                className="w-full rounded-xl border border-gray-300 bg-white px-4 py-3 text-sm"
              >
                <option value="">All Price Ranges</option>
                <option value="BUDGET">Budget</option>
                <option value="MODERATE">Moderate</option>
                <option value="PREMIUM">Premium</option>
              </select>
            )}

            {selectedCategory === "LOCAL_SERVICE" && (
              <input
                type="text"
                value={serviceCategory}
                onChange={(event) => {
                  setServiceCategory(event.target.value);
                  setCurrentPage(1);
                }}
                placeholder="Service category..."
                className="w-full rounded-xl border border-gray-300 px-4 py-3 text-sm"
              />
            )}

            <select
              value={availabilityStatus}
              onChange={(event) => {
                setAvailabilityStatus(event.target.value);
                setCurrentPage(1);
              }}
              className="w-full rounded-xl border border-gray-300 bg-white px-4 py-3 text-sm"
            >
              <option value="">Any Availability</option>
              <option value="AVAILABLE">Available</option>
              <option value="UNAVAILABLE">Unavailable</option>
              <option value="CONTACT_FOR_AVAILABILITY">
                Contact for Availability
              </option>
            </select>

            <select
              value={sortBy}
              onChange={(e) => {
                setSortBy(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full rounded-xl border border-gray-300 bg-white px-4 py-3 text-sm text-[#111111] outline-none focus:border-[#1877F2]"
            >
              <option value="newest">Newest First</option>
              <option value="oldest">Oldest First</option>
              <option value="price-low">Price: Low to High</option>
              <option value="price-high">Price: High to Low</option>
            </select>

            <div className="rounded-xl border border-gray-300 p-3">
              <button
                type="button"
                onClick={getCurrentLocation}
                className="w-full rounded-lg bg-[#1877F2] px-4 py-2 text-sm font-bold text-white"
              >
                Use My Location
              </button>

              {latitude !== null && longitude !== null && (
                <div className="mt-3">
                  <label
                    htmlFor="radius"
                    className="block text-xs font-semibold text-gray-600"
                  >
                    Search radius
                  </label>
                  <select
                    id="radius"
                    value={radiusKm}
                    onChange={(event) => {
                      setRadiusKm(Number(event.target.value));
                      setCurrentPage(1);
                    }}
                    className="mt-2 w-full rounded-lg border border-gray-300 p-2 text-sm"
                  >
                    <option value={1}>1 km</option>
                    <option value={5}>5 km</option>
                    <option value={10}>10 km</option>
                  </select>
                </div>
              )}

              {locationError && (
                <p role="alert" className="mt-2 text-xs text-red-600">
                  {locationError}
                </p>
              )}
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-gray-600">
              Showing{" "}
              <strong className="text-[#111111]">
                {totalListings}
              </strong>{" "}
              places
            </p>

            <button
              type="button"
              onClick={clearFilters}
              className="rounded-lg border border-[#1877F2] px-4 py-2 text-sm font-semibold text-[#1877F2] transition hover:bg-blue-50"
            >
              Clear Filters
            </button>
          </div>
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-bold text-[#111111]">
            Available Listings
          </h2>

          <span className="rounded-full bg-blue-50 px-4 py-2 text-sm font-bold text-[#1877F2]">
            {totalListings} Places Found
          </span>
        </div>

        {favoriteMessage && (
          <div className="mt-4 rounded-xl border border-blue-100 bg-blue-50 p-4 text-sm text-blue-800">
            <p>{favoriteMessage}</p>

            {favoriteMessage.includes("Please login") && (
              <Link
                href="/login"
                className="mt-2 inline-block font-bold underline"
              >
                Login Now →
              </Link>
            )}
          </div>
        )}

        {loading && (
          <p className="mt-10 text-center text-gray-500">
            Loading available places...
          </p>
        )}

        {error && (
          <p className="mt-10 rounded-xl bg-red-50 p-4 text-center text-red-600">
            {error}
          </p>
        )}

        {!loading && !error && totalListings === 0 && (
          <div className="mt-10 rounded-2xl border border-gray-200 bg-white p-12 text-center">
            <h3 className="text-xl font-bold text-[#111111]">
              No listings available yet.
            </h3>
            <p className="mt-2 text-gray-500">
              Please check again later.
            </p>
          </div>
        )}

        {!loading &&
          !error &&
          totalListings > 0 &&
          currentListings.length === 0 && (
            <div className="mt-10 rounded-2xl border border-gray-200 bg-white p-12 text-center">
              <h3 className="text-xl font-bold text-[#111111]">
                No matching places found.
              </h3>
              <p className="mt-2 text-gray-500">
                Try another search or change your filters.
              </p>
              <button
                type="button"
                onClick={clearFilters}
                className="mt-5 rounded-xl bg-[#1877F2] px-6 py-3 font-semibold text-white transition hover:bg-blue-700"
              >
                Clear Filters
              </button>
            </div>
          )}

        {!loading && !error && currentListings.length > 0 && (
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {currentListings.map((listing) => {
              const isFavorite = favoriteIds.includes(listing.id);
              const isPending = pendingFavoriteIds.includes(listing.id);

              const listingImages =
                listing.images && listing.images.length > 0
                  ? listing.images
                  : listing.image
                    ? [listing.image]
                    : [];

              const whatsappLink = listing.phone
                ? getWhatsAppLink(listing.phone)
                : null;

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

              const facilities = [
                listing.foodAvailable && "Food",
                listing.wifiAvailable && "Wi-Fi",
                listing.attachedBathroom && "Attached Bathroom",
                listing.laundryAvailable && "Laundry",
              ].filter(
                (facility): facility is string =>
                  typeof facility === "string"
              );

              return (
                <article
                  key={listing.id}
                  className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-lg"
                >
                  <div className="relative">
                    {listingImages.length > 0 ? (
                      <img
                        src={listingImages[0]}
                        alt={listing.title}
                        className="h-52 w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-52 items-center justify-center bg-gray-100">
                        <span className="text-6xl text-gray-400">
                          {isFood ? "🍽️" : "⌂"}
                        </span>
                      </div>
                    )}

                    {listingImages.length > 1 && (
                      <span className="absolute bottom-3 left-3 rounded-full bg-black/70 px-3 py-1 text-xs font-semibold text-white">
                        {listingImages.length} Photos
                      </span>
                    )}

                    <button
                      type="button"
                      onClick={() => toggleFavorite(listing.id)}
                      disabled={isPending}
                      aria-label={
                        isFavorite
                          ? "Remove from favorites"
                          : "Add to favorites"
                      }
                      title={
                        isFavorite
                          ? "Remove from favorites"
                          : "Add to favorites"
                      }
                      className={`absolute right-3 top-3 flex h-11 w-11 items-center justify-center rounded-full bg-white text-2xl shadow-md transition hover:scale-110 disabled:cursor-not-allowed disabled:opacity-50 ${
                        isFavorite
                          ? "text-rose-500"
                          : "text-gray-500 hover:text-rose-500"
                      }`}
                    >
                      {isPending ? "…" : isFavorite ? "♥" : "♡"}
                    </button>
                  </div>

                  <div className="p-5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-[#1877F2]">
                        {formatLabel(listing.category)}
                      </span>

                      {listing.category === "HOSTEL" &&
                        listing.hostelGender && (
                          <span className="rounded-full bg-gray-100 px-3 py-1 text-xs font-semibold text-gray-700">
                            {formatLabel(listing.hostelGender)} Hostel
                          </span>
                        )}

                      {listing.category === "ROOM" &&
                        listing.roomType && (
                          <span className="rounded-full bg-gray-100 px-3 py-1 text-xs font-semibold text-gray-700">
                            {formatLabel(listing.roomType)} Room
                          </span>
                        )}

                      {isFood && listing.foodType && (
                        <span className="rounded-full bg-orange-50 px-3 py-1 text-xs font-bold text-orange-700">
                          {formatLabel(listing.foodType)}
                        </span>
                      )}

                      {isFood && listing.deliveryAvailable && (
                        <span className="rounded-full bg-green-50 px-3 py-1 text-xs font-bold text-green-700">
                          Delivery Available
                        </span>
                      )}
                    </div>

                    <h3 className="mt-4 text-xl font-bold text-[#111111]">
                      {listing.title}
                    </h3>

                    <p className="mt-2 text-sm text-gray-500">
                      {listing.city}, {listing.address}
                    </p>

                    {googleMapsLink && (
                      <a
                        href={googleMapsLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-3 inline-flex items-center gap-2 rounded-lg border border-[#1877F2] px-4 py-2 text-sm font-bold text-[#1877F2] transition hover:bg-blue-50"
                      >
                        <span>📍</span>
                        View on Map
                      </a>
                    )}

                    {listing.distanceKm !== null &&
                      listing.distanceKm !== undefined && (
                        <p className="mt-3 text-sm font-semibold text-[#1877F2]">
                          {listing.distanceKm.toFixed(1)} km away
                        </p>
                      )}

                    <p className="mt-3 line-clamp-2 text-sm leading-6 text-gray-600">
                      {listing.description}
                    </p>

                    {isFood && (
                      <div className="mt-4 space-y-3 rounded-xl bg-orange-50 p-4">
                        <div>
                          <p className="text-xs text-gray-500">
                            Average Food Price
                          </p>
                          <p className="mt-1 text-xl font-black text-[#1877F2]">
                            {formatMoney(listing.price)}
                          </p>
                        </div>

                        {(listing.openingTime || listing.closingTime) && (
                          <div>
                            <p className="text-xs font-semibold text-gray-500">
                              Opening Hours
                            </p>
                            <p className="mt-1 text-sm font-bold text-[#111111]">
                              {formatTime(listing.openingTime)} –{" "}
                              {formatTime(listing.closingTime)}
                            </p>
                          </div>
                        )}
                      </div>
                    )}

                    {isAccommodation && (
                      <div className="mt-4 space-y-3 rounded-xl bg-gray-50 p-3">
                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <p className="text-xs text-gray-500">
                              Monthly Rent
                            </p>
                            <p className="mt-1 text-sm font-bold text-[#111111]">
                              {formatMoney(listing.price)}
                            </p>
                          </div>

                          <div>
                            <p className="text-xs text-gray-500">
                              Deposit
                            </p>
                            <p className="mt-1 text-sm font-bold text-[#111111]">
                              {formatMoney(listing.deposit)}
                            </p>
                          </div>
                        </div>

                        {listing.availableBeds !== null &&
                          listing.availableBeds !== undefined && (
                            <p className="text-sm font-semibold text-gray-700">
                              Available Beds: {listing.availableBeds}
                            </p>
                          )}

                        {facilities.length > 0 && (
                          <div className="flex flex-wrap gap-2">
                            {facilities.map((facility) => (
                              <span
                                key={facility}
                                className="rounded-full border border-gray-200 bg-white px-2.5 py-1 text-xs font-medium text-gray-700"
                              >
                                ✓ {facility}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    )}

                    {!isAccommodation && !isFood && (
                      <div className="mt-5 border-t border-gray-100 pt-4">
                        <p className="text-xs text-gray-400">Price</p>
                        <p className="mt-1 text-xl font-black text-[#1877F2]">
                          {formatMoney(listing.price)}
                        </p>
                      </div>
                    )}

                    <Link
                      href={`/listings/${listing.id}`}
                      className="mt-5 block rounded-xl bg-[#1877F2] px-5 py-3 text-center text-sm font-bold text-white transition hover:bg-blue-700"
                    >
                      View Details →
                    </Link>

                    {listing.phone && (
                      <div className="mt-3 grid grid-cols-2 gap-2">
                        <a
                          href={`tel:${listing.phone}`}
                          className="rounded-xl border border-[#1877F2] px-3 py-3 text-center text-sm font-bold text-[#1877F2] transition hover:bg-blue-50"
                        >
                          Call Owner
                        </a>

                        {whatsappLink ? (
                          <a
                            href={whatsappLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="rounded-xl bg-[#111111] px-3 py-3 text-center text-sm font-bold text-white transition hover:bg-gray-800"
                          >
                            WhatsApp
                          </a>
                        ) : (
                          <span className="rounded-xl bg-gray-100 px-3 py-3 text-center text-sm text-gray-400">
                            WhatsApp N/A
                          </span>
                        )}
                      </div>
                    )}

                    <p className="mt-3 text-xs text-gray-400">
                      Posted on{" "}
                      {new Date(listing.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {!loading && !error && totalPages > 1 && (
          <div className="mt-12 flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => setCurrentPage((page) => page - 1)}
              disabled={currentPage === 1}
              className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-semibold text-[#111111] transition hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-40"
            >
              ← Previous
            </button>

            {Array.from(
              { length: totalPages },
              (_, index) => index + 1
            ).map((page) => (
              <button
                type="button"
                key={page}
                onClick={() => setCurrentPage(page)}
                className={`h-10 min-w-10 rounded-lg px-3 text-sm font-bold transition ${
                  currentPage === page
                    ? "bg-[#1877F2] text-white"
                    : "border border-gray-300 text-[#111111] hover:bg-blue-50"
                }`}
              >
                {page}
              </button>
            ))}

            <button
              type="button"
              onClick={() => setCurrentPage((page) => page + 1)}
              disabled={currentPage === totalPages}
              className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-semibold text-[#111111] transition hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Next →
            </button>
          </div>
        )}

        {!loading && !error && sortedListings.length > 0 && (
          <p className="mt-4 text-center text-sm text-gray-500">
            Page {currentPage} of {Math.max(totalPages, 1)}
          </p>
        )}
      </div>
    </main>
  );
}
