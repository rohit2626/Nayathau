import Link from "next/link";

const links = [
  { href: "/admin", label: "Dashboard" },
  { href: "/admin/listings", label: "Listings" },
  { href: "/admin/users", label: "Users" },
  { href: "/admin/reports", label: "Reports" },
  { href: "/admin/verifications", label: "Verifications" },
  { href: "/admin/audit-logs", label: "Audit Logs" },
];

export default function AdminNav() {
  return (
    <nav
      className="mt-6 flex flex-wrap gap-2"
      aria-label="Admin navigation"
    >
      {links.map((link) => (
        <Link
          key={link.href}
          href={link.href}
          className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-bold text-gray-700 hover:border-[#1877F2] hover:text-[#1877F2]"
        >
          {link.label}
        </Link>
      ))}
    </nav>
  );
}
