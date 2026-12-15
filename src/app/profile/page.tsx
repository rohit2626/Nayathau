
import { redirect } from "next/navigation";
import Link from "next/link";
import { connection } from "next/server";

import { prisma } from "@/lib/prisma";
import { verifySession } from "@/lib/auth";
import ProfileForm from "@/components/profile/ProfileForm";
import PasswordChangeForm from "@/components/profile/PasswordChangeForm";
import AccountDeletionForm from "@/components/profile/AccountDeletionForm";
import EmailVerificationButton from "@/components/profile/EmailVerificationButton";

export const instant = false;

export default async function ProfilePage() {
  await connection();

  const session = await verifySession();

  if (!session) {
    redirect("/login");
  }

  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    select: {
      name: true,
      email: true,
      phone: true,
      role: true,
      emailVerifiedAt: true,
      createdAt: true,
    },
  });

  if (!user) {
    redirect("/login");
  }

  return (
    <main className="min-h-screen bg-gray-50 px-4 py-12">
      <div className="mx-auto max-w-2xl">
        <Link
          href="/"
          className="text-sm font-semibold text-[#1877F2] hover:underline"
        >
          ← Back to Home
        </Link>

        <div className="mt-6 overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
          <div className="bg-[#111111] px-7 py-8 text-white">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#1877F2] text-2xl font-bold">
              {user.name.charAt(0).toUpperCase()}
            </div>

            <h1 className="mt-4 text-2xl font-bold">My Profile</h1>

            <p className="mt-1 text-sm text-gray-300">
              Welcome to your Naya Thau account.
            </p>
          </div>

          <div className="space-y-6 p-7">
            <ProfileForm
              initialName={user.name}
              initialPhone={user.phone || ""}
            />

            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-gray-400">
                Email Address
              </p>
              <p className="mt-2 font-semibold text-[#111111]">{user.email}</p>
              <div className="mt-3">
                <EmailVerificationButton
                  verified={Boolean(user.emailVerifiedAt)}
                />
              </div>
            </div>

            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-gray-400">
                Account Role
              </p>
              <p className="mt-2 font-semibold text-[#111111]">{user.role}</p>
            </div>

            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-gray-400">
                Member Since
              </p>
              <p className="mt-2 font-semibold text-[#111111]">
                {user.createdAt.toLocaleDateString("en-GB")}
              </p>
            </div>

            <div className="border-t border-gray-100 pt-6">
              <h2 className="text-lg font-bold">Change Password</h2>
              <div className="mt-4">
                <PasswordChangeForm />
              </div>
            </div>

            <div className="border-t border-gray-100 pt-6">
              <h2 className="text-lg font-bold text-red-600">
                Delete Account
              </h2>
              <p className="mt-2 text-sm text-gray-500">
                Confirm your password to deactivate this account.
              </p>
              <div className="mt-4">
                <AccountDeletionForm />
              </div>
            </div>

            <Link
              href="/"
              className="block w-full rounded-lg bg-[#1877F2] px-5 py-3 text-center text-sm font-bold text-white transition hover:bg-[#1666D1]"
            >
              Explore Naya Thau →
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
