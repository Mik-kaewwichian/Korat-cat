"use client";

import React, { useMemo } from "react";
import { Download } from "lucide-react";
import { computeDashboardMetrics } from "@/lib/admin-metrics";
import {
  ORDER_STATUS_META,
  SLIP_STATUS_META,
  formatBaht,
  formatThaiDateTime,
} from "@/lib/constants";
import { downloadExcelWorkbook } from "@/lib/excel-export";
import type { Booking } from "@/types/database";

export function ReportsClient({ bookings }: { bookings: Booking[] }) {
  const metrics = useMemo(() => computeDashboardMetrics(bookings), [bookings]);

  const activeBookings = useMemo(
    () => bookings.filter((b) => b.order_status !== "cancelled"),
    [bookings]
  );

  const deliveryBookings = useMemo(
    () => activeBookings.filter((b) => b.fulfillment_method === "delivery"),
    [activeBookings]
  );

  const pickupBookings = useMemo(
    () => activeBookings.filter((b) => b.fulfillment_method === "pickup"),
    [activeBookings]
  );

  const toRow = (b: Booking) => ({
    รหัสจอง: b.booking_code,
    วันที่สั่งจอง: formatThaiDateTime(b.created_at),
    ชื่อลูกค้า: b.customer_name,
    เบอร์โทร: b.customer_phone,
    วิธีรับสินค้า: b.fulfillment_method === "pickup" ? "รับหน้าร้าน" : "จัดส่งพัสดุ",
    ที่อยู่จัดส่ง:
      b.fulfillment_method === "delivery"
        ? [b.shipping_address, b.shipping_subdistrict, b.shipping_district, b.shipping_province, b.shipping_postal_code]
            .filter(Boolean)
            .join(" ")
        : "-",
    รายการสินค้า: (b.items ?? [])
      .map((i) => `${i.product_name} (${i.color_name}/${i.size}) x${i.quantity}`)
      .join(", "),
    ยอดรวม: b.total_amount,
    ชำระแล้ว: b.paid_amount,
    ค้างชำระหน้าร้าน: b.balance_due,
    สถานะสลิป: SLIP_STATUS_META[b.slip_status].label,
    สถานะออเดอร์: ORDER_STATUS_META[b.order_status].label,
    เลขพัสดุ: b.tracking_number || "-",
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-navy">รายงาน & Export ข้อมูล (Reports & Analytics)</h1>
        <p className="text-xs text-slate-500 mt-0.5">
          ตัวเลขทั้งหมดคำนวณจากยอดที่อนุมัติสลิปเรียบร้อยแล้วเป็นหลัก
        </p>
      </div>

      {/* 6 Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <div className="text-xs text-slate-500">มูลค่ารวมออเดอร์ยืนยันแล้ว</div>
          <div className="text-2xl font-bold text-navy mt-1">
            {formatBaht(metrics.totalOrderValue)}
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-emerald-200 p-5">
          <div className="text-xs text-emerald-700">เงินโอนเข้าแล้วจริง (Cash In)</div>
          <div className="text-2xl font-bold text-emerald-700 mt-1">
            {formatBaht(metrics.cashInAmount)}
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-amber-200 p-5">
          <div className="text-xs text-amber-700">ยอดค้างเก็บหน้าร้านวันรับสินค้า</div>
          <div className="text-2xl font-bold text-amber-700 mt-1">
            {formatBaht(metrics.pickupBalanceDue)}
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <div className="text-xs text-slate-500">จำนวนชิ้นสินค้าที่ยืนยันแล้ว</div>
          <div className="text-2xl font-bold text-navy mt-1">{metrics.totalPieces} ชิ้น</div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <div className="text-xs text-slate-500">ออเดอร์รับหน้าร้าน</div>
          <div className="text-2xl font-bold text-navy mt-1">{metrics.pickupOrderCount} รายการ</div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <div className="text-xs text-slate-500">ออเดอร์จัดส่งพัสดุ</div>
          <div className="text-2xl font-bold text-navy mt-1">{metrics.deliveryOrderCount} รายการ</div>
        </div>
      </div>

      {/* 3 Export Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-6 flex flex-col justify-between space-y-4">
          <div>
            <h2 className="font-semibold text-navy">
              1. ใบจัดส่งพัสดุ (Shipping Manifest)
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              รวมออเดอร์ที่เลือกจัดส่งถึงบ้านทั้งหมด ({deliveryBookings.length} รายการ)
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              downloadExcelWorkbook(`koratcat-shipping-manifest.xlsx`, [
                { name: "Shipping Manifest", rows: deliveryBookings.map(toRow) },
              ])
            }
            className="inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-navy text-gold text-xs font-semibold hover:bg-navy-light"
          >
            <Download className="w-4 h-4" />
            <span>ดาวน์โหลด Excel ({deliveryBookings.length})</span>
          </button>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-6 flex flex-col justify-between space-y-4">
          <div>
            <h2 className="font-semibold text-navy">
              2. รายชื่อรับหน้าร้าน (Store Pickup List)
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              สำหรับเช็กชื่อรับสินค้าและเก็บยอดคงเหลือ ({pickupBookings.length} รายการ)
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              downloadExcelWorkbook(`koratcat-pickup-list.xlsx`, [
                { name: "Pickup List", rows: pickupBookings.map(toRow) },
              ])
            }
            className="inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-navy text-gold text-xs font-semibold hover:bg-navy-light"
          >
            <Download className="w-4 h-4" />
            <span>ดาวน์โหลด Excel ({pickupBookings.length})</span>
          </button>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-6 flex flex-col justify-between space-y-4">
          <div>
            <h2 className="font-semibold text-navy">
              3. รายงานภาพรวมทั้งหมด (Master File)
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              ออเดอร์ทั้งหมดในระบบ ({bookings.length} รายการ)
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              downloadExcelWorkbook(`koratcat-master-report.xlsx`, [
                { name: "All Bookings", rows: bookings.map(toRow) },
              ])
            }
            className="inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-navy text-gold text-xs font-semibold hover:bg-navy-light"
          >
            <Download className="w-4 h-4" />
            <span>ดาวน์โหลด Excel ({bookings.length})</span>
          </button>
        </div>
      </div>
    </div>
  );
}
