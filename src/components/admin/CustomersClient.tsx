"use client";

import React, { useMemo, useState } from "react";
import { Download, Eye, Search, X } from "lucide-react";
import { computeCustomerRecords, type CustomerRecord } from "@/lib/admin-metrics";
import { ORDER_STATUS_META, formatBaht, formatThaiDateTime } from "@/lib/constants";
import { downloadExcelWorkbook } from "@/lib/excel-export";
import type { Booking } from "@/types/database";

export function CustomersClient({ bookings }: { bookings: Booking[] }) {
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<CustomerRecord | null>(null);

  const customers = useMemo(() => computeCustomerRecords(bookings), [bookings]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return customers;
    return customers.filter(
      (c) =>
        c.latestName.toLowerCase().includes(q) ||
        c.phone.includes(q) ||
        c.latestAddress.toLowerCase().includes(q)
    );
  }, [customers, search]);

  const pickupCount = customers.filter((c) => c.usesPickup).length;
  const deliveryCount = customers.filter((c) => c.usesDelivery).length;

  const handleExport = () => {
    downloadExcelWorkbook(`koratcat-customers-${new Date().toISOString().slice(0, 10)}.xlsx`, [
      {
        name: "Customers CRM",
        rows: filtered.map((c) => ({
          ชื่อล่าสุด: c.latestName,
          เบอร์โทร: c.phone,
          อีเมล: c.latestEmail || "-",
          ช่องทางที่เคยใช้:
            c.usesPickup && c.usesDelivery
              ? "รับหน้าร้าน & จัดส่ง"
              : c.usesPickup
                ? "รับหน้าร้าน"
                : "จัดส่งพัสดุ",
          ที่อยู่ล่าสุด: c.latestAddress,
          จำนวนออเดอร์: c.orderCount,
          ยอดซื้อยืนยันแล้ว: c.confirmedSpend,
          สั่งจองล่าสุด: formatThaiDateTime(c.latestBookingAt),
        })),
      },
    ]);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-navy">ฐานข้อมูลลูกค้า (Customer CRM)</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            รวมประวัติลูกค้าจากเบอร์โทรศัพท์ พร้อมยอดซื้อที่อนุมัติแล้วและดูประวัติรายออเดอร์ได้
          </p>
        </div>

        <button
          type="button"
          onClick={handleExport}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-navy text-gold text-xs font-semibold hover:bg-navy-light self-start"
        >
          <Download className="w-4 h-4" />
          <span>ส่งออกรายชื่อลูกค้า (Excel)</span>
        </button>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <div className="text-xs text-slate-500">ลูกค้าทั้งหมด (Unique Phone)</div>
          <div className="text-2xl font-bold text-navy mt-1">{customers.length} ท่าน</div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <div className="text-xs text-slate-500">เคยเลือกรับหน้าร้าน</div>
          <div className="text-2xl font-bold text-navy mt-1">{pickupCount} ท่าน</div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <div className="text-xs text-slate-500">เคยเลือกจัดส่งพัสดุ</div>
          <div className="text-2xl font-bold text-navy mt-1">{deliveryCount} ท่าน</div>
        </div>
      </div>

      {/* Search */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4">
        <div className="relative max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="ค้นหาชื่อ, เบอร์โทร, จังหวัด..."
            className="w-full pl-9 pr-3.5 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-gold"
          />
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-xs text-slate-500 border-b border-slate-200">
              <tr>
                <th className="py-3 px-4 whitespace-nowrap">ลูกค้า</th>
                <th className="py-3 px-4 whitespace-nowrap">ช่องทาง</th>
                <th className="py-3 px-4 whitespace-nowrap">ที่อยู่ล่าสุด</th>
                <th className="py-3 px-4 whitespace-nowrap text-center">จำนวนออเดอร์</th>
                <th className="py-3 px-4 whitespace-nowrap text-right">ยอดซื้อสะสม (ยืนยันแล้ว)</th>
                <th className="py-3 px-4 whitespace-nowrap text-right">รายละเอียด</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400">
                    ไม่พบข้อมูลลูกค้า
                  </td>
                </tr>
              ) : (
                filtered.map((c) => (
                  <tr key={c.phone} className="hover:bg-slate-50">
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <div className="font-semibold text-navy">{c.latestName}</div>
                      <div className="text-xs text-slate-500 font-mono">{c.phone}</div>
                      {c.latestEmail && (
                        <div className="text-[11px] text-slate-400">{c.latestEmail}</div>
                      )}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap text-xs">
                      {c.usesPickup && c.usesDelivery
                        ? "ทั้งสองแบบ"
                        : c.usesPickup
                          ? "รับหน้าร้าน"
                          : "จัดส่งพัสดุ"}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-600 max-w-xs">
                      {c.latestAddress}
                    </td>
                    <td className="py-3.5 px-4 text-center whitespace-nowrap font-semibold text-navy">
                      {c.orderCount}
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap font-semibold text-emerald-700">
                      {formatBaht(c.confirmedSpend)}
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => setSelected(c)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-navy hover:bg-slate-100"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>ดูประวัติ</span>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Customer Drill-down Modal */}
      {selected && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[85vh] overflow-y-auto p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <h2 className="text-lg font-bold text-navy">{selected.latestName}</h2>
                <p className="text-xs text-slate-500 font-mono">{selected.phone}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="p-1.5 rounded-full hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3">
              {selected.bookings.map((b) => (
                <div key={b.id} className="p-3.5 rounded-xl border border-slate-200 space-y-1.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-bold text-navy">{b.booking_code}</span>
                    <span
                      className={`px-2 py-0.5 rounded-full border ${
                        ORDER_STATUS_META[b.order_status].colorClass
                      }`}
                    >
                      {ORDER_STATUS_META[b.order_status].label}
                    </span>
                  </div>
                  <div className="text-slate-600">
                    {(b.items ?? [])
                      .map((i) => `${i.product_name} (${i.color_name}/${i.size}) ×${i.quantity}`)
                      .join(", ")}
                  </div>
                  <div className="flex justify-between text-slate-500 pt-1">
                    <span>{formatThaiDateTime(b.created_at)}</span>
                    <span className="font-semibold text-navy">{formatBaht(b.total_amount)}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
