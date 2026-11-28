"use client";

import React from "react";
import Link from "next/link";
import { Minus, Plus, ShoppingBag, Trash2, X } from "lucide-react";
import { useCart } from "./CartProvider";
import { formatBaht } from "@/lib/constants";

export function CartDrawer() {
  const { items, isDrawerOpen, setDrawerOpen, updateQuantity, removeItem, subtotal } = useCart();

  if (!isDrawerOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end no-print">
      <div
        className="fixed inset-0 bg-navy-deep/60 backdrop-blur-xs"
        onClick={() => setDrawerOpen(false)}
      />

      <aside className="relative w-full max-w-md bg-white h-full shadow-2xl flex flex-col z-10">
        <div className="px-6 py-4 border-b border-navy/10 flex items-center justify-between bg-ivory/60">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5 text-gold-dark" />
            <h2 className="font-display text-xl font-semibold text-navy">
              ตะกร้าพรีออเดอร์ ({items.reduce((s, i) => s + i.quantity, 0)})
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setDrawerOpen(false)}
            className="p-1.5 rounded-full hover:bg-navy/10 text-navy"
            aria-label="ปิดตะกร้า"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {items.length === 0 ? (
            <div className="text-center py-16 space-y-4">
              <div className="w-16 h-16 rounded-full bg-ivory mx-auto flex items-center justify-center">
                <ShoppingBag className="w-7 h-7 text-navy/30" />
              </div>
              <p className="text-sm text-navy/60">ยังไม่มีสินค้าในตะกร้าของคุณ</p>
              <Link
                href="/collection"
                onClick={() => setDrawerOpen(false)}
                className="inline-block px-5 py-2.5 rounded-full bg-navy text-white text-xs font-medium tracking-wider hover:bg-navy-light"
              >
                เลือกดูคอลเลกชัน
              </Link>
            </div>
          ) : (
            items.map((item) => (
              <div
                key={item.variantId}
                className="flex gap-3.5 p-3 rounded-xl border border-navy/10 bg-ivory/40"
              >
                <div className="w-20 h-24 rounded-lg overflow-hidden bg-ivory-dark shrink-0">
                  {item.image ? (
                    <img
                      src={item.image}
                      alt={item.productName}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-[10px] text-navy/40">
                      KORAT CAT
                    </div>
                  )}
                </div>

                <div className="flex-1 min-w-0 flex flex-col justify-between">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-medium text-sm text-navy truncate">
                        {item.productName}
                      </h3>
                      <button
                        type="button"
                        onClick={() => removeItem(item.variantId)}
                        className="text-navy/40 hover:text-rose-600 p-0.5"
                        aria-label="ลบรายการ"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="flex items-center gap-2 mt-1 text-xs text-navy/65">
                      <span
                        className="inline-block w-3 h-3 rounded-full border border-navy/20"
                        style={{ backgroundColor: item.colorHex }}
                      />
                      <span>{item.colorName}</span>
                      <span>•</span>
                      <span>ไซส์ {item.size}</span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between mt-3">
                    <div className="inline-flex items-center border border-navy/15 rounded-full bg-white">
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.variantId, item.quantity - 1)}
                        className="p-1.5 text-navy hover:text-gold-dark"
                        aria-label="ลดจำนวน"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="px-2.5 text-xs font-medium text-navy">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.variantId, item.quantity + 1)}
                        disabled={item.quantity >= item.maxAvailable}
                        className="p-1.5 text-navy hover:text-gold-dark disabled:opacity-30"
                        aria-label="เพิ่มจำนวน"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="text-sm font-semibold text-navy">
                      {formatBaht(item.unitPrice * item.quantity)}
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {items.length > 0 && (
          <div className="p-6 border-t border-navy/10 bg-ivory/60 space-y-4">
            <div className="flex items-center justify-between text-sm">
              <span className="text-navy/70">ยอดรวมสินค้า</span>
              <span className="text-lg font-semibold text-navy">{formatBaht(subtotal)}</span>
            </div>
            <p className="text-[11px] text-navy/55">
              * สั่งซื้อได้ทันทีโดยไม่ต้องเข้าสู่ระบบ เลือกรับที่สาขา (มัดจำ 50% ได้) หรือจัดส่งถึงบ้านในขั้นตอนถัดไป
            </p>
            <Link
              href="/checkout"
              onClick={() => setDrawerOpen(false)}
              className="block w-full text-center py-3.5 rounded-full bg-navy text-gold font-medium text-sm tracking-wide hover:bg-navy-light transition-colors"
            >
              ดำเนินการสั่งจอง ({formatBaht(subtotal)})
            </Link>
          </div>
        )}
      </aside>
    </div>
  );
}
