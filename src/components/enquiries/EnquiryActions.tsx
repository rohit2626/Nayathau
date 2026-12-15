"use client";

import { useState, type FormEvent } from "react";

export default function EnquiryActions({
  enquiryId,
  currentStatus,
  currentResponse,
}: {
  enquiryId: string;
  currentStatus: string;
  currentResponse: string | null;
}) {
  const [status, setStatus] = useState(currentStatus);
  const [response, setResponse] = useState(
    currentResponse || ""
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError("");
    setSuccess("");

    try {
      const responseResult = await fetch(
        `/api/enquiries/${enquiryId}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            status,
            ownerResponse: response || undefined,
          }),
        }
      );
      const result = await responseResult.json();

      if (!responseResult.ok) {
        throw new Error(
          result.message || "Unable to update enquiry."
        );
      }

      setSuccess(result.message || "Enquiry updated.");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to update enquiry."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <h2 className="text-lg font-bold">Update Enquiry</h2>

      <select
        value={status}
        onChange={(event) => setStatus(event.target.value)}
        className="w-full rounded-lg border border-gray-300 bg-white p-3 text-sm"
      >
        <option value="READ">Read</option>
        <option value="REPLIED">Replied</option>
        <option value="CLOSED">Closed</option>
      </select>

      <textarea
        value={response}
        onChange={(event) => setResponse(event.target.value)}
        maxLength={2000}
        rows={5}
        placeholder="Reply to the sender"
        className="w-full rounded-lg border border-gray-300 p-3 text-sm"
      />

      {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
      {success && <p role="status" className="text-sm text-green-700">{success}</p>}

      <button
        type="submit"
        disabled={loading}
        className="rounded-lg bg-[#1877F2] px-5 py-3 text-sm font-bold text-white disabled:opacity-50"
      >
        {loading ? "Saving..." : "Save Status"}
      </button>
    </form>
  );
}
