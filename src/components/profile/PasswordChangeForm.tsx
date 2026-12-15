"use client";

import { useState, type FormEvent } from "react";

export default function PasswordChangeForm() {
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setMessage("");
    setError("");

    const form = event.currentTarget;
    const formData = new FormData(form);

    try {
      const response = await fetch("/api/auth/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentPassword: String(formData.get("currentPassword") || ""),
          newPassword: String(formData.get("newPassword") || ""),
        }),
      });
      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Unable to change password.");
      }

      form.reset();
      setMessage(result.message || "Password changed.");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to change password."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <input
        name="currentPassword"
        type="password"
        required
        minLength={1}
        autoComplete="current-password"
        placeholder="Current password"
        className="w-full rounded-lg border border-gray-300 p-3"
      />
      <input
        name="newPassword"
        type="password"
        required
        minLength={8}
        maxLength={72}
        autoComplete="new-password"
        placeholder="New password"
        className="w-full rounded-lg border border-gray-300 p-3"
      />

      {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
      {message && <p role="status" className="text-sm text-green-700">{message}</p>}

      <button
        type="submit"
        disabled={loading}
        className="rounded-lg border border-[#1877F2] px-5 py-3 text-sm font-bold text-[#1877F2] disabled:opacity-50"
      >
        {loading ? "Changing..." : "Change Password"}
      </button>
    </form>
  );
}
