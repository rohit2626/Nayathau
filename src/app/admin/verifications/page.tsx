"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import AdminNav from "@/components/admin/AdminNav";

type VerificationRequest = {
  id: string;
  requestMessage: string | null;
  status: string;
  reviewNote: string | null;
  reviewedBy: {
    name: string;
  } | null;
  listing: {
    id: string;
    title: string;
  };
  requester: {
    name: string;
    email: string;
    phone: string | null;
  };
  createdAt: string;
};

export default function AdminVerificationsPage() {
  const [requests, setRequests] = useState<
    VerificationRequest[]
  >([]);
  const [history, setHistory] = useState<
    VerificationRequest[]
  >([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionId, setActionId] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const response = await fetch(
          "/api/admin/verifications?includeHistory=true",
          {
          cache: "no-store",
          }
        );
        const result = await response.json();

        if (!response.ok) {
          throw new Error(
            result.message || "Unable to load verification requests."
          );
        }

        if (!cancelled) {
          setRequests(result.requests || []);
          setHistory(result.history || []);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load verification requests."
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void load();

    return () => {
      cancelled = true;
    };
  }, []);

  async function updateRequest(
    requestId: string,
    status: "APPROVED" | "REJECTED",
    reviewNote?: string
  ) {
    setActionId(requestId);
    setError("");

    try {
      const response = await fetch("/api/admin/verifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          requestId,
          status,
          reviewNote,
        }),
      });
      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.message ||
            "Unable to update verification request."
        );
      }

      setRequests((current) =>
        current.filter((request) => request.id !== requestId)
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to update verification request."
      );
    } finally {
      setActionId("");
    }
  }

  return (
    <main className="min-h-screen bg-gray-50 px-4 py-12">
      <div className="mx-auto max-w-5xl">
        <Link href="/admin" className="text-sm font-bold text-[#1877F2]">
          ← Admin Dashboard
        </Link>
        <h1 className="mt-6 text-3xl font-black">
          Verification Requests
        </h1>
        <AdminNav />

        {error && <p role="alert" className="mt-5 text-sm text-red-600">{error}</p>}
        {loading && (
          <p className="mt-8 text-gray-500">
            Loading verification requests...
          </p>
        )}

        {!loading && requests.length === 0 && (
          <div className="mt-8 rounded-2xl border border-gray-200 bg-white p-10 text-center">
            <p className="text-gray-500">
              No pending verification requests.
            </p>
          </div>
        )}

        <div className="mt-8 grid gap-5">
          {requests.map((request) => (
            <article
              key={request.id}
              className="rounded-2xl border border-gray-200 bg-white p-6"
            >
              <h2 className="text-xl font-bold">
                {request.listing.title}
              </h2>
              <p className="mt-2 text-sm text-gray-500">
                Requested by {request.requester.name}
              </p>
              {request.requestMessage && (
                <p className="mt-4 whitespace-pre-wrap text-sm text-gray-600">
                  {request.requestMessage}
                </p>
              )}
              <p className="mt-4 text-xs text-gray-400">
                Email: {request.requester.email}
                {request.requester.phone &&
                  ` · Phone: ${request.requester.phone}`}
              </p>

              <div className="mt-5 flex flex-wrap gap-3">
                <button
                  type="button"
                  disabled={actionId === request.id}
                  onClick={() =>
                    updateRequest(request.id, "APPROVED")
                  }
                  className="rounded-lg bg-green-600 px-4 py-2 text-sm font-bold text-white disabled:opacity-50"
                >
                  Approve
                </button>
                <button
                  type="button"
                  disabled={actionId === request.id}
                  onClick={() =>
                    updateRequest(
                      request.id,
                      "REJECTED",
                      "Verification information was not sufficient."
                    )
                  }
                  className="rounded-lg border border-red-500 px-4 py-2 text-sm font-bold text-red-600 disabled:opacity-50"
                >
                  Reject
                </button>
              </div>
            </article>
          ))}
        </div>

        {history.length > 0 && (
          <section className="mt-12">
            <h2 className="text-2xl font-black">Moderation history</h2>
            <div className="mt-5 grid gap-4">
              {history.map((request) => (
                <article
                  key={request.id}
                  className="rounded-2xl border border-gray-200 bg-white p-5"
                >
                  <p className="font-bold">{request.listing.title}</p>
                  <p className="mt-1 text-sm text-gray-500">
                    {request.status}
                  </p>
                  {request.reviewNote && (
                    <p className="mt-3 text-sm text-gray-600">
                      {request.reviewNote}
                    </p>
                  )}
                  {request.reviewedBy && (
                    <p className="mt-2 text-xs text-gray-400">
                      Reviewed by {request.reviewedBy.name}
                    </p>
                  )}
                </article>
              ))}
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
