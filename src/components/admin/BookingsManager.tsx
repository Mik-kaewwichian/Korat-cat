"use client";

import React, { useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  CheckCircle2,
  Download,
  ExternalLink,
  Eye,
  FileText,
  Loader2,
  Printer,
  RefreshCw,
  Search,
  Truck,
  X,
  XCircle,
} from "lucide-react";
import {
  ORDER_STATUS_META,
  SLIP_STATUS_META,
  formatBaht,
  formatThaiDateTime,
} from "@/lib/constants";
import { downloadExcelWorkbook } from "@/lib/excel-export";
import type { Booking, OrderStatus, SlipStatus } from "@/types/database";

export function BookingsManager({ initialBookings }: { initialBookings: Booking[] }) {
  const searchParams = useSearchParams();
  const initialSlip = (searchParams.get("slip") as SlipStatus | null) ?? "all";

  const [bookings, setBookings] = useState<Booking[]>(initialBookings);
  const [search, setSearch] = useState("");
  const [orderFilter, setOrderFilter] = useState<OrderStatus | "all">("all");
  const [slipFilter, setSlipFilter] = useState<SlipStatus | "all">(initialSlip);
  const [refreshing, setRefreshing] = useState(false);

  // Selected booking modal (Slip Verification + Tracking + Status)
  const [selected, setSelected] = useState<Booking | null>(null);
  const [slipUrl, setSlipUrl] = useState<string>("");
  const [slipLoading, setSlipLoading] = useState(false);
  const [slipError, setSlipError] = useState("");
  const [saving, setSaving] = useState(false);

  // Modal form fields
  const [pickupNote, setPickupNote] = useState("");
  const [rejectReason, setRejectReason] = useState("");
  const [courierName, setCourierName] = useState("");
  const [trackingNumber, setTrackingNumber] = useState("");
  const [adminNote, setAdminNote] = useState("");
  const [nextStatus, setNextStatus] = useState<OrderStatus>("pending_slip");
  const [markBalancePaid, setMarkBalancePaid] = useState(false);

  // Print preview state
  const [printBooking, setPrintBooking] = useState<{
    booking: Booking;
    mode: "label" | "picking";
  } | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return bookings.filter((b) => {
      if (orderFilter !== "all" && b.order_status !== orderFilter) return false;
      if (slipFilter !== "all" && b.slip_status !== slipFilter) return false;
      if (!q) return true;
      return (
        b.booking_code.toLowerCase().includes(q) ||
        b.customer_name.toLowerCase().includes(q) ||
        b.customer_phone.includes(q)
      );
    });
  }, [bookings, search, orderFilter, slipFilter]);

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      const res = await fetch("/api/admin/bookings");
      const json = await res.json();
      if (res.ok && Array.isArray(json.bookings)) {
        setBookings(json.bookings);
      }
    } finally {
      setRefreshing(false);
    }
  };

  const openManageModal = async (booking: Booking) => {
    setSelected(booking);
    setPickupNote(booking.pickup_date_note || "");
    setRejectReason(booking.slip_reject_reason || "");
    setCourierName(booking.courier_name || "");
    setTrackingNumber(booking.tracking_number || "");
    setAdminNote(booking.admin_note || "");
    setNextStatus(booking.order_status);
    setMarkBalancePaid(booking.balance_due === 0);
    setSlipUrl("");
    setSlipError("");

    if (booking.slip_path) {
      setSlipLoading(true);
      try {
        const res = await fetch(`/api/admin/bookings/${booking.id}/slip`);
        const json = await res.json();
        if (res.ok && json.signedUrl) {
          setSlipUrl(json.signedUrl);
        } else {
          setSlipError(json.error || "ไม่พบรูปสลิป");
        }
      } catch {
        setSlipError("ไม่สามารถโหลดสลิปได้");
      } finally {
        setSlipLoading(false);
      }
    }
  };

  const applyBookingUpdate = async (
    bookingId: string,
    payload: Record<string, unknown>
  ) => {
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/bookings/${bookingId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) {
        alert(json.error || "อัปเดตไม่สำเร็จ");
        return;
      }
      const updated = json.booking as Booking;
      setBookings((prev) => prev.map((b) => (b.id === updated.id ? updated : b)));
      setSelected(updated);
      setNextStatus(updated.order_status);
    } finally {
      setSaving(false);
    }
  };

  const handleExportShipping = () => {
    const shippingRows = filtered
      .filter((b) => b.fulfillment_method === "delivery" && b.order_status !== "cancelled")
      .map((b) => ({
        รหัสจอง: b.booking_code,
        ชื่อผู้รับ: b.customer_name,
        เบอร์โทร: b.customer_phone,
        ที่อยู่จัดส่ง: [
          b.shipping_address,
          b.shipping_subdistrict,
          b.shipping_district,
          b.shipping_province,
          b.shipping_postal_code,
        ]
          .filter(Boolean)
          .join(" "),
        รายการสินค้า: (b.items ?? [])
          .map((i) => `${i.product_name} (${i.color_name}/${i.size}) x${i.quantity}`)
          .join(", "),
        สถานะสลิป: SLIP_STATUS_META[b.slip_status].label,
        สถานะออเดอร์: ORDER_STATUS_META[b.order_status].label,
        ขนส่ง: b.courier_name || "-",
        เลขพัสดุ: b.tracking_number || "-",
      }));

    downloadExcelWorkbook(`koratcat-shipping-${new Date().toISOString().slice(0, 10)}.xlsx`, [
      { name: "Shipping Manifest", rows: shippingRows },
    ]);
  };

  const handlePrint = (booking: Booking, mode: "label" | "picking") => {
    setPrintBooking({ booking, mode });
    setTimeout(() => window.print(), 150);
  };

  const pendingSlipCount = bookings.filter(
    (b) => b.order_status !== "cancelled" && b.slip_status === "pending"
  ).length;

  return (
    <div className="space-y-5">
      {/* Header & Top Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 no-print">
        <div>
          <h1 className="text-2xl font-bold text-navy">
            รายการคำสั่งจอง & ตรวจสอบสลิป
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            ตรวจสลิป อนุมัติยอด อัปเดตสถานะ ใส่เลขพัสดุ และพิมพ์เอกสารได้ครบในหน้านี้
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleRefresh}
            disabled={refreshing}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-medium text-navy hover:bg-slate-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? "animate-spin" : ""}`} />
            <span>รีเฟรช</span>
          </button>

          <button
            type="button"
            onClick={handleExportShipping}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-navy text-gold text-xs font-semibold hover:bg-navy-light"
          >
            <Download className="w-3.5 h-3.5" />
            <span>ส่งออกใบจัดส่ง (Excel)</span>
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3 no-print">
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="ค้นหารหัสจอง, ชื่อลูกค้า, เบอร์โทร..."
              className="w-full pl-9 pr-3.5 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-gold"
            />
          </div>

          <div className="flex flex-wrap gap-1.5 items-center">
            <span className="text-xs text-slate-500 mr-1">สลิป:</span>
            {(
              [
                ["all", "ทั้งหมด"],
                ["pending", `รอตรวจ (${pendingSlipCount})`],
                ["approved", "อนุมัติแล้ว"],
                ["rejected", "ปฏิเสธ"],
              ] as const
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => setSlipFilter(val)}
                className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
                  slipFilter === val
                    ? "bg-navy text-gold"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setOrderFilter("all")}
            className={`px-3 py-1 rounded-full text-xs font-medium ${
              orderFilter === "all"
                ? "bg-gold text-navy-deep font-semibold"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
          >
            ทุกสถานะ ({bookings.length})
          </button>
          {(Object.keys(ORDER_STATUS_META) as OrderStatus[]).map((statusKey) => {
            const count = bookings.filter((b) => b.order_status === statusKey).length;
            return (
              <button
                key={statusKey}
                type="button"
                onClick={() => setOrderFilter(statusKey)}
                className={`px-3 py-1 rounded-full text-xs font-medium ${
                  orderFilter === statusKey
                    ? "bg-gold text-navy-deep font-semibold"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {ORDER_STATUS_META[statusKey].label} ({count})
              </button>
            );
          })}
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden no-print">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-xs text-slate-500 border-b border-slate-200">
              <tr>
                <th className="py-3 px-4 whitespace-nowrap">รหัสจอง</th>
                <th className="py-3 px-4 whitespace-nowrap">ลูกค้า</th>
                <th className="py-3 px-4 whitespace-nowrap">สินค้า</th>
                <th className="py-3 px-4 whitespace-nowrap">ยอดเงิน</th>
                <th className="py-3 px-4 whitespace-nowrap">สลิป</th>
                <th className="py-3 px-4 whitespace-nowrap">สถานะออเดอร์</th>
                <th className="py-3 px-4 whitespace-nowrap text-right">จัดการ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400">
                    ไม่พบรายการคำสั่งจองที่ตรงกับเงื่อนไข
                  </td>
                </tr>
              ) : (
                filtered.map((b) => {
                  const slipMeta = SLIP_STATUS_META[b.slip_status];
                  const orderMeta = ORDER_STATUS_META[b.order_status];
                  const itemCount = (b.items ?? []).reduce((s, i) => s + i.quantity, 0);

                  return (
                    <tr key={b.id} className="hover:bg-slate-50/70 align-top">
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="font-mono font-bold text-navy">{b.booking_code}</div>
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          {formatThaiDateTime(b.created_at)}
                        </div>
                        <span className="inline-block mt-1 px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[11px]">
                          {b.fulfillment_method === "pickup" ? "รับหน้าร้าน" : "จัดส่งพัสดุ"}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 min-w-[160px]">
                        <div className="font-medium text-navy">{b.customer_name}</div>
                        <div className="text-xs text-slate-500 font-mono">{b.customer_phone}</div>
                        {b.tracking_number && (
                          <div className="text-[11px] text-blue-700 font-mono mt-1">
                            {b.courier_name ? `${b.courier_name}: ` : ""}
                            {b.tracking_number}
                          </div>
                        )}
                      </td>

                      <td className="py-3.5 px-4 min-w-[200px]">
                        <div className="space-y-1 text-xs">
                          {(b.items ?? []).map((item) => (
                            <div key={item.id} className="text-slate-700">
                              <span className="font-medium">{item.product_name}</span>{" "}
                              <span className="text-slate-500">
                                ({item.color_name}/{item.size}) ×{item.quantity}
                              </span>
                            </div>
                          ))}
                          <div className="text-[11px] text-slate-400">รวม {itemCount} ชิ้น</div>
                        </div>
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="font-semibold text-navy">{formatBaht(b.total_amount)}</div>
                        <div className="text-[11px] text-slate-500">
                          {b.payment_plan === "deposit_50" ? "มัดจำ 50%" : "จ่ายเต็ม 100%"} (
                          {formatBaht(b.payable_amount)})
                        </div>
                        {b.balance_due > 0 && (
                          <div className="text-[11px] text-amber-700">
                            ค้างหน้าร้าน {formatBaht(b.balance_due)}
                          </div>
                        )}
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span
                          className={`inline-block px-2.5 py-0.5 rounded-full border text-xs font-medium ${slipMeta.colorClass}`}
                        >
                          {slipMeta.label}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span
                          className={`inline-block px-2.5 py-0.5 rounded-full border text-xs font-medium ${orderMeta.colorClass}`}
                        >
                          {orderMeta.label}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openManageModal(b)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-navy text-gold text-xs font-semibold hover:bg-navy-light"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>ตรวจสลิป & จัดการ</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handlePrint(b, "picking")}
                            title="พิมพ์ใบจัดสินค้า (Picking Slip)"
                            className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100"
                          >
                            <FileText className="w-4 h-4" />
                          </button>

                          {b.fulfillment_method === "delivery" && (
                            <button
                              type="button"
                              onClick={() => handlePrint(b, "label")}
                              title="พิมพ์ใบปะหน้ากล่องพัสดุ"
                              className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100"
                            >
                              <Printer className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Manage & Verify Slip Modal */}
      {selected && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4 no-print">
          <div className="bg-white rounded-2xl max-w-4xl w-full max-h-[92vh] overflow-y-auto shadow-2xl">
            <div className="sticky top-0 bg-white px-6 py-4 border-b border-slate-200 flex items-center justify-between z-10">
              <div>
                <h2 className="text-lg font-bold text-navy font-mono">
                  {selected.booking_code} — {selected.customer_name}
                </h2>
                <p className="text-xs text-slate-500">
                  โทร {selected.customer_phone} •{" "}
                  {selected.fulfillment_method === "pickup" ? "รับที่สาขา" : "จัดส่งพัสดุ"}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="p-1.5 rounded-full hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Left: Slip Viewer & Verification */}
              <div className="lg:col-span-5 space-y-4">
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-semibold text-navy">
                      หลักฐานการโอนเงิน ({formatBaht(selected.payable_amount)})
                    </span>
                    {slipUrl && (
                      <a
                        href={slipUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs text-blue-600 hover:underline inline-flex items-center gap-1"
                      >
                        <span>เปิดรูปเต็ม</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>

                  <div className="aspect-[3/4] rounded-lg bg-white border border-slate-200 flex items-center justify-center overflow-hidden">
                    {slipLoading ? (
                      <Loader2 className="w-6 h-6 animate-spin text-slate-400" />
                    ) : slipUrl ? (
                      <img
                        src={slipUrl}
                        alt="สลิปโอนเงิน"
                        className="w-full h-full object-contain"
                      />
                    ) : (
                      <span className="text-xs text-slate-400 px-3 text-center">
                        {slipError || "ไม่มีไฟล์สลิป"}
                      </span>
                    )}
                  </div>
                </div>

                {/* Quick Approve / Reject Slip */}
                <div className="rounded-xl border border-slate-200 p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-navy">ผลการตรวจสลิป</span>
                    <span
                      className={`px-2.5 py-0.5 rounded-full border text-xs font-medium ${
                        SLIP_STATUS_META[selected.slip_status].colorClass
                      }`}
                    >
                      {SLIP_STATUS_META[selected.slip_status].label}
                    </span>
                  </div>

                  <div>
                    <label className="block text-xs text-slate-600 mb-1">
                      กำหนดนัดรับ / หมายเหตุให้ลูกค้าเห็นในหน้า Track
                    </label>
                    <input
                      type="text"
                      value={pickupNote}
                      onChange={(e) => setPickupNote(e.target.value)}
                      placeholder="เช่น พร้อมรับ 11 พ.ย. 2569 หรือ จัดส่งภายใน 3-5 วัน"
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs"
                    />
                  </div>

                  <div>
                    <label className="block text-xs text-slate-600 mb-1">
                      เหตุผลกรณีปฏิเสธสลิป
                    </label>
                    <input
                      type="text"
                      value={rejectReason}
                      onChange={(e) => setRejectReason(e.target.value)}
                      placeholder="เช่น ยอดโอนไม่ครบ หรือสลิปไม่ชัดเจน"
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() =>
                        applyBookingUpdate(selected.id, {
                          slip_status: "approved",
                          pickup_date_note: pickupNote,
                        })
                      }
                      className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 disabled:opacity-50"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>อนุมัติสลิป</span>
                    </button>

                    <button
                      type="button"
                      disabled={saving}
                      onClick={() =>
                        applyBookingUpdate(selected.id, {
                          slip_status: "rejected",
                          slip_reject_reason: rejectReason || "สลิปไม่ถูกต้อง",
                        })
                      }
                      className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700 disabled:opacity-50"
                    >
                      <XCircle className="w-4 h-4" />
                      <span>ปฏิเสธสลิป</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Right: Order Status, Shipping Tracking & Items */}
              <div className="lg:col-span-7 space-y-5">
                {/* Items */}
                <div className="rounded-xl border border-slate-200 p-4 space-y-2.5">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    รายการสินค้าที่สั่งจอง
                  </h3>
                  {(selected.items ?? []).map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between text-sm py-1.5 border-b last:border-0 border-slate-100"
                    >
                      <div>
                        <span className="font-medium text-navy">{item.product_name}</span>
                        <span className="text-xs text-slate-500 ml-2">
                          สี {item.color_name} • ไซส์ {item.size} × {item.quantity}
                        </span>
                      </div>
                      <span className="font-semibold text-navy">{formatBaht(item.line_total)}</span>
                    </div>
                  ))}
                  <div className="pt-2 border-t border-slate-200 flex justify-between text-sm font-semibold text-navy">
                    <span>ยอดรวม ({selected.payment_plan === "deposit_50" ? "มัดจำ 50%" : "จ่ายเต็ม 100%"})</span>
                    <span>{formatBaht(selected.total_amount)}</span>
                  </div>
                  <div className="flex justify-between text-xs text-slate-600">
                    <span>ชำระที่อนุมัติแล้ว: {formatBaht(selected.paid_amount)}</span>
                    <span className="text-amber-700 font-medium">
                      คงเหลือ: {formatBaht(selected.balance_due)}
                    </span>
                  </div>
                </div>

                {/* Delivery Address if delivery */}
                {selected.fulfillment_method === "delivery" && (
                  <div className="rounded-xl border border-slate-200 p-4 text-xs space-y-1 bg-slate-50">
                    <div className="font-semibold text-navy flex items-center gap-1.5">
                      <Truck className="w-4 h-4 text-gold-dark" />
                      <span>ที่อยู่จัดส่งพัสดุ</span>
                    </div>
                    <p className="text-slate-700">
                      {[
                        selected.shipping_address,
                        selected.shipping_subdistrict,
                        selected.shipping_district,
                        selected.shipping_province,
                        selected.shipping_postal_code,
                      ]
                        .filter(Boolean)
                        .join(" ")}
                    </p>
                  </div>
                )}

                {selected.customer_note && (
                  <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 text-xs text-amber-900">
                    <strong>หมายเหตุจากลูกค้า:</strong> {selected.customer_note}
                  </div>
                )}

                {/* Order Status & Logistics Form */}
                <div className="rounded-xl border border-slate-200 p-4 space-y-3">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    อัปเดตสถานะออเดอร์ & เลขพัสดุ
                  </h3>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs text-slate-600 mb-1">สถานะคำสั่งจอง</label>
                      <select
                        value={nextStatus}
                        onChange={(e) => setNextStatus(e.target.value as OrderStatus)}
                        className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm bg-white"
                      >
                        {(Object.keys(ORDER_STATUS_META) as OrderStatus[]).map((k) => (
                          <option key={k} value={k}>
                            {ORDER_STATUS_META[k].label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="flex items-end pb-1">
                      <label className="inline-flex items-center gap-2 text-xs text-navy cursor-pointer">
                        <input
                          type="checkbox"
                          checked={markBalancePaid}
                          onChange={(e) => setMarkBalancePaid(e.target.checked)}
                        />
                        <span>รับยอดส่วนที่เหลือครบแล้ว (ปิดยอดค้าง = ฿0)</span>
                      </label>
                    </div>
                  </div>

                  {selected.fulfillment_method === "delivery" && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs text-slate-600 mb-1">
                          บริษัทขนส่ง (เช่น Flash, Kerry, EMS)
                        </label>
                        <input
                          type="text"
                          value={courierName}
                          onChange={(e) => setCourierName(e.target.value)}
                          placeholder="Flash Express"
                          className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs text-slate-600 mb-1">
                          เลขพัสดุ (Tracking Number)
                        </label>
                        <input
                          type="text"
                          value={trackingNumber}
                          onChange={(e) => setTrackingNumber(e.target.value)}
                          placeholder="TH0123456789"
                          className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm font-mono"
                        />
                      </div>
                    </div>
                  )}

                  <div>
                    <label className="block text-xs text-slate-600 mb-1">
                      บันทึกภายในของแอดมิน (ลูกค้าไม่เห็น)
                    </label>
                    <input
                      type="text"
                      value={adminNote}
                      onChange={(e) => setAdminNote(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm"
                    />
                  </div>

                  <div className="flex flex-wrap justify-between items-center gap-2 pt-2">
                    <div className="text-[11px] text-slate-500">
                      * หากเปลี่ยนเป็น &ldquo;ยกเลิกคำสั่งจอง&rdquo; ระบบจะคืนโควตาสต็อกให้อัตโนมัติ
                    </div>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() =>
                        applyBookingUpdate(selected.id, {
                          order_status: nextStatus,
                          pickup_date_note: pickupNote,
                          courier_name: courierName,
                          tracking_number: trackingNumber,
                          admin_note: adminNote,
                          mark_balance_paid: markBalancePaid,
                        })
                      }
                      className="px-5 py-2.5 rounded-xl bg-navy text-gold text-xs font-semibold hover:bg-navy-light disabled:opacity-50"
                    >
                      {saving ? "กำลังบันทึก..." : "บันทึกการเปลี่ยนแปลง"}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Printable View (Only visible on window.print()) */}
      {printBooking && (
        <div className="hidden print:block p-6 border border-black text-black space-y-4">
          <div className="flex justify-between items-start border-b border-black pb-3">
            <div>
              <h2 className="text-xl font-bold">KORAT CAT — แมว โคราช</h2>
              <p className="text-xs">
                {printBooking.mode === "label"
                  ? "ใบปะหน้ากล่องพัสดุ (Shipping Label)"
                  : "ใบจัดสินค้า (Picking Slip)"}
              </p>
            </div>
            <div className="text-right font-mono font-bold text-lg">
              {printBooking.booking.booking_code}
            </div>
          </div>

          <div className="text-sm space-y-1">
            <div>
              <strong>ผู้รับ:</strong> {printBooking.booking.customer_name} (
              {printBooking.booking.customer_phone})
            </div>
            {printBooking.booking.fulfillment_method === "delivery" ? (
              <div>
                <strong>ที่อยู่จัดส่ง:</strong>{" "}
                {[
                  printBooking.booking.shipping_address,
                  printBooking.booking.shipping_subdistrict,
                  printBooking.booking.shipping_district,
                  printBooking.booking.shipping_province,
                  printBooking.booking.shipping_postal_code,
                ]
                  .filter(Boolean)
                  .join(" ")}
              </div>
            ) : (
              <div>
                <strong>รับสินค้าหน้าร้าน:</strong>{" "}
                {printBooking.booking.pickup_date_note || "สาขาหน้าลานย่าโม"}
              </div>
            )}
          </div>

          <table className="w-full text-sm border-collapse border border-black">
            <thead>
              <tr className="border-b border-black">
                <th className="p-2 text-left">สินค้า</th>
                <th className="p-2 text-left">สี / ไซส์</th>
                <th className="p-2 text-right">จำนวน</th>
              </tr>
            </thead>
            <tbody>
              {(printBooking.booking.items ?? []).map((item) => (
                <tr key={item.id} className="border-b border-black/30">
                  <td className="p-2">{item.product_name}</td>
                  <td className="p-2">
                    {item.color_name} / {item.size}
                  </td>
                  <td className="p-2 text-right">{item.quantity}</td>
                </tr>
              ))}
            </tbody>
          </table>

          {printBooking.booking.balance_due > 0 && (
            <div className="text-sm font-bold">
              ยอดค้างชำระวันรับสินค้า: {formatBaht(printBooking.booking.balance_due)}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
