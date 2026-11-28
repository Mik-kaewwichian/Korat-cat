"use client";

import React, { useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  CheckCircle2,
  Loader2,
  MapPin,
  Package,
  Search,
  Truck,
  XCircle,
} from "lucide-react";
import {
  ORDER_STATUS_META,
  SLIP_STATUS_META,
  formatBaht,
  formatThaiDateTime,
} from "@/lib/constants";
import type { BookingItem, OrderStatus, SlipStatus } from "@/types/database";

interface TrackedBooking {
  id: string;
  booking_code: string;
  customer_name: string;
  customer_phone: string;
  fulfillment_method: "pickup" | "delivery";
  shipping_province: string;
  shipping_postal_code: string;
  payment_plan: "deposit_50" | "full_100";
  subtotal_amount: number;
  shipping_fee: number;
  total_amount: number;
  payable_amount: number;
  paid_amount: number;
  balance_due: number;
  slip_status: SlipStatus;
  slip_reject_reason: string;
  order_status: OrderStatus;
  pickup_date_note: string;
  courier_name: string;
  tracking_number: string;
  created_at: string;
  items: BookingItem[];
}

export function TrackOrderClient() {
  const searchParams = useSearchParams();
  const [bookingCode, setBookingCode] = useState(searchParams.get("code") ?? "");
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [result, setResult] = useState<TrackedBooking | null>(null);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setResult(null);
    setLoading(true);

    try {
      const res = await fetch("/api/track", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bookingCode, phone }),
      });
      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(json.error || "ไม่พบข้อมูลคำสั่งจอง");
        return;
      }
      setResult(json.booking as TrackedBooking);
    } catch {
      setErrorMsg("ไม่สามารถเชื่อมต่อระบบได้ กรุณาลองใหม่");
    } finally {
      setLoading(false);
    }
  };

  const orderMeta = result ? ORDER_STATUS_META[result.order_status] : null;
  const slipMeta = result ? SLIP_STATUS_META[result.slip_status] : null;

  return (
    <div className="max-w-3xl mx-auto px-4 py-12 space-y-8">
      <div className="text-center space-y-2">
        <p className="text-xs font-semibold uppercase tracking-[0.25em] text-gold-dark">
          Track Pre-order
        </p>
        <h1 className="font-display text-4xl font-semibold text-navy">
          ติดตามสถานะคำสั่งจอง
        </h1>
        <p className="text-sm text-navy/65">
          กรอกรหัสคำสั่งจองคู่กับเบอร์โทรศัพท์ที่ใช้สั่งซื้อเพื่อความปลอดภัยของข้อมูลส่วนตัว
        </p>
      </div>

      <form
        onSubmit={handleSearch}
        className="bg-white rounded-2xl border border-navy/10 p-6 shadow-sm space-y-4"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-navy/75 mb-1">
              รหัสคำสั่งจอง (Booking Code)
            </label>
            <input
              type="text"
              required
              value={bookingCode}
              onChange={(e) => setBookingCode(e.target.value)}
              placeholder="เช่น KC-20261128-ABCD"
              className="w-full px-3.5 py-2.5 rounded-xl border border-navy/20 text-sm uppercase font-mono focus:outline-none focus:border-gold"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-navy/75 mb-1">
              เบอร์โทรศัพท์ที่ใช้สั่งจอง
            </label>
            <input
              type="tel"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="0891234567"
              className="w-full px-3.5 py-2.5 rounded-xl border border-navy/20 text-sm focus:outline-none focus:border-gold"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={loading || !bookingCode.trim() || !phone.trim()}
          className="w-full py-3 rounded-full bg-navy text-gold font-semibold text-sm hover:bg-navy-light transition-colors disabled:opacity-45 inline-flex items-center justify-center gap-2"
        >
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>กำลังค้นหา...</span>
            </>
          ) : (
            <>
              <Search className="w-4 h-4" />
              <span>ค้นหาสถานะ</span>
            </>
          )}
        </button>

        {errorMsg && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 text-center">
            {errorMsg}
          </div>
        )}
      </form>

      {result && orderMeta && slipMeta && (
        <div className="bg-white rounded-2xl border border-navy/10 p-6 sm:p-8 space-y-6 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-navy/10">
            <div>
              <div className="text-xs text-navy/55">รหัสคำสั่งจอง</div>
              <div className="font-mono text-xl font-bold text-navy">{result.booking_code}</div>
              <div className="text-xs text-navy/55 mt-0.5">
                สั่งจองเมื่อ {formatThaiDateTime(result.created_at)}
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <span
                className={`px-3 py-1 rounded-full border text-xs font-semibold ${orderMeta.colorClass}`}
              >
                {orderMeta.label}
              </span>
              <span
                className={`px-3 py-1 rounded-full border text-xs font-semibold ${slipMeta.colorClass}`}
              >
                สลิป: {slipMeta.label}
              </span>
            </div>
          </div>

          {result.slip_status === "rejected" && (
            <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 flex items-start gap-3 text-sm text-rose-800">
              <XCircle className="w-5 h-5 shrink-0 mt-0.5" />
              <div>
                <div className="font-semibold">สลิปไม่ผ่านการตรวจสอบ</div>
                <div className="text-xs mt-0.5">
                  เหตุผล: {result.slip_reject_reason || "ยอดเงินหรือข้อมูลไม่ตรง กรุณาติดต่อร้านค้า"}
                </div>
              </div>
            </div>
          )}

          {/* Progress Steps */}
          {result.order_status !== "cancelled" && (
            <div className="grid grid-cols-5 gap-2 text-center pt-1">
              {[
                { step: 1, label: "ตรวจสลิป" },
                { step: 2, label: "ยืนยันจอง" },
                { step: 3, label: "กำลังตัดเย็บ" },
                {
                  step: 4,
                  label: result.fulfillment_method === "pickup" ? "พร้อมรับหน้าร้าน" : "จัดส่งพัสดุ",
                },
                { step: 5, label: "เสร็จสมบูรณ์" },
              ].map((s) => {
                const done = orderMeta.step >= s.step;
                return (
                  <div key={s.step} className="space-y-1.5">
                    <div
                      className={`h-2 rounded-full ${
                        done ? "bg-gold" : "bg-navy/10"
                      }`}
                    />
                    <div
                      className={`text-[11px] font-medium ${
                        done ? "text-navy" : "text-navy/40"
                      }`}
                    >
                      {s.label}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Fulfillment & Tracking Number */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-ivory p-4 rounded-xl border border-navy/10 text-sm">
            <div className="space-y-1">
              <div className="text-xs font-semibold text-navy/60 flex items-center gap-1.5">
                {result.fulfillment_method === "pickup" ? (
                  <MapPin className="w-3.5 h-3.5 text-gold-dark" />
                ) : (
                  <Truck className="w-3.5 h-3.5 text-gold-dark" />
                )}
                <span>วิธีรับสินค้า</span>
              </div>
              <div className="font-semibold text-navy">
                {result.fulfillment_method === "pickup"
                  ? "รับสินค้าที่สาขา"
                  : `จัดส่งพัสดุ (${result.shipping_province} ${result.shipping_postal_code})`}
              </div>
              {result.pickup_date_note && (
                <div className="text-xs text-emerald-700 font-medium">
                  กำหนดการ: {result.pickup_date_note}
                </div>
              )}
            </div>

            {result.tracking_number && (
              <div className="space-y-1">
                <div className="text-xs font-semibold text-navy/60 flex items-center gap-1.5">
                  <Package className="w-3.5 h-3.5 text-gold-dark" />
                  <span>เลขพัสดุ ({result.courier_name || "ขนส่ง"})</span>
                </div>
                <div className="font-mono font-bold text-base text-navy">
                  {result.tracking_number}
                </div>
              </div>
            )}
          </div>

          {/* Items */}
          <div className="space-y-2.5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-navy/60">
              รายการสินค้า
            </h3>
            {result.items.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between py-2.5 px-3 rounded-xl border border-navy/10 text-sm"
              >
                <div>
                  <div className="font-medium text-navy">{item.product_name}</div>
                  <div className="text-xs text-navy/60">
                    สี {item.color_name} • ไซส์ {item.size} • จำนวน {item.quantity} ชิ้น
                  </div>
                </div>
                <div className="font-semibold text-navy">{formatBaht(item.line_total)}</div>
              </div>
            ))}
          </div>

          {/* Payment Summary */}
          <div className="border-t border-navy/10 pt-4 space-y-1.5 text-sm">
            <div className="flex justify-between text-navy/70">
              <span>ยอดรวมทั้งหมด</span>
              <span>{formatBaht(result.total_amount)}</span>
            </div>
            <div className="flex justify-between text-emerald-700 font-medium">
              <span className="inline-flex items-center gap-1">
                <CheckCircle2 className="w-4 h-4" /> ยอดชำระที่อนุมัติแล้ว
              </span>
              <span>{formatBaht(result.paid_amount)}</span>
            </div>
            {result.balance_due > 0 && (
              <div className="flex justify-between text-amber-700 font-medium">
                <span>ยอดค้างชำระวันรับสินค้า</span>
                <span>{formatBaht(result.balance_due)}</span>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
