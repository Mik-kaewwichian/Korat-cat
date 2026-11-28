"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Check,
  ChevronLeft,
  Maximize2,
  Minus,
  Plus,
  Ruler,
  ShoppingBag,
  Sparkles,
  X,
} from "lucide-react";
import { useCart } from "./CartProvider";
import { formatBaht } from "@/lib/constants";
import type { Product, StoreSettings } from "@/types/database";

export function ProductDetailClient({
  product,
  settings,
}: {
  product: Product;
  settings: StoreSettings;
}) {
  const router = useRouter();
  const { addItem, setDrawerOpen } = useCart();

  const variants = product.variants ?? [];
  const colors = useMemo(
    () =>
      Array.from(
        new Map(variants.map((v) => [v.color_name, v.color_hex])).entries()
      ).map(([name, hex]) => ({ name, hex })),
    [variants]
  );

  const [selectedColor, setSelectedColor] = useState<string>(colors[0]?.name ?? "");
  const variantsForColor = useMemo(
    () => variants.filter((v) => v.color_name === selectedColor),
    [variants, selectedColor]
  );

  const firstAvailable = variantsForColor.find((v) => v.quota - v.booked_count > 0) ?? variantsForColor[0];
  const [selectedVariantId, setSelectedVariantId] = useState<string>(firstAvailable?.id ?? "");
  const [quantity, setQuantity] = useState(1);
  const [activeImage, setActiveImage] = useState(0);
  const [zoomOpen, setZoomOpen] = useState(false);
  const [sizeChartOpen, setSizeChartOpen] = useState(false);
  const [addedFeedback, setAddedFeedback] = useState(false);

  const activeVariant =
    variants.find((v) => v.id === selectedVariantId) ?? variantsForColor[0] ?? null;

  const remaining = activeVariant
    ? Math.max(0, activeVariant.quota - activeVariant.booked_count)
    : 0;

  const handleColorSelect = (colorName: string) => {
    setSelectedColor(colorName);
    const matching = variants.filter((v) => v.color_name === colorName);
    const avail = matching.find((v) => v.quota - v.booked_count > 0) ?? matching[0];
    setSelectedVariantId(avail?.id ?? "");
    setQuantity(1);
  };

  const handleAddToCart = (goToCheckout: boolean) => {
    if (!activeVariant || !product.is_open || remaining <= 0) return;

    addItem({
      variantId: activeVariant.id,
      productId: product.id,
      productName: product.name,
      category: product.category,
      image: product.images?.[0] ?? "",
      colorName: activeVariant.color_name,
      colorHex: activeVariant.color_hex,
      size: activeVariant.size,
      unitPrice: product.price,
      quantity: Math.min(quantity, remaining),
      maxAvailable: remaining,
      allowDeposit: product.allow_deposit,
    });

    if (goToCheckout) {
      router.push("/checkout");
    } else {
      setAddedFeedback(true);
      setTimeout(() => setAddedFeedback(false), 1800);
      setDrawerOpen(true);
    }
  };

  const images = product.images?.length ? product.images : [];
  const hasSizeChart = Array.isArray(product.size_chart) && product.size_chart.length > 0;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <Link
        href="/collection"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-navy/65 hover:text-navy"
      >
        <ChevronLeft className="w-4 h-4" />
        <span>กลับไปหน้า Collection</span>
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        {/* Image Gallery */}
        <div className="lg:col-span-6 space-y-4">
          <div className="relative aspect-[4/5] rounded-2xl overflow-hidden bg-ivory-dark border border-navy/10">
            {images[activeImage] ? (
              <img
                src={images[activeImage]}
                alt={product.name}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center font-display text-2xl text-navy/30">
                KORAT CAT
              </div>
            )}

            {images[activeImage] && (
              <button
                type="button"
                onClick={() => setZoomOpen(true)}
                className="absolute bottom-3 right-3 px-3 py-1.5 rounded-full bg-navy/85 text-white text-xs inline-flex items-center gap-1.5 hover:bg-navy"
              >
                <Maximize2 className="w-3.5 h-3.5 text-gold" />
                <span>ขยายรูป</span>
              </button>
            )}
          </div>

          {images.length > 1 && (
            <div className="flex gap-3 overflow-x-auto pb-1">
              {images.map((img, idx) => (
                <button
                  key={`${img}-${idx}`}
                  type="button"
                  onClick={() => setActiveImage(idx)}
                  className={`w-20 h-24 rounded-xl overflow-hidden border-2 shrink-0 transition-all ${
                    activeImage === idx ? "border-gold shadow" : "border-transparent opacity-70 hover:opacity-100"
                  }`}
                >
                  <img src={img} alt="" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Product Info */}
        <div className="lg:col-span-6 space-y-6 bg-white p-6 sm:p-8 rounded-2xl border border-navy/10">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-3 py-1 rounded-full bg-navy text-gold text-[11px] font-medium">
                {product.category}
              </span>
              <span className="px-3 py-1 rounded-full bg-ivory border border-gold/40 text-navy text-[11px] font-medium">
                Pre-order Only
              </span>
              {product.allow_deposit && settings.allow_pickup_deposit && (
                <span className="px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-medium">
                  รับหน้าร้านมัดจำ 50% ได้
                </span>
              )}
            </div>

            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-navy">
              {product.name}
            </h1>
            <div className="text-2xl font-semibold text-navy">{formatBaht(product.price)}</div>
          </div>

          {product.description && (
            <p className="text-sm text-navy/75 leading-relaxed whitespace-pre-line">
              {product.description}
            </p>
          )}

          {/* Color Selector */}
          {colors.length > 0 && (
            <div className="space-y-2.5">
              <div className="text-xs font-medium text-navy/70">
                สีที่เลือก: <span className="text-navy font-semibold">{selectedColor}</span>
              </div>
              <div className="flex flex-wrap gap-2.5">
                {colors.map((c) => (
                  <button
                    key={c.name}
                    type="button"
                    onClick={() => handleColorSelect(c.name)}
                    className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-full border text-xs font-medium transition-all ${
                      selectedColor === c.name
                        ? "border-navy bg-navy text-white"
                        : "border-navy/15 bg-ivory/60 text-navy hover:border-navy/40"
                    }`}
                  >
                    <span
                      className="w-3.5 h-3.5 rounded-full border border-white/40"
                      style={{ backgroundColor: c.hex }}
                    />
                    <span>{c.name}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Size Selector + Size Chart */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="text-xs font-medium text-navy/70">
                ไซส์:{" "}
                <span className="text-navy font-semibold">{activeVariant?.size ?? "-"}</span>
                {activeVariant && (
                  <span className="ml-2 text-navy/55">
                    (โควตาคงเหลือ {remaining} ชิ้น)
                  </span>
                )}
              </div>

              {hasSizeChart && (
                <button
                  type="button"
                  onClick={() => setSizeChartOpen(true)}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-gold-dark hover:underline"
                >
                  <Ruler className="w-3.5 h-3.5" />
                  <span>ดูตารางไซส์ (Size Chart)</span>
                </button>
              )}
            </div>

            <div className="flex flex-wrap gap-2.5">
              {variantsForColor.map((v) => {
                const avail = Math.max(0, v.quota - v.booked_count);
                const disabled = avail <= 0 || !product.is_open;
                const active = activeVariant?.id === v.id;
                return (
                  <button
                    key={v.id}
                    type="button"
                    disabled={disabled}
                    onClick={() => {
                      setSelectedVariantId(v.id);
                      setQuantity(1);
                    }}
                    className={`min-w-[64px] px-4 py-2.5 rounded-xl border text-xs font-semibold transition-all ${
                      disabled
                        ? "border-navy/10 bg-slate-100 text-navy/30 line-through cursor-not-allowed"
                        : active
                          ? "border-navy bg-navy text-gold shadow-sm"
                          : "border-navy/20 bg-white text-navy hover:border-gold"
                    }`}
                  >
                    {v.size}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Quantity */}
          <div className="flex items-center gap-4">
            <span className="text-xs font-medium text-navy/70">จำนวน:</span>
            <div className="inline-flex items-center border border-navy/20 rounded-full bg-ivory/60">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="p-2.5 text-navy hover:text-gold-dark"
                aria-label="ลดจำนวน"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="px-4 text-sm font-semibold text-navy">{quantity}</span>
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.min(Math.max(1, remaining), q + 1))}
                disabled={quantity >= remaining}
                className="p-2.5 text-navy hover:text-gold-dark disabled:opacity-30"
                aria-label="เพิ่มจำนวน"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
            <button
              type="button"
              disabled={!product.is_open || remaining <= 0 || !activeVariant}
              onClick={() => handleAddToCart(false)}
              className="inline-flex items-center justify-center gap-2 py-3.5 px-5 rounded-full border-2 border-navy text-navy font-semibold text-sm hover:bg-ivory transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {addedFeedback ? (
                <>
                  <Check className="w-4 h-4 text-emerald-600" />
                  <span>เพิ่มลงตะกร้าแล้ว</span>
                </>
              ) : (
                <>
                  <ShoppingBag className="w-4 h-4" />
                  <span>เพิ่มลงตะกร้า</span>
                </>
              )}
            </button>

            <button
              type="button"
              disabled={!product.is_open || remaining <= 0 || !activeVariant}
              onClick={() => handleAddToCart(true)}
              className="inline-flex items-center justify-center gap-2 py-3.5 px-5 rounded-full bg-navy text-gold font-semibold text-sm hover:bg-navy-light transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <span>
                {!product.is_open
                  ? "ปิดรับพรีออเดอร์"
                  : remaining <= 0
                    ? "โควตาเต็มแล้ว"
                    : `จองเลย — ${formatBaht(product.price * quantity)}`}
              </span>
            </button>
          </div>

          {/* Pre-order Policy Box */}
          <div className="rounded-xl bg-ivory p-4 border border-gold/30 space-y-1.5 text-xs text-navy/80">
            <div className="font-semibold text-navy flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-gold-dark" />
              <span>ข้อมูลรอบ Pre-order</span>
            </div>
            <p>{product.preorder_note}</p>
            <p className="text-navy/65">
              • รับหน้าร้าน: {settings.pickup_location} ({settings.pickup_schedule_text})
            </p>
            <p className="text-navy/65">• สั่งซื้อได้ทันทีโดยไม่ต้องเข้าสู่ระบบ</p>
          </div>
        </div>
      </div>

      {/* Lightbox Modal */}
      {zoomOpen && images[activeImage] && (
        <div
          className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4"
          onClick={() => setZoomOpen(false)}
        >
          <button
            type="button"
            onClick={() => setZoomOpen(false)}
            className="absolute top-4 right-4 p-2 rounded-full bg-white/15 text-white hover:bg-white/25"
          >
            <X className="w-6 h-6" />
          </button>
          <img
            src={images[activeImage]}
            alt={product.name}
            className="max-h-[90vh] max-w-full rounded-xl object-contain"
          />
        </div>
      )}

      {/* Size Chart Modal */}
      {sizeChartOpen && hasSizeChart && (
        <div className="fixed inset-0 z-50 bg-navy-deep/70 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-display text-2xl font-semibold text-navy">
                  ตารางไซส์ (Size Chart)
                </h3>
                <p className="text-xs text-navy/60">หน่วยวัดเป็นนิ้ว (Inches)</p>
              </div>
              <button
                type="button"
                onClick={() => setSizeChartOpen(false)}
                className="p-1.5 rounded-full hover:bg-ivory text-navy"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left border-collapse">
                <thead>
                  <tr className="border-b border-navy/15 bg-ivory text-navy">
                    <th className="py-2.5 px-3 font-semibold">ไซส์</th>
                    <th className="py-2.5 px-3 font-semibold">รอบอก</th>
                    <th className="py-2.5 px-3 font-semibold">รอบเอว</th>
                    <th className="py-2.5 px-3 font-semibold">สะโพก</th>
                    <th className="py-2.5 px-3 font-semibold">ความยาว</th>
                    <th className="py-2.5 px-3 font-semibold">ไหล่</th>
                  </tr>
                </thead>
                <tbody>
                  {product.size_chart.map((row, idx) => (
                    <tr key={idx} className="border-b border-navy/10">
                      <td className="py-2.5 px-3 font-semibold text-navy">{row.size}</td>
                      <td className="py-2.5 px-3 text-navy/80">{row.chest || "-"}</td>
                      <td className="py-2.5 px-3 text-navy/80">{row.waist || "-"}</td>
                      <td className="py-2.5 px-3 text-navy/80">{row.hip || "-"}</td>
                      <td className="py-2.5 px-3 text-navy/80">{row.length || "-"}</td>
                      <td className="py-2.5 px-3 text-navy/80">{row.shoulder || "-"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
