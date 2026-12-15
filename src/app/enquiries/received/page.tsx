import { connection } from "next/server";
import { redirect } from "next/navigation";
import Link from "next/link";

import { prisma } from "@/lib/prisma";
import { verifySession } from "@/lib/auth";

export const instant = false;

export default async function ReceivedEnquiriesPage() {
  await connection();
  const session = await verifySession();

  if (!session) {
    redirect("/login");
  }

  const enquiries = await prisma.enquiry.findMany({
    where: { ownerId: session.userId },
    include: {
      listing: {
        select: {
          id: true,
          title: true,
        },
      },
      sender: {
        select: {
          name: true,
          phone: true,
          email: true,
        },
      },
    },
    orderBy: {
      createdAt: "desc",
    },
  });

  return (
    <main className="min-h-screen bg-gray-50 px-4 py-12">
      <div className="mx-auto max-w-5xl">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-black">Received Enquiries</h1>
            <p className="mt-2 text-sm text-gray-500">
              Read and respond to enquiries for your listings.
            </p>
          </div>
          <Link
            href="/enquiries"
            className="rounded-lg border border-[#1877F2] px-5 py-3 text-sm font-bold text-[#1877F2]"
          >
            Sent Enquiries
          </Link>
        </div>

        {enquiries.length === 0 ? (
          <div className="mt-10 rounded-2xl border border-gray-200 bg-white p-10 text-center">
            <p className="text-gray-500">
              No enquiries have been received.
            </p>
          </div>
        ) : (
          <div className="mt-8 grid gap-5">
            {enquiries.map((enquiry) => (
              <article
                key={enquiry.id}
                className="rounded-2xl border border-gray-200 bg-white p-6"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="text-xl font-bold">
                      {enquiry.subject}
                    </h2>
                    <p className="mt-2 text-sm text-gray-500">
                      {enquiry.listing.title} · {enquiry.sender.name}
                    </p>
                  </div>
                  <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-[#1877F2]">
                    {enquiry.status}
                  </span>
                </div>
                <p className="mt-4 line-clamp-3 text-sm text-gray-600">
                  {enquiry.message}
                </p>
                <Link
                  href={`/enquiries/${enquiry.id}`}
                  className="mt-5 inline-block font-bold text-[#1877F2]"
                >
                  Open Enquiry →
                </Link>
              </article>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
