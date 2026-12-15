"use client";

import { useEffect, useState } from "react";

export default function VerifyEmailPage() {
  const [message, setMessage] = useState("Verifying...");
  const [error, setError] = useState("");

  useEffect(() => {
    const token =
      new URLSearchParams(window.location.search).get("token") || "";

    async function verify() {
      try {
        const response = await fetch(
          "/api/auth/email-verification/confirm",
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ token }),
          }
        );
        const result = await response.json();

        if (!response.ok) {
          throw new Error(result.message || "Unable to verify email.");
        }

        setMessage(result.message);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Unable to verify email."
        );
      }
    }

    void verify();
  }, []);

  return (
    <main className="min-h-screen bg-gray-50 px-4 py-12">
      <div className="mx-auto max-w-md rounded-2xl border border-gray-200 bg-white p-7">
        <h1 className="text-2xl font-bold">Email verification</h1>
        {error && <p role="alert" className="mt-4 text-red-600">{error}</p>}
        {!error && <p role="status" className="mt-4 text-gray-600">{message}</p>}
      </div>
    </main>
  );
}
