import { connection } from "next/server";
import { redirect } from "next/navigation";

import { prisma } from "@/lib/prisma";
import { verifySession } from "@/lib/auth";
import NotificationList from "@/components/notifications/NotificationList";

export const instant = false;

export default async function NotificationsPage() {
  await connection();
  const session = await verifySession();

  if (!session) {
    redirect("/login");
  }

  const notifications = await prisma.notification.findMany({
    where: { userId: session.userId },
    orderBy: {
      createdAt: "desc",
    },
  });

  return (
    <main className="min-h-screen bg-gray-50 px-4 py-12">
      <div className="mx-auto max-w-3xl">
        <h1 className="text-3xl font-black">Notifications</h1>
        <p className="mt-2 text-sm text-gray-500">
          Updates about enquiries, reports and verification decisions.
        </p>

        <div className="mt-8">
          <NotificationList
            initialNotifications={notifications.map(
              (notification) => ({
                ...notification,
                createdAt: notification.createdAt.toISOString(),
                readAt: notification.readAt?.toISOString() || null,
              })
            )}
          />
        </div>
      </div>
    </main>
  );
}
