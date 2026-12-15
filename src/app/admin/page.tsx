"use client";

import { useEffect, useState } from "react";
import AdminNav from "@/components/admin/AdminNav";

type DashboardData = {
  totalUsers: number;
  totalListings: number;
  pendingListings: number;
  approvedListings: number;
  rejectedListings: number;
  totalEnquiries: number;
  openReports: number;
  pendingVerifications: number;
  recentActivity: Array<{
    id: string;
    action: string;
    targetType: string;
    targetId: string;
    createdAt: string;
    actor: {
      name: string;
      email: string;
    };
  }>;
};

export default function AdminDashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const response = await fetch("/api/admin/dashboard", {
          cache: "no-store",
        });
        const result = await response.json();

        if (!response.ok) {
          throw new Error(
            result.message || "Unable to load dashboard."
          );
        }

        if (!cancelled) {
          setData(result);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load dashboard."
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

  const stats = data
    ? [
        ["Users", data.totalUsers],
        ["Listings", data.totalListings],
        ["Pending", data.pendingListings],
        ["Approved", data.approvedListings],
        ["Rejected", data.rejectedListings],
        ["Enquiries", data.totalEnquiries],
        ["Open reports", data.openReports],
        ["Pending verifications", data.pendingVerifications],
      ]
    : [];

  return (
    <main className="min-h-screen bg-gray-50 px-4 py-10 sm:px-6">
      <div className="mx-auto max-w-6xl">
        <p className="text-sm font-bold uppercase tracking-widest text-[#1877F2]">
          Naya Thau Administration
        </p>
        <h1 className="mt-3 text-3xl font-black text-[#111111] md:text-4xl">
          Admin Dashboard
        </h1>
        <AdminNav />

        {error && (
          <p role="alert" className="mt-6 text-sm text-red-600">
            {error}
          </p>
        )}

        {loading && (
          <p className="mt-10 text-gray-500">Loading dashboard...</p>
        )}

        {!loading && data && (
          <>
            <section className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {stats.map(([label, value]) => (
                <article
                  key={label}
                  className="rounded-2xl border border-gray-200 bg-white p-5"
                >
                  <p className="text-sm font-medium text-gray-500">
                    {label}
                  </p>
                  <p className="mt-2 text-3xl font-black text-[#111111]">
                    {value}
                  </p>
                </article>
              ))}
            </section>

            <section className="mt-8 rounded-2xl border border-gray-200 bg-white p-5 sm:p-7">
              <h2 className="text-xl font-bold">Recent platform activity</h2>
              {data.recentActivity.length === 0 ? (
                <p className="mt-5 text-sm text-gray-500">
                  No administrative activity recorded yet.
                </p>
              ) : (
                <div className="mt-5 divide-y divide-gray-100">
                  {data.recentActivity.map((activity) => (
                    <article
                      key={activity.id}
                      className="py-4"
                    >
                      <p className="font-semibold text-gray-900">
                        {activity.action.replaceAll("_", " ")}
                      </p>
                      <p className="mt-1 text-sm text-gray-500">
                        {activity.actor.name} · {activity.targetType} ·{" "}
                        {activity.targetId}
                      </p>
                      <p className="mt-1 text-xs text-gray-400">
                        {new Date(activity.createdAt).toLocaleString()}
                      </p>
                    </article>
                  ))}
                </div>
              )}
            </section>
          </>
        )}
      </div>
    </main>
  );
}
