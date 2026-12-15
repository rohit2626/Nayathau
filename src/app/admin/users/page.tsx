"use client";

import { useEffect, useState } from "react";
import AdminNav from "@/components/admin/AdminNav";

type User = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  role: "USER" | "ADMIN";
  status: "ACTIVE" | "SUSPENDED" | "DELETION_PENDING";
  createdAt: string;
  _count: {
    listings: number;
  };
};

export default function AdminUsersPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [currentUserId, setCurrentUserId] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [role, setRole] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionId, setActionId] = useState("");

  async function loadUsers() {
    setLoading(true);
    setError("");

    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set("search", search.trim());
      if (status) params.set("status", status);
      if (role) params.set("role", role);

      const response = await fetch(
        `/api/admin/users?${params.toString()}`,
        { cache: "no-store" }
      );
      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Unable to load users.");
      }

      setUsers(result.users || []);
      setCurrentUserId(result.currentUserId || "");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load users."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let cancelled = false;

    async function loadInitialUsers() {
      try {
        const response = await fetch("/api/admin/users", {
          cache: "no-store",
        });
        const result = await response.json();

        if (!response.ok) {
          throw new Error(
            result.message || "Unable to load users."
          );
        }

        if (!cancelled) {
          setUsers(result.users || []);
          setCurrentUserId(result.currentUserId || "");
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load users."
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void loadInitialUsers();

    return () => {
      cancelled = true;
    };
  }, []);

  async function updateUser(
    userId: string,
    action: "SUSPEND" | "REACTIVATE"
  ) {
    setActionId(userId);
    setError("");

    try {
      const response = await fetch("/api/admin/users", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ userId, action }),
      });
      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Unable to update user.");
      }

      await loadUsers();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to update user."
      );
    } finally {
      setActionId("");
    }
  }

  return (
    <main className="min-h-screen bg-gray-50 px-4 py-10 sm:px-6">
      <div className="mx-auto max-w-6xl">
        <p className="text-sm font-bold uppercase tracking-widest text-[#1877F2]">
          Naya Thau Administration
        </p>
        <h1 className="mt-3 text-3xl font-black text-[#111111] md:text-4xl">
          User Management
        </h1>
        <AdminNav />

        <section className="mt-8 grid gap-3 rounded-2xl border border-gray-200 bg-white p-5 sm:grid-cols-4">
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") void loadUsers();
            }}
            placeholder="Search name, email or phone"
            className="rounded-lg border border-gray-300 px-3 py-2 text-sm"
          />
          <select
            value={status}
            onChange={(event) => setStatus(event.target.value)}
            className="rounded-lg border border-gray-300 px-3 py-2 text-sm"
          >
            <option value="">All statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="SUSPENDED">Suspended</option>
            <option value="DELETION_PENDING">Deletion pending</option>
          </select>
          <select
            value={role}
            onChange={(event) => setRole(event.target.value)}
            className="rounded-lg border border-gray-300 px-3 py-2 text-sm"
          >
            <option value="">All roles</option>
            <option value="USER">User</option>
            <option value="ADMIN">Admin</option>
          </select>
          <button
            type="button"
            onClick={() => void loadUsers()}
            className="rounded-lg bg-[#1877F2] px-4 py-2 text-sm font-bold text-white"
          >
            Apply filters
          </button>
        </section>

        {error && (
          <p role="alert" className="mt-5 text-sm text-red-600">
            {error}
          </p>
        )}
        {loading && (
          <p className="mt-8 text-gray-500">Loading users...</p>
        )}

        {!loading && users.length === 0 && (
          <div className="mt-8 rounded-2xl border border-gray-200 bg-white p-10 text-center">
            <p className="text-gray-500">No users match the filters.</p>
          </div>
        )}

        {!loading && users.length > 0 && (
          <div className="mt-8 grid gap-4">
            {users.map((user) => {
              const isSelf = user.id === currentUserId;

              return (
                <article
                  key={user.id}
                  className="rounded-2xl border border-gray-200 bg-white p-5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <h2 className="text-xl font-bold">{user.name}</h2>
                      <p className="mt-1 text-sm text-gray-500">
                        {user.email}
                        {user.phone ? ` · ${user.phone}` : ""}
                      </p>
                      <p className="mt-2 text-sm text-gray-500">
                        {user.role} · {user.status} ·{" "}
                        {user._count.listings} listing
                        {user._count.listings === 1 ? "" : "s"}
                      </p>
                    </div>

                    {user.status === "SUSPENDED" ? (
                      <button
                        type="button"
                        disabled={actionId === user.id}
                        onClick={() =>
                          void updateUser(user.id, "REACTIVATE")
                        }
                        className="rounded-lg bg-green-600 px-4 py-2 text-sm font-bold text-white disabled:opacity-50"
                      >
                        Reactivate
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={
                          actionId === user.id ||
                          isSelf ||
                          user.status !== "ACTIVE"
                        }
                        onClick={() =>
                          void updateUser(user.id, "SUSPEND")
                        }
                        className="rounded-lg border border-red-500 px-4 py-2 text-sm font-bold text-red-600 disabled:opacity-50"
                      >
                        {isSelf ? "Your account" : "Suspend"}
                      </button>
                    )}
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
