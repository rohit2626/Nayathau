"use client";

import { useState, type FormEvent } from "react";

export default function AccountDeletionForm() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError("");

    const formData = new FormData(event.currentTarget);

    try {
      const response = await fetch("/api/profile/account", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          password: String(formData.get("password") || ""),
        }),
      });
      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Unable to delete account.");
      }

      window.location.href = "/login";
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to delete account."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <input
        name="password"
        type="password"
        required
        autoComplete="current-password"
        placeholder="Confirm your password"
        className="w-full rounded-lg border border-gray-300 p-3"
      />

      {error && <p role="alert" className="text-sm text-red-600">{error}</p>}

      <button
        type="submit"
        disabled={loading}
        className="rounded-lg border border-red-500 px-5 py-3 text-sm font-bold text-red-600 disabled:opacity-50"
      >
        {loading ? "Deleting..." : "Delete Account"}
      </button>
    </form>
  );
}
