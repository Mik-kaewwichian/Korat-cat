import React, { Suspense } from "react";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { BookingsManager } from "@/components/admin/BookingsManager";
import type { Booking } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function AdminBookingsPage() {
  const service = createServiceRoleClient();
  const { data } = await service
    .from("bookings")
    .select("*, items:booking_items(*)")
    .order("created_at", { ascending: false });

  return (
    <Suspense fallback={<div className="py-12 text-center text-sm">กำลังโหลดข้อมูล...</div>}>
      <BookingsManager initialBookings={(data ?? []) as Booking[]} />
    </Suspense>
  );
}
