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
  phone: string | null;
  createdAt: string;
  owner?: {
    name: string;
    phone: string | null;
  };
};

type Favorite = {
  id: string;
  listing: Listing;
};

export default function FavoritesPage() {
  const [favorites, setFavorites] = useState<Favorite[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [removingId, setRemovingId] = useState("");

  // Fetch favorites
  useEffect(() => {
    async function fetchFavorites() {
      try {
        const response = await fetch("/api/favorites", {
          cache: "no-store",
        });

        const result = await response.json();

        if (response.status === 401) {
          setError("Please login to view your favorites.");
          return;
        }

        if (!response.ok) {
          throw new Error(
            result.message || "Unable to load favorites."
          );
        }

        setFavorites(result.favorites || []);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Something went wrong."
        );
      } finally {
        setLoading(false);
      }
    }

    fetchFavorites();
  }, []);

  // Remove from favorites
  async function removeFavorite(listingId: string) {
    if (removingId) return;

    setRemovingId(listingId);
    setError("");

    try {
      const response = await fetch("/api/favorites", {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ listingId }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.message || "Unable to remove favorite."
        );
      }

      setFavorites((previous) =>
        previous.filter(
          (favorite) => favorite.listing.id !== listingId
        )
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong."
      );
    } finally {
      setRemovingId("");
    }
  }

  return (
    <main className="min-h-screen bg-gray-50 px-4 py-12">
      <div className="mx-auto max-w-7xl">

        {/* Back Navigation */}
        <Link
          href="/listings"
          className="text-sm font-semibold text-[#2563EB] hover:underline"
        >
          ← Back to Listings
        </Link>

        {/* Header */}
        <div className="mt-8">
          <p className="text-sm font-bold uppercase tracking-widest text-[#4F46E5]">
            Your Collection
          </p>

          <h1 className="mt-3 text-3xl font-black text-[#111827] md:text-5xl">
            My Favorites <span className="text-rose-500">♥</span>
          </h1>

          <p className="mt-3 max-w-2xl text-gray-500">
            All your saved places in one place. Find them
            whenever you need.
          </p>
        </div>

        {/* Favorites Count */}
        <div className="mt-8 flex items-center justify-between rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
          <div>
            <p className="text-sm text-gray-500">
              Saved Listings
            </p>

            <p className="mt-1 text-2xl font-black text-[#2563EB]">
              {favorites.length}
            </p>
          </div>

          <span className="text-3xl text-rose-500">♥</span>
        </div>

        {/* Error */}
        {error && (
          <div className="mt-6 rounded-xl border border-red-100 bg-red-50 p-4 text-sm text-red-600">
            {error}

            {error.includes("login") && (
              <div className="mt-3">
                <Link
                  href="/login"
                  className="font-bold underline"
                >
                  Login Now →
                </Link>
              </div>
            )}
          </div>
        )}

        {/* Loading */}
        {loading && (
          <p className="mt-12 text-center text-gray-500">
            Loading your favorites...
          </p>
        )}

        {/* Empty Favorites */}
        {!loading && !error && favorites.length === 0 && (
          <div className="mt-10 rounded-3xl border border-gray-200 bg-white px-6 py-16 text-center shadow-sm">

            <div className="text-6xl text-rose-400">
              ♡
            </div>

            <h2 className="mt-5 text-2xl font-bold text-[#111827]">
              No Favorites Yet
            </h2>

            <p className="mx-auto mt-3 max-w-md text-gray-500">
              You haven&apos;t saved any listings yet.
              Explore Naya Thau and save the places
              you like.
            </p>

            <Link
              href="/listings"
              className="mt-7 inline-block rounded-xl bg-gradient-to-r from-[#2563EB] to-[#4F46E5] px-7 py-3 font-bold text-white shadow-md transition hover:opacity-90"
            >
              Explore Listings →
            </Link>
          </div>
        )}

        {/* Favorite Cards */}
        {!loading && !error && favorites.length > 0 && (
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">

            {favorites.map((favorite) => {
              const listing = favorite.listing;
              const isRemoving = removingId === listing.id;

              return (
                <article
                  key={favorite.id}
                  className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-lg"
                >

                  {/* Image */}
                  <div className="relative">
                    {listing.image ? (
                      <img
                        src={listing.image}
                        alt={listing.title}
                        className="h-52 w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-52 items-center justify-center bg-gray-100">
                        <span className="text-6xl text-gray-400">
                          ⌂
                        </span>
                      </div>
                    )}

                    <span className="absolute right-3 top-3 flex h-11 w-11 items-center justify-center rounded-full bg-white text-2xl text-rose-500 shadow-md">
                      ♥
                    </span>
                  </div>

                  {/* Details */}
                  <div className="p-5">

                    <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-[#2563EB]">
                      {listing.category}
                    </span>

                    <h2 className="mt-4 text-xl font-bold text-[#111827]">
                      {listing.title}
                    </h2>

                    <p className="mt-2 text-sm text-gray-500">
                      {listing.city}, {listing.address}
                    </p>

                    <p className="mt-3 line-clamp-2 text-sm leading-6 text-gray-600">
                      {listing.description}
                    </p>

                    {/* Price */}
                    <div className="mt-5 border-t border-gray-100 pt-4">
                      <p className="text-xs text-gray-400">
                        Price
                      </p>

                      <p className="mt-1 text-xl font-black text-[#2563EB]">
                        {listing.price !== null
                          ? `NPR ${Number(
                              listing.price
                            ).toLocaleString()}`
                          : "Contact for price"}
                      </p>
                    </div>

                    {/* View Details */}
                    <Link
                      href={`/listings/${listing.id}`}
                      className="mt-5 block rounded-xl bg-gradient-to-r from-[#2563EB] to-[#4F46E5] px-5 py-3 text-center text-sm font-bold text-white transition hover:opacity-90"
                    >
                      View Details →
                    </Link>

                    {/* Contact Owner */}
                    {listing.phone && (
                      <a
                        href={`tel:${listing.phone}`}
                        className="mt-3 block rounded-xl border border-[#2563EB] px-5 py-3 text-center text-sm font-bold text-[#2563EB] transition hover:bg-blue-50"
                      >
                        Contact Owner
                      </a>
                    )}

                    {/* Remove Favorite */}
                    <button
                      type="button"
                      onClick={() => removeFavorite(listing.id)}
                      disabled={Boolean(removingId)}
                      className="mt-3 w-full rounded-xl border border-rose-200 px-5 py-3 text-sm font-bold text-rose-500 transition hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {isRemoving
                        ? "Removing..."
                        : "♥ Remove from Favorites"}
                    </button>

                    <p className="mt-3 text-xs text-gray-400">
                      Posted on{" "}
                      {new Date(
                        listing.createdAt
                      ).toLocaleDateString()}
                    </p>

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