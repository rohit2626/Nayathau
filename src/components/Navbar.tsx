"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

type User = {
  id: string;
  name: string;
  email: string;
  role: string;
};

export default function Navbar() {
  const [user, setUser] = useState<User | null>(null);
  const [checking, setChecking] = useState(true);
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    async function checkSession() {
      try {
        const response = await fetch("/api/auth/me", {
          cache: "no-store",
        });

        if (response.ok) {
          const data = await response.json();
          setUser(data.user);
        }
      } catch (error) {
        console.error("Session check failed:", error);
      } finally {
        setChecking(false);
      }
    }

    checkSession();
  }, []);

  async function handleLogout() {
    setLoggingOut(true);

    try {
      const response = await fetch("/api/auth/logout", {
        method: "POST",
      });

      if (response.ok) {
        setUser(null);
        window.location.href = "/";
      }
    } catch (error) {
      console.error("Logout failed:", error);
    } finally {
      setLoggingOut(false);
    }
  }

  return (
    <header className="sticky top-0 z-50 border-b border-gray-100 bg-white/95 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 lg:px-8">
        <Link href="/" className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#1877F2] text-xl font-black text-white">
            N
          </div>

          <span className="text-xl font-black tracking-tight text-[#111111]">
            naya<span className="text-[#1877F2]">.</span>thau
          </span>
        </Link>

        <nav className="hidden items-center gap-8 text-sm font-semibold text-gray-600 md:flex">
          <Link href="/#explore" className="transition hover:text-[#1877F2]">
            Explore
          </Link>

          <Link href="/#how-it-works" className="transition hover:text-[#1877F2]">
            How it works
          </Link>

          <Link href="/#about" className="transition hover:text-[#1877F2]">
            About
          </Link>

          <Link href="/#contact" className="transition hover:text-[#1877F2]">
            Contact
          </Link>
        </nav>

        <div className="flex items-center gap-3">
          {!checking && (
            <>
              {user ? (
                <>
                  <Link
                    href="/listings/create"
                    className="rounded-lg bg-[#1877F2] px-4 py-3 text-sm font-bold text-white transition hover:bg-[#1666D1]"
                  >
                    Create Listing
                  </Link>
                  <Link
                    href="/listings/my"
                    className="text-sm font-semibold text-[#111111] transition hover:text-[#1877F2]"
                  >
                    My Listings
                  </Link>
                  <Link
                    href="/enquiries"
                    className="text-sm font-semibold text-[#111111] transition hover:text-[#1877F2]"
                  >
                    Enquiries
                  </Link>
                  <Link
                    href="/notifications"
                    className="text-sm font-semibold text-[#111111] transition hover:text-[#1877F2]"
                  >
                    Notifications
                  </Link>
                  {user.role === "ADMIN" && (
                    <Link
                      href="/admin"
                      className="text-sm font-semibold text-[#111111] transition hover:text-[#1877F2]"
                    >
                      Admin
                    </Link>
                  )}
                  <Link
                    href="/profile"
                    className="text-sm font-semibold text-[#111111] transition hover:text-[#1877F2]"
                  >
                    My Profile
                  </Link>

                  <span className="hidden text-sm font-semibold text-[#111111] sm:block">
                    Hi, {user.name}
                  </span>

                  <button
                    onClick={handleLogout}
                    disabled={loggingOut}
                    className="rounded-lg border border-gray-200 px-4 py-3 text-sm font-bold text-[#111111] transition hover:border-red-500 hover:text-red-600 disabled:opacity-50"
                  >
                    {loggingOut ? "Logging out..." : "Logout"}
                  </button>
                </>
              ) : (
                <>
                  <Link
                    href="/login"
                    className="hidden rounded-lg px-4 py-3 text-sm font-bold text-[#111111] transition hover:text-[#1877F2] sm:block"
                  >
                    Login
                  </Link>

                  <Link
                    href="/register"
                    className="rounded-lg bg-[#1877F2] px-4 py-3 text-sm font-bold text-white transition hover:bg-[#1666D1]"
                  >
                    Create Account
                  </Link>
                </>
              )}
            </>
          )}

          {checking && (
            <div className="h-10 w-28 animate-pulse rounded-lg bg-gray-100" />
          )}
        </div>
      </div>
    </header>
  );
}
