"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";

export default function ActivatePage() {
  const [token] = useState(() =>
    typeof window === "undefined"
      ? ""
      : new URLSearchParams(window.location.search).get("token") || ""
  );
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError("");
    setMessage("");

    const formData = new FormData(event.currentTarget);

    try {
      const response = await fetch("/api/auth/register/activate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          token,
          name: String(formData.get("name") || ""),
          phone: String(formData.get("phone") || ""),
          password: String(formData.get("password") || ""),
        }),
      });
      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Unable to activate account.");
      }

      setMessage(result.message);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to activate account."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-gray-50 px-4 py-12">
      <div className="mx-auto max-w-md rounded-2xl border border-gray-200 bg-white p-7">
        <h1 className="text-2xl font-bold">Activate your account</h1>
        <p className="mt-2 text-sm text-gray-500">
          Choose a password to finish creating your account.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <input
            name="name"
            required
            minLength={2}
            maxLength={80}
            placeholder="Full name"
            className="w-full rounded-lg border border-gray-300 p-3"
          />
          <input
            name="phone"
            type="tel"
            maxLength={20}
            placeholder="Phone number (optional)"
            className="w-full rounded-lg border border-gray-300 p-3"
          />
          <input
            name="password"
            type="password"
            required
            minLength={8}
            maxLength={72}
            autoComplete="new-password"
            placeholder="Create a password"
            className="w-full rounded-lg border border-gray-300 p-3"
          />

          {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
          {message && <p role="status" className="text-sm text-green-700">{message}</p>}

          <button
            type="submit"
            disabled={loading || !token}
            className="w-full rounded-lg bg-[#1877F2] px-5 py-3 font-bold text-white disabled:opacity-50"
          >
            {loading ? "Activating..." : "Activate Account"}
          </button>
        </form>

        {message && (
          <Link href="/login" className="mt-5 block font-bold text-[#1877F2]">
            Login →
          </Link>
        )}
      </div>
    </main>
  );
}
