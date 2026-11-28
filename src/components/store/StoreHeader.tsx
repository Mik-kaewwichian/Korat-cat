"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, ShieldCheck, ShoppingBag, X } from "lucide-react";
import { useCart } from "./CartProvider";
import type { StoreSettings } from "@/types/database";

export function StoreHeader({ settings }: { settings: StoreSettings }) {
  const pathname = usePathname();
  const { totalCount, setDrawerOpen } = useCart();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems = [
    { href: "/", label: "HOME" },
    { href: "/collection", label: "COLLECTION" },
    { href: "/track", label: "TRACK ORDER" },
  ];

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-navy/10 no-print">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        <Link href="/" className="flex items-center gap-3 shrink-0">
          {settings.logo_url ? (
            <img
              src={settings.logo_url}
              alt={settings.brand_name_en}
              className="h-9 w-9 rounded-full object-cover border border-gold/40"
            />
          ) : (
            <div className="h-9 w-9 rounded-full bg-navy text-gold flex items-center justify-center font-display text-lg font-semibold border border-gold/50">
              KC
            </div>
          )}
          <div className="leading-tight">
            <div className="font-display text-lg font-semibold tracking-wider text-navy">
              {settings.brand_name_en}
            </div>
            <div className="text-[11px] text-navy/60 font-serif">{settings.brand_name_th}</div>
          </div>
        </Link>

        <nav className="hidden md:flex items-center gap-8">
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`text-xs font-medium tracking-[0.18em] py-1 border-b-2 transition-colors ${
                isActive(item.href)
                  ? "text-navy border-gold"
                  : "text-navy/65 border-transparent hover:text-navy"
              }`}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="relative inline-flex items-center gap-2 px-3.5 py-2 rounded-full border border-navy/15 bg-ivory hover:bg-ivory-dark text-navy text-xs font-medium transition-colors"
            aria-label="เปิดตะกร้าสินค้า"
          >
            <ShoppingBag className="w-4 h-4 text-gold-dark" />
            <span className="hidden sm:inline">ตะกร้า</span>
            {totalCount > 0 && (
              <span className="inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full bg-navy text-gold text-[11px] font-semibold">
                {totalCount}
              </span>
            )}
          </button>

          <Link
            href="/admin"
            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-full bg-navy text-white hover:bg-navy-light text-[11px] font-medium tracking-wider transition-colors"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-gold" />
            <span>ADMIN</span>
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            className="md:hidden p-2 rounded-lg text-navy hover:bg-ivory"
            aria-label="เมนู"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-navy/10 bg-white px-4 py-3 space-y-2">
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className={`block px-3 py-2 rounded-lg text-xs font-medium tracking-[0.16em] ${
                isActive(item.href) ? "bg-ivory text-navy border-l-2 border-gold" : "text-navy/70"
              }`}
            >
              {item.label}
            </Link>
          ))}
          <Link
            href="/admin"
            onClick={() => setMobileOpen(false)}
            className="flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium text-navy/70 hover:bg-ivory"
          >
            <ShieldCheck className="w-4 h-4 text-gold-dark" />
            <span>ADMIN PORTAL</span>
          </Link>
        </div>
      )}
    </header>
  );
}
