"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";

export default function ReportListingForm({
  listingId,
  isAuthenticated,
  isOwner,
}: {
  listingId: string;
  isAuthenticated: boolean;
  isOwner: boolean;
}) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError("");
    setSuccess("");

    const form = event.currentTarget;
    const formData = new FormData(form);

    try {
      const response = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          listingId,
          reason: String(formData.get("reason") || ""),
          description:
            String(formData.get("description") || "") || undefined,
        }),
      });
      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Unable to submit report.");
      }

      form.reset();
      setSuccess(result.message || "Report submitted.");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to submit report."
      );
    } finally {
      setLoading(false);
    }
  }

  if (!isAuthenticated) {
    return (
      <p className="text-sm text-gray-500">
        <Link href="/login" className="font-bold text-[#1877F2]">
          Login
        </Link>{" "}
        to report this listing.
      </p>
    );
  }

  if (isOwner) {
    return null;
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <h3 className="text-lg font-bold">Report this Listing</h3>

      <select
        name="reason"
        required
        defaultValue=""
        className="w-full rounded-lg border border-gray-300 bg-white p-3 text-sm"
      >
        <option value="" disabled>
          Select a reason
        </option>
        <option value="SUSPICIOUS">Suspicious</option>
        <option value="MISLEADING">Misleading</option>
        <option value="DUPLICATE">Duplicate</option>
        <option value="EXPIRED">Expired</option>
        <option value="INAPPROPRIATE">Inappropriate</option>
        <option value="OTHER">Other</option>
      </select>

      <textarea
        name="description"
        maxLength={1000}
        rows={4}
        placeholder="Optional details"
        className="w-full rounded-lg border border-gray-300 p-3 text-sm"
      />

      {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
      {success && <p role="status" className="text-sm text-green-700">{success}</p>}

      <button
        type="submit"
        disabled={loading}
        className="rounded-lg border border-red-500 px-5 py-3 text-sm font-bold text-red-600 disabled:opacity-50"
      >
        {loading ? "Submitting..." : "Submit Report"}
      </button>
    </form>
  );
}
