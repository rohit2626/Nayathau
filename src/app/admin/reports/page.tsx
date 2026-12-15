"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import AdminNav from "@/components/admin/AdminNav";

export type Report = {
  id: string;
  reason: string;
  description: string | null;
  status: string;
  resolutionNote: string | null;
  reviewedBy: {
    name: string;
  } | null;
  listing: {
    id: string;
    title: string;
  };
  reporter: {
    name: string;
    email: string;
  };
  createdAt: string;
};

export function updateReportsAfterDecision(
  reports: Report[],
  reportId: string,
  status: "REVIEWED" | "RESOLVED" | "DISMISSED"
) {
  if (status === "REVIEWED") {
    return reports.map((report) =>
      report.id === reportId
        ? { ...report, status: "REVIEWED" }
        : report
    );
  }

  return reports.filter((report) => report.id !== reportId);
}

export default function AdminReportsPage() {
  const [reports, setReports] = useState<Report[]>([]);
  const [history, setHistory] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionId, setActionId] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const response = await fetch(
          "/api/admin/reports?includeHistory=true",
          {
          cache: "no-store",
          }
        );
        const result = await response.json();

        if (!response.ok) {
          throw new Error(result.message || "Unable to load reports.");
        }

        if (!cancelled) {
          setReports(result.reports || []);
          setHistory(result.history || []);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load reports."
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

  async function updateReport(
    reportId: string,
    status: "REVIEWED" | "RESOLVED" | "DISMISSED",
    resolutionNote?: string
  ) {
    setActionId(reportId);
    setError("");

    try {
      const response = await fetch("/api/admin/reports", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reportId,
          status,
          resolutionNote,
        }),
      });
      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Unable to update report.");
      }

      setReports((current) =>
        updateReportsAfterDecision(
          current,
          reportId,
          status
        )
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to update report."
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
        <h1 className="mt-6 text-3xl font-black">Listing Reports</h1>
        <AdminNav />

        {error && <p role="alert" className="mt-5 text-sm text-red-600">{error}</p>}
        {loading && <p className="mt-8 text-gray-500">Loading reports...</p>}

        {!loading && reports.length === 0 && (
          <div className="mt-8 rounded-2xl border border-gray-200 bg-white p-10 text-center">
            <p className="text-gray-500">No active reports.</p>
          </div>
        )}

        <div className="mt-8 grid gap-5">
          {reports.map((report) => (
            <article
              key={report.id}
              className="rounded-2xl border border-gray-200 bg-white p-6"
            >
              <div className="flex flex-wrap justify-between gap-3">
                <div>
                  <h2 className="text-xl font-bold">
                    {report.listing.title}
                  </h2>
                  <p className="mt-2 text-sm text-gray-500">
                    {report.reason} · {report.reporter.name}
                  </p>
                </div>
                <span className="rounded-full bg-yellow-100 px-3 py-1 text-xs font-bold text-yellow-800">
                  {report.status}
                </span>
              </div>

              {report.description && (
                <p className="mt-4 whitespace-pre-wrap text-sm text-gray-600">
                  {report.description}
                </p>
              )}

              <p className="mt-4 text-xs text-gray-400">
                Reporter email: {report.reporter.email}
              </p>

              <div className="mt-5 flex flex-wrap gap-3">
                <button
                  type="button"
                  disabled={actionId === report.id}
                  onClick={() => updateReport(report.id, "REVIEWED")}
                  className="rounded-lg border border-blue-500 px-4 py-2 text-sm font-bold text-blue-600 disabled:opacity-50"
                >
                  Mark Reviewed
                </button>
                <button
                  type="button"
                  disabled={actionId === report.id}
                  onClick={() =>
                    updateReport(
                      report.id,
                      "RESOLVED",
                      "Report reviewed and resolved."
                    )
                  }
                  className="rounded-lg bg-green-600 px-4 py-2 text-sm font-bold text-white disabled:opacity-50"
                >
                  Resolve
                </button>
                <button
                  type="button"
                  disabled={actionId === report.id}
                  onClick={() =>
                    updateReport(
                      report.id,
                      "DISMISSED",
                      "Report dismissed after review."
                    )
                  }
                  className="rounded-lg border border-red-500 px-4 py-2 text-sm font-bold text-red-600 disabled:opacity-50"
                >
                  Dismiss
                </button>
              </div>
            </article>
          ))}
        </div>

        {history.length > 0 && (
          <section className="mt-12">
            <h2 className="text-2xl font-black">Moderation history</h2>
            <div className="mt-5 grid gap-4">
              {history.map((report) => (
                <article
                  key={report.id}
                  className="rounded-2xl border border-gray-200 bg-white p-5"
                >
                  <p className="font-bold">{report.listing.title}</p>
                  <p className="mt-1 text-sm text-gray-500">
                    {report.status} · {report.reason}
                  </p>
                  {report.resolutionNote && (
                    <p className="mt-3 text-sm text-gray-600">
                      {report.resolutionNote}
                    </p>
                  )}
                  {report.reviewedBy && (
                    <p className="mt-2 text-xs text-gray-400">
                      Reviewed by {report.reviewedBy.name}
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
