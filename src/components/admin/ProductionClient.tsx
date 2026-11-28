"use client";

import React, { useMemo, useState } from "react";
import { Download, Printer } from "lucide-react";
import { computeProductionSummary } from "@/lib/admin-metrics";
import { downloadExcelWorkbook } from "@/lib/excel-export";
import type { Booking } from "@/types/database";

export function ProductionClient({ bookings }: { bookings: Booking[] }) {
  const [includeReady, setIncludeReady] = useState(false);
  const [productFilter, setProductFilter] = useState("all");

  const rows = useMemo(
    () => computeProductionSummary(bookings, includeReady),
    [bookings, includeReady]
  );

  // Deduplicate product names in dropdown
  const productOptions = useMemo(
    () => Array.from(new Set(rows.map((r) => r.productName))).sort((a, b) => a.localeCompare(b, "th")),
    [rows]
  );

  const filtered = useMemo(
    () =>
      productFilter === "all"
        ? rows
        : rows.filter((r) => r.productName === productFilter),
    [rows, productFilter]
  );

  const totalPieces = filtered.reduce((s, r) => s + r.quantityToSew, 0);

  const handleExport = () => {
    downloadExcelWorkbook(`koratcat-factory-order-${new Date().toISOString().slice(0, 10)}.xlsx`, [
      {
        name: "Factory Cutting Order",
        rows: filtered.map((r) => ({
          สินค้า: r.productName,
          หมวดหมู่: r.category,
          สี: r.colorName,
          ไซส์: r.size,
          จำนวนที่ต้องผลิต: r.quantityToSew,
        })),
      },
    ]);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 no-print">
        <div>
          <h1 className="text-2xl font-bold text-navy">สรุปสั่งผลิตโรงงาน (Factory Cutting Order)</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            คำนวณเฉพาะออเดอร์ที่อนุมัติสลิปแล้ว และอยู่ระหว่างรอตัดเย็บ/กำลังตัดเย็บ (ไม่นับสลิปที่ยังไม่ตรวจหรือยกเลิก)
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-navy hover:bg-slate-50"
          >
            <Download className="w-4 h-4" />
            <span>ส่งออก Excel โรงงาน</span>
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-navy text-gold text-xs font-semibold hover:bg-navy-light"
          >
            <Printer className="w-4 h-4" />
            <span>พิมพ์ใบสั่งผลิต</span>
          </button>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <div className="text-xs text-slate-500">ยอดรวมสั่งผลิตทั้งหมด</div>
          <div className="text-3xl font-bold text-navy mt-1">{totalPieces} ชิ้น</div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <div className="text-xs text-slate-500">จำนวนรูปแบบย่อย (SKUs)</div>
          <div className="text-3xl font-bold text-navy mt-1">{filtered.length} รายการ</div>
        </div>
      </div>

      {/* Filter */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 no-print">
        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-600">กรองสินค้า:</span>
          <select
            value={productFilter}
            onChange={(e) => setProductFilter(e.target.value)}
            className="px-3 py-1.5 rounded-xl border border-slate-200 text-sm bg-white"
          >
            <option value="all">ทั้งหมด ({productOptions.length} แบบ)</option>
            {productOptions.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
        </div>

        <label className="inline-flex items-center gap-2 text-xs text-navy cursor-pointer">
          <input
            type="checkbox"
            checked={includeReady}
            onChange={(e) => setIncludeReady(e.target.checked)}
          />
          <span>รวมออเดอร์สถานะ &ldquo;พร้อมรับที่สาขา&rdquo; ด้วย</span>
        </label>
      </div>

      {/* Cutting Order Table */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        <div className="p-5 border-b border-slate-200 flex justify-between items-center">
          <div>
            <h2 className="font-bold text-navy">ใบสรุปยอดสั่งตัดเย็บ — KORAT CAT</h2>
            <p className="text-xs text-slate-500">
              ออกเอกสารเมื่อ {new Date().toLocaleString("th-TH", { timeZone: "Asia/Bangkok" })}
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-xs text-slate-500 border-b border-slate-200">
              <tr>
                <th className="py-3 px-4 whitespace-nowrap">สินค้า</th>
                <th className="py-3 px-4 whitespace-nowrap">หมวด</th>
                <th className="py-3 px-4 whitespace-nowrap">สี</th>
                <th className="py-3 px-4 whitespace-nowrap">ไซส์</th>
                <th className="py-3 px-4 whitespace-nowrap text-right">จำนวนสั่งผลิต</th>
                <th className="py-3 px-4 whitespace-nowrap text-center">เช็กงานตัดเย็บ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400">
                    ไม่มีรายการรอสั่งผลิตในขณะนี้
                  </td>
                </tr>
              ) : (
                filtered.map((row) => (
                  <tr key={row.key}>
                    <td className="py-3 px-4 font-medium text-navy">{row.productName}</td>
                    <td className="py-3 px-4 text-xs text-slate-600">{row.category}</td>
                    <td className="py-3 px-4">
                      <span className="inline-flex items-center gap-1.5 text-xs">
                        <span
                          className="w-3 h-3 rounded-full border border-slate-300"
                          style={{ backgroundColor: row.colorHex }}
                        />
                        <span>{row.colorName}</span>
                      </span>
                    </td>
                    <td className="py-3 px-4 font-semibold">{row.size}</td>
                    <td className="py-3 px-4 text-right font-bold text-navy">
                      {row.quantityToSew} ชิ้น
                    </td>
                    <td className="py-3 px-4 text-center">
                      <span className="inline-block w-5 h-5 border-2 border-slate-300 rounded" />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
