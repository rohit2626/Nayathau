"use client";

import { useState } from "react";

export default function EmailVerificationButton({
  verified,
}: {
  verified: boolean;
}) {
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  async function handleRequest() {
    setLoading(true);
    setMessage("");

    try {
      const response = await fetch(
        "/api/auth/email-verification/request",
        { method: "POST" }
      );
      const result = await response.json();

      setMessage(
        result.message || "Verification request submitted."
      );
    } finally {
      setLoading(false);
    }
  }

  if (verified) {
    return (
      <p className="text-sm font-semibold text-green-700">
        Email verified
      </p>
    );
  }

  return (
    <div>
      <button
        type="button"
        onClick={handleRequest}
        disabled={loading}
        className="text-sm font-bold text-[#1877F2] disabled:opacity-50"
      >
        {loading ? "Sending..." : "Send verification email"}
      </button>
      {message && <p className="mt-2 text-sm text-gray-600">{message}</p>}
    </div>
  );
}
