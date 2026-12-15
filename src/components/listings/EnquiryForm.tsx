"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";

export default function EnquiryForm({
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
      const response = await fetch("/api/enquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          listingId,
          subject: String(formData.get("subject") || ""),
          message: String(formData.get("message") || ""),
          contactPreference:
            String(formData.get("contactPreference") || ""),
        }),
      });
      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Unable to send enquiry.");
      }

      form.reset();
      setSuccess(result.message || "Enquiry sent.");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to send enquiry."
      );
    } finally {
      setLoading(false);
    }
  }

  if (!isAuthenticated) {
    return (
      <div className="rounded-xl border border-blue-100 bg-blue-50 p-5">
        <p className="text-sm text-gray-700">
          Login to send an enquiry to this listing owner.
        </p>
        <Link
          href="/login"
          className="mt-3 inline-block font-bold text-[#1877F2]"
        >
          Login →
        </Link>
      </div>
    );
  }

  if (isOwner) {
    return (
      <p className="text-sm text-gray-500">
        You own this listing.
      </p>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-4 rounded-xl border border-gray-200 p-5"
    >
      <h3 className="text-lg font-bold">Send an Enquiry</h3>

      <input
        name="subject"
        required
        minLength={3}
        maxLength={120}
        placeholder="Subject"
        className="w-full rounded-lg border border-gray-300 p-3 text-sm"
      />

      <textarea
        name="message"
        required
        minLength={10}
        maxLength={2000}
        rows={5}
        placeholder="Ask about availability, fees, documents or visiting..."
        className="w-full rounded-lg border border-gray-300 p-3 text-sm"
      />

      <select
        name="contactPreference"
        required
        defaultValue=""
        className="w-full rounded-lg border border-gray-300 bg-white p-3 text-sm"
      >
        <option value="" disabled>
          Preferred contact method
        </option>
        <option value="IN_APP">In-app reply</option>
        <option value="PHONE">Phone</option>
        <option value="WHATSAPP">WhatsApp</option>
        <option value="EMAIL">Email</option>
      </select>

      {error && (
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
      )}
      {success && (
        <p role="status" className="text-sm text-green-700">
          {success}
        </p>
      )}

      <button
        type="submit"
        disabled={loading}
        className="w-full rounded-lg bg-[#1877F2] px-5 py-3 text-sm font-bold text-white disabled:opacity-50"
      >
        {loading ? "Sending..." : "Send Enquiry"}
      </button>
    </form>
  );
}
