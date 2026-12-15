"use client";

import { useState, type FormEvent } from "react";

export function getVerificationRequestViewState(
  verificationStatus: string,
  submitted: boolean
) {
  if (verificationStatus === "VERIFIED") {
    return "VERIFIED";
  }

  if (
    verificationStatus === "PENDING" ||
    submitted
  ) {
    return "PENDING";
  }

  return "FORM";
}

export default function VerificationRequestForm({
  listingId,
  isOwner,
  verificationStatus,
}: {
  listingId: string;
  isOwner: boolean;
  verificationStatus: string;
}) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [submitted, setSubmitted] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError("");
    setSuccess("");

    const formData = new FormData(event.currentTarget);

    try {
      const response = await fetch("/api/verifications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          listingId,
          requestMessage:
            String(formData.get("requestMessage") || "") ||
            undefined,
        }),
      });
      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.message || "Unable to request verification."
        );
      }

      setSuccess(result.message || "Verification requested.");
      setSubmitted(true);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to request verification."
      );
    } finally {
      setLoading(false);
    }
  }

  if (!isOwner) {
    return null;
  }

  const viewState = getVerificationRequestViewState(
    verificationStatus,
    submitted
  );

  if (viewState === "VERIFIED") {
    return (
      <p className="text-sm font-bold text-green-700">
        This listing is verified by an admin.
      </p>
    );
  }

  if (viewState === "PENDING") {
    return (
      <p className="text-sm text-gray-600">
        Verification review is pending.
      </p>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <h3 className="text-lg font-bold">Request Listing Verification</h3>
      <p className="text-sm text-gray-500">
        An admin will review the listing before verification.
      </p>
      <textarea
        name="requestMessage"
        maxLength={1000}
        rows={3}
        placeholder="Optional information for the reviewer"
        className="w-full rounded-lg border border-gray-300 p-3 text-sm"
      />
      {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
      {success && <p role="status" className="text-sm text-green-700">{success}</p>}
      <button
        type="submit"
        disabled={loading}
        className="rounded-lg bg-[#1877F2] px-5 py-3 text-sm font-bold text-white disabled:opacity-50"
      >
        {loading ? "Submitting..." : "Request Verification"}
      </button>
    </form>
  );
}
