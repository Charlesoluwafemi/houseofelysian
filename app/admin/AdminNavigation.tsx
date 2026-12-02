
"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const sections = [
  {
    title: "MAIN MENU",
    links: [
      { label: "Dashboard", href: "/admin", icon: "⌂" },
      { label: "Products", href: "/admin/products", icon: "◇" },
      { label: "Hair Tools", href: "/admin/hair-tools", icon: "✂" },
      { label: "Orders", href: "/admin/orders", icon: "▤" },
      { label: "Customers", href: "/admin/customers", icon: "♙" },
    ],
  },
  {
    title: "SALES & GROWTH",
    links: [
      { label: "Analytics", href: "/admin/analytics", icon: "▥" },
      { label: "Inventory", href: "/admin/inventory", icon: "▦" },
      { label: "Transactions", href: "/admin/transactions", icon: "₦" },
      { label: "Discounts & Coupons", href: "/admin/discounts", icon: "%" },
      { label: "Marketing", href: "/admin/marketing", icon: "◇" },
    ],
  },
  {
    title: "STORE CONTENT",
    links: [
      { label: "Banners", href: "/admin/banners", icon: "▧" },
      { label: "Blog Management", href: "/admin/blog", icon: "✎" },
      { label: "Reviews", href: "/admin/reviews", icon: "☆" },
      { label: "Messages & Support", href: "/admin/support", icon: "✉" },
    ],
  },
  {
    title: "PREFERENCES",
    links: [
      { label: "Settings", href: "/admin/settings", icon: "⚙" },
      { label: "Help Center", href: "/admin/help", icon: "?" },
    ],
  },
];

export default function AdminNavigation() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  function isActive(href: string) {
    if (href === "/admin") return pathname === "/admin";
    return pathname === href || pathname.startsWith(`${href}/`);
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setMobileOpen(!mobileOpen)}
        aria-label="Toggle admin navigation"
        aria-expanded={mobileOpen}
        className="fixed left-4 top-4 z-[60] flex h-11 w-11 items-center justify-center rounded-xl border border-[#eadce1] bg-white text-xl text-[#5a0f2a] shadow-md lg:hidden"
      >
        {mobileOpen ? "×" : "☰"}
      </button>

      {mobileOpen && (
        <button
          type="button"
          aria-label="Close navigation"
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 z-40 bg-black/40 lg:hidden"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-[270px] flex-col border-r border-[#f0e5e8] bg-white transition-transform duration-300 lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="border-b border-[#f3e9ec] px-6 py-6">
          <Link href="/admin" onClick={() => setMobileOpen(false)}>
            <span className="block font-serif text-2xl font-bold tracking-wide text-[#5a0f2a]">
              EVERYTHING HAIR
            </span>
            <span className="mt-1 block text-[9px] font-semibold tracking-[0.3em] text-[#b28b91]">
              BEAUTY · CONFIDENCE · ELEGANCE
            </span>
          </Link>

          <div className="mt-7 flex items-center gap-3 rounded-2xl bg-[#fbf2f4] p-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#5a0f2a] font-serif text-lg text-white">
              S
            </div>
            <div className="min-w-0">
              <p className="font-semibold text-[#421020]">Susan</p>
              <p className="text-xs text-[#a17e87]">Store Owner</p>
            </div>
            <span className="ml-auto text-[#9d6c7b]">✦</span>
          </div>
        </div>

        <nav className="flex-1 space-y-7 overflow-y-auto px-4 py-6">
          {sections.map((section) => (
            <div key={section.title}>
              <p className="mb-3 px-3 text-[10px] font-bold tracking-[0.18em] text-[#b49ba1]">
                {section.title}
              </p>

              <div className="space-y-1">
                {section.links.map((link) => {
                  const active = isActive(link.href);

                  return (
                    <Link
                      key={link.href}
                      href={link.href}
                      onClick={() => setMobileOpen(false)}
                      className={`flex items-center gap-3 rounded-xl px-3 py-3 text-[13px] font-medium transition ${
                        active
                          ? "bg-[#5a0f2a] text-white shadow-md shadow-[#5a0f2a]/15"
                          : "text-[#77666c] hover:bg-[#fbf2f4] hover:text-[#5a0f2a]"
                      }`}
                    >
                      <span className="flex w-5 justify-center text-lg">
                        {link.icon}
                      </span>
                      {link.label}
                      {active && (
                        <span className="ml-auto text-[#e9c99d]">✦</span>
                      )}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="border-t border-[#f3e9ec] p-4">
          <Link
            href="/account/dashboard"
            className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium text-[#77666c] transition hover:bg-[#fbf2f4] hover:text-[#5a0f2a]"
          >
            <span className="text-lg">♙</span>
            Customer Account
          </Link>
          <p className="mt-3 text-center text-[10px] tracking-wide text-[#b49ba1]">
            EVERYTHING HAIR & CO. © 2026
          </p>
        </div>
      </aside>
    </>
  );
}
