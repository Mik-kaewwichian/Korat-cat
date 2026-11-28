"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import type { Product } from "@/types/database";
import { PRODUCT_CATEGORIES, formatBaht } from "@/lib/constants";

export function CollectionGrid({ products }: { products: Product[] }) {
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [search, setSearch] = useState("");

  const filtered = useMemo(() => {
    return products.filter((p) => {
      const matchCat = selectedCategory === "All" || p.category === selectedCategory;
      const q = search.trim().toLowerCase();
      const matchQuery =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q);
      return matchCat && matchQuery;
    });
  }, [products, selectedCategory, search]);

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-wrap gap-2">
          {["All", ...PRODUCT_CATEGORIES].map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`px-4 py-2 rounded-full text-xs font-medium tracking-wider transition-colors ${
                selectedCategory === cat
                  ? "bg-navy text-gold"
                  : "bg-white border border-navy/15 text-navy/70 hover:text-navy"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="ค้นหาชื่อสินค้า..."
          className="w-full md:w-64 px-4 py-2 rounded-full border border-navy/15 bg-white text-sm text-navy placeholder:text-navy/40 focus:outline-none focus:border-gold"
        />
      </div>

      <div className="text-xs text-navy/60">แสดง {filtered.length} รายการ</div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-navy/10 bg-white p-14 text-center text-sm text-navy/60">
          ไม่พบสินค้าในหมวดหมู่นี้
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
          {filtered.map((product) => {
            const variants = product.variants ?? [];
            const remaining = variants.reduce(
              (sum, v) => sum + Math.max(0, v.quota - v.booked_count),
              0
            );
            const uniqueColors = Array.from(
              new Map(variants.map((v) => [v.color_name, v.color_hex])).entries()
            );

            return (
              <Link
                key={product.id}
                href={`/product/${product.id}`}
                className="group bg-white rounded-2xl border border-navy/10 overflow-hidden hover:shadow-xl transition-all flex flex-col"
              >
                <div className="aspect-[4/5] bg-ivory-dark relative overflow-hidden">
                  {product.images?.[0] ? (
                    <img
                      src={product.images[0]}
                      alt={product.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center font-display text-xl text-navy/30">
                      KORAT CAT
                    </div>
                  )}

                  <span className="absolute top-3 left-3 px-3 py-1 rounded-full bg-navy/85 text-gold text-[11px] font-medium">
                    {product.category}
                  </span>

                  {!product.is_open ? (
                    <span className="absolute top-3 right-3 px-3 py-1 rounded-full bg-rose-600 text-white text-[11px] font-medium">
                      ปิดรับจอง
                    </span>
                  ) : remaining <= 0 ? (
                    <span className="absolute top-3 right-3 px-3 py-1 rounded-full bg-slate-700 text-white text-[11px] font-medium">
                      โควตาเต็ม
                    </span>
                  ) : (
                    <span className="absolute top-3 right-3 px-3 py-1 rounded-full bg-white/90 text-navy text-[11px] font-medium">
                      Pre-order
                    </span>
                  )}
                </div>

                <div className="p-5 flex-1 flex flex-col justify-between space-y-3">
                  <div>
                    <h3 className="font-serif text-lg font-semibold text-navy group-hover:text-gold-dark transition-colors">
                      {product.name}
                    </h3>
                    {product.description && (
                      <p className="text-xs text-navy/60 mt-1 line-clamp-2">
                        {product.description}
                      </p>
                    )}
                  </div>

                  <div className="pt-2 border-t border-navy/10 flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      {uniqueColors.map(([name, hex]) => (
                        <span
                          key={name}
                          title={name}
                          className="w-4 h-4 rounded-full border border-navy/20"
                          style={{ backgroundColor: hex }}
                        />
                      ))}
                    </div>
                    <div className="text-right">
                      <div className="text-base font-semibold text-navy">
                        {formatBaht(product.price)}
                      </div>
                      <div className="text-[11px] text-navy/55">
                        คงเหลือ {remaining} ชิ้น
                      </div>
                    </div>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
