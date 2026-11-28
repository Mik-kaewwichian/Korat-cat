import Link from "next/link";
import { ArrowRight, Banknote, ClipboardCheck, Clock, ShoppingBag } from "lucide-react";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { computeDashboardMetrics } from "@/lib/admin-metrics";
import {
  ORDER_STATUS_META,
  SLIP_STATUS_META,
  formatBaht,
  formatThaiDateTime,
} from "@/lib/constants";
import type { Booking } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const service = createServiceRoleClient();
  const { data } = await service
    .from("bookings")
    .select("*, items:booking_items(*)")
    .order("created_at", { ascending: false });

  const bookings = (data ?? []) as Booking[];
  const metrics = computeDashboardMetrics(bookings);
  const recent = bookings.slice(0, 6);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-navy">แดชบอร์ดภาพรวม (Live Overview)</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            ตัวเลขเงินโอนเข้าแล้วนับเฉพาะออเดอร์ที่อนุมัติสลิปเรียบร้อยเท่านั้น
          </p>
        </div>
        <Link
          href="/admin/bookings?slip=pending"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-navy text-gold text-xs font-semibold hover:bg-navy-light self-start"
        >
          <span>ตรวจสลิปรออนุมัติ ({metrics.pendingSlipCount})</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>ยอดจองทั้งหมด (ไม่รวมยกเลิก)</span>
            <ShoppingBag className="w-4 h-4 text-navy" />
          </div>
          <div className="text-2xl font-bold text-navy">{metrics.totalActiveBookings} รายการ</div>
          <div className="text-xs text-slate-500">
            ยืนยันสลิปแล้ว {metrics.approvedBookingCount} ออเดอร์ ({metrics.totalPieces} ชิ้น)
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-amber-200 p-5 space-y-2">
          <div className="flex items-center justify-between text-xs text-amber-700">
            <span>รอตรวจสอบสลิป</span>
            <Clock className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-2xl font-bold text-amber-700">{metrics.pendingSlipCount} รายการ</div>
          <Link
            href="/admin/bookings?slip=pending"
            className="text-xs text-amber-700 hover:underline inline-block"
          >
            เปิดตรวจสลิปในหน้าคำสั่งจอง →
          </Link>
        </div>

        <div className="bg-white rounded-2xl border border-emerald-200 p-5 space-y-2">
          <div className="flex items-center justify-between text-xs text-emerald-700">
            <span>เงินโอนเข้าแล้ว (อนุมัติจริง)</span>
            <Banknote className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-bold text-emerald-700">
            {formatBaht(metrics.cashInAmount)}
          </div>
          <div className="text-xs text-slate-500">เฉพาะสลิปที่ผ่านการอนุมัติแล้ว</div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>รอเก็บหน้าร้านวันรับของ</span>
            <ClipboardCheck className="w-4 h-4 text-gold-dark" />
          </div>
          <div className="text-2xl font-bold text-navy">
            {formatBaht(metrics.pickupBalanceDue)}
          </div>
          <div className="text-xs text-slate-500">ยอดมัดจำส่วนที่เหลือของออเดอร์ยืนยันแล้ว</div>
        </div>
      </div>

      {/* Total Confirmed Value Banner */}
      <div className="rounded-2xl bg-navy text-white p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="text-xs uppercase tracking-[0.2em] text-gold">
            Confirmed Pre-order Value
          </div>
          <div className="text-3xl font-bold mt-1">{formatBaht(metrics.totalOrderValue)}</div>
        </div>
        <div className="text-xs text-white/75 space-y-1 sm:text-right">
          <div>ออเดอร์ยืนยันแล้ว {metrics.approvedBookingCount} รายการ</div>
          <div>
            รับหน้าร้าน {metrics.pickupOrderCount} • จัดส่งพัสดุ {metrics.deliveryOrderCount}
          </div>
        </div>
      </div>

      {/* Recent Bookings */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 className="font-semibold text-navy">รายการจองล่าสุด</h2>
          <Link
            href="/admin/bookings"
            className="text-xs font-medium text-navy hover:text-gold-dark"
          >
            ดูทั้งหมด & ตรวจสลิป →
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-xs text-slate-500 border-b border-slate-200">
              <tr>
                <th className="py-3 px-4 whitespace-nowrap">รหัสจอง</th>
                <th className="py-3 px-4 whitespace-nowrap">ลูกค้า</th>
                <th className="py-3 px-4 whitespace-nowrap">ช่องทาง</th>
                <th className="py-3 px-4 whitespace-nowrap">ยอดสุทธิ</th>
                <th className="py-3 px-4 whitespace-nowrap">สถานะสลิป</th>
                <th className="py-3 px-4 whitespace-nowrap">สถานะออเดอร์</th>
                <th className="py-3 px-4 whitespace-nowrap">เวลาสั่งจอง</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {recent.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-400">
                    ยังไม่มีรายการสั่งจอง
                  </td>
                </tr>
              ) : (
                recent.map((b) => {
                  const slipMeta = SLIP_STATUS_META[b.slip_status];
                  const orderMeta = ORDER_STATUS_META[b.order_status];
                  return (
                    <tr key={b.id} className="hover:bg-slate-50">
                      <td className="py-3 px-4 font-mono font-semibold text-navy whitespace-nowrap">
                        {b.booking_code}
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-medium text-navy whitespace-nowrap">
                          {b.customer_name}
                        </div>
                        <div className="text-xs text-slate-500">{b.customer_phone}</div>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap text-xs">
                        {b.fulfillment_method === "pickup" ? "รับหน้าร้าน" : "จัดส่งพัสดุ"}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap font-semibold text-navy">
                        {formatBaht(b.total_amount)}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span
                          className={`px-2.5 py-0.5 rounded-full border text-xs font-medium ${slipMeta.colorClass}`}
                        >
                          {slipMeta.label}
                        </span>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span
                          className={`px-2.5 py-0.5 rounded-full border text-xs font-medium ${orderMeta.colorClass}`}
                        >
                          {orderMeta.label}
                        </span>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap text-xs text-slate-500">
                        {formatThaiDateTime(b.created_at)}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
