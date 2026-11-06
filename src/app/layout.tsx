
import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import type { ReactNode } from "react";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "Naya Thau | Discover Your Next Place",
    template: "%s | Naya Thau",
  },
  description:
    "Discover accommodation, education, food, local services, jobs and opportunities in Nepal with Naya Thau.",
  applicationName: "Naya Thau",
  keywords: [
    "Naya Thau",
    "Nepal",
    "Accommodation",
    "Hostels",
    "Education",
    "Local Services",
    "Jobs",
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        {children}
      </body>
    </html>
  );
}
