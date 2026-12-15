"use client";

import { useState } from "react";
import Link from "next/link";

type Notification = {
  id: string;
  type: string;
  title: string;
  message: string;
  link: string | null;
  readAt: string | null;
  createdAt: string;
};

export default function NotificationList({
  initialNotifications,
}: {
  initialNotifications: Notification[];
}) {
  const [notifications, setNotifications] =
    useState(initialNotifications);
  const [loadingId, setLoadingId] = useState("");
  const [error, setError] = useState("");

  async function markRead(notificationId: string) {
    setLoadingId(notificationId);
    setError("");

    try {
      const response = await fetch("/api/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ notificationId }),
      });

      if (!response.ok) {
        throw new Error("Unable to mark notification as read.");
      }

      setNotifications((current) =>
        current.map((notification) =>
          notification.id === notificationId
            ? {
                ...notification,
                readAt: new Date().toISOString(),
              }
            : notification
        )
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to mark notification as read."
      );
    } finally {
      setLoadingId("");
    }
  }

  async function markAllRead() {
    setLoadingId("all");
    setError("");

    try {
      const response = await fetch("/api/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ markAll: true }),
      });

      if (!response.ok) {
        throw new Error("Unable to mark notifications as read.");
      }

      const now = new Date().toISOString();
      setNotifications((current) =>
        current.map((notification) => ({
          ...notification,
          readAt: notification.readAt || now,
        }))
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to mark notifications as read."
      );
    } finally {
      setLoadingId("");
    }
  }

  return (
    <div>
      {notifications.some((notification) => !notification.readAt) && (
        <button
          type="button"
          onClick={markAllRead}
          disabled={loadingId === "all"}
          className="mb-5 rounded-lg border border-[#1877F2] px-4 py-2 text-sm font-bold text-[#1877F2] disabled:opacity-50"
        >
          {loadingId === "all" ? "Updating..." : "Mark All as Read"}
        </button>
      )}

      {error && <p role="alert" className="mb-4 text-sm text-red-600">{error}</p>}

      {notifications.length === 0 ? (
        <div className="rounded-2xl border border-gray-200 bg-white p-10 text-center">
          <p className="text-gray-500">No notifications yet.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {notifications.map((notification) => (
            <article
              key={notification.id}
              className={`rounded-xl border p-5 ${
                notification.readAt
                  ? "border-gray-200 bg-white"
                  : "border-blue-200 bg-blue-50"
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="font-bold text-[#111111]">
                    {notification.title}
                  </h2>
                  <p className="mt-2 text-sm text-gray-600">
                    {notification.message}
                  </p>
                  <p className="mt-3 text-xs text-gray-400">
                    {new Date(notification.createdAt).toLocaleString()}
                  </p>
                </div>

                {!notification.readAt && (
                  <button
                    type="button"
                    onClick={() => markRead(notification.id)}
                    disabled={loadingId === notification.id}
                    className="text-sm font-bold text-[#1877F2] disabled:opacity-50"
                  >
                    {loadingId === notification.id
                      ? "Updating..."
                      : "Mark as Read"}
                  </button>
                )}
              </div>

              {notification.link && (
                <Link
                  href={notification.link}
                  className="mt-4 inline-block text-sm font-bold text-[#1877F2]"
                >
                  View Details →
                </Link>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
