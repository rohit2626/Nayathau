import { connection } from "next/server";
import { notFound, redirect } from "next/navigation";
import Link from "next/link";

import { prisma } from "@/lib/prisma";
import { verifySession } from "@/lib/auth";
import EnquiryActions from "@/components/enquiries/EnquiryActions";

export const instant = false;

type Props = {
  params: Promise<{ id: string }>;
};

export default async function EnquiryDetailPage({
  params,
}: Props) {
  await connection();
  const session = await verifySession();

  if (!session) {
    redirect("/login");
  }

  const { id } = await params;
  const enquiry = await prisma.enquiry.findUnique({
    where: { id },
    include: {
      listing: {
        select: {
          id: true,
          title: true,
          status: true,
        },
      },
      sender: {
        select: {
          name: true,
          phone: true,
          email: true,
        },
      },
      owner: {
        select: {
          name: true,
        },
      },
    },
  });

  if (
    !enquiry ||
    (enquiry.senderId !== session.userId &&
      enquiry.ownerId !== session.userId)
  ) {
    notFound();
  }

  const isOwner = enquiry.ownerId === session.userId;

  if (isOwner && enquiry.status === "NEW") {
    await prisma.enquiry.update({
      where: { id },
      data: { status: "READ" },
    });
    enquiry.status = "READ";
  }

  return (
    <main className="min-h-screen bg-gray-50 px-4 py-12">
      <div className="mx-auto max-w-3xl">
        <Link
          href={isOwner ? "/enquiries/received" : "/enquiries"}
          className="text-sm font-bold text-[#1877F2]"
        >
          ← Back to Enquiries
        </Link>

        <article className="mt-6 rounded-2xl border border-gray-200 bg-white p-6 sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h1 className="text-2xl font-black">{enquiry.subject}</h1>
              <p className="mt-2 text-sm text-gray-500">
                {enquiry.listing.title}
              </p>
            </div>
            <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-[#1877F2]">
              {enquiry.status}
            </span>
          </div>

          <div className="mt-6 rounded-xl bg-gray-50 p-5">
            <p className="whitespace-pre-wrap text-sm leading-7 text-gray-700">
              {enquiry.message}
            </p>
          </div>

          <div className="mt-6 space-y-2 text-sm text-gray-600">
            <p>
              <strong>Contact preference:</strong>{" "}
              {enquiry.contactPreference}
            </p>
            <p>
              <strong>Created:</strong>{" "}
              {enquiry.createdAt.toLocaleString()}
            </p>
          </div>

          {isOwner && (
            <div className="mt-6 rounded-xl border border-gray-200 p-5">
              <p className="text-sm text-gray-600">
                <strong>Sender:</strong> {enquiry.sender.name}
              </p>
              {enquiry.sender.phone && (
                <p className="mt-2 text-sm text-gray-600">
                  <strong>Phone:</strong> {enquiry.sender.phone}
                </p>
              )}
              {enquiry.contactPreference === "EMAIL" && (
                <p className="mt-2 text-sm text-gray-600">
                  <strong>Email:</strong> {enquiry.sender.email}
                </p>
              )}
            </div>
          )}

          {enquiry.ownerResponse && (
            <div className="mt-6 rounded-xl border border-green-200 bg-green-50 p-5">
              <h2 className="font-bold text-green-900">Owner Reply</h2>
              <p className="mt-2 whitespace-pre-wrap text-sm text-green-900">
                {enquiry.ownerResponse}
              </p>
            </div>
          )}

          {isOwner && (
            <div className="mt-6 border-t border-gray-100 pt-6">
              <EnquiryActions
                enquiryId={enquiry.id}
                currentStatus={enquiry.status}
                currentResponse={enquiry.ownerResponse}
              />
            </div>
          )}
        </article>
      </div>
    </main>
  );
}
