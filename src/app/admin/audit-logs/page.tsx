"use client";

import { useEffect, useState } from "react";
import AdminNav from "@/components/admin/AdminNav";

type AuditLog = {
  id: string;
  action: string;
  targetType: string;
  targetId: string;
  metadata: Record<string, unknown> | null;
  createdAt: string;
  actor: {
    name: string;
    email: string;
  };
};

export default function AdminAuditLogsPage() {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadLogs() {
    setLoading(true);
    setError("");

    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set("search", search.trim());

      const response = await fetch(
        `/api/admin/audit-logs?${params.toString()}`,
        { cache: "no-store" }
      );
      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Unable to load audit logs.");
      }

      setLogs(result.logs || []);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load audit logs."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let cancelled = false;

    async function loadInitialLogs() {
      try {
        const response = await fetch("/api/admin/audit-logs", {
          cache: "no-store",
        });
        const result = await response.json();

        if (!response.ok) {
          throw new Error(
            result.message || "Unable to load audit logs."
          );
        }

        if (!cancelled) {
          setLogs(result.logs || []);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load audit logs."
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void loadInitialLogs();

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <main className="min-h-screen bg-gray-50 px-4 py-10 sm:px-6">
      <div className="mx-auto max-w-6xl">
        <p className="text-sm font-bold uppercase tracking-widest text-[#1877F2]">
          Naya Thau Administration
        </p>
        <h1 className="mt-3 text-3xl font-black text-[#111111] md:text-4xl">
          Admin Audit Logs
        </h1>
        <AdminNav />

        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") void loadLogs();
            }}
            placeholder="Search action or target"
            className="flex-1 rounded-lg border border-gray-300 px-3 py-2 text-sm"
          />
          <button
            type="button"
            onClick={() => void loadLogs()}
            className="rounded-lg bg-[#1877F2] px-5 py-2 text-sm font-bold text-white"
          >
            Search
          </button>
        </div>

        {error && (
          <p role="alert" className="mt-5 text-sm text-red-600">
            {error}
          </p>
        )}
        {loading && (
          <p className="mt-8 text-gray-500">Loading audit logs...</p>
        )}

        {!loading && logs.length === 0 && (
          <div className="mt-8 rounded-2xl border border-gray-200 bg-white p-10 text-center">
            <p className="text-gray-500">No audit logs found.</p>
          </div>
        )}

        {!loading && logs.length > 0 && (
          <div className="mt-8 grid gap-4">
            {logs.map((log) => (
              <article
                key={log.id}
                className="rounded-2xl border border-gray-200 bg-white p-5"
              >
                <p className="font-bold text-gray-900">
                  {log.action.replaceAll("_", " ")}
                </p>
                <p className="mt-1 text-sm text-gray-500">
                  {log.actor.name} · {log.targetType} · {log.targetId}
                </p>
                {log.metadata && (
                  <pre className="mt-3 overflow-x-auto rounded-lg bg-gray-50 p-3 text-xs text-gray-600">
                    {JSON.stringify(log.metadata, null, 2)}
                  </pre>
                )}
                <p className="mt-3 text-xs text-gray-400">
                  {new Date(log.createdAt).toLocaleString()}
                </p>
              </article>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
