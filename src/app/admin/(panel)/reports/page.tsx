import { createServiceRoleClient } from "@/lib/supabase/server";
import { ReportsClient } from "@/components/admin/ReportsClient";
import type { Booking } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function AdminReportsPage() {
  const service = createServiceRoleClient();
  const { data } = await service
    .from("bookings")
    .select("*, items:booking_items(*)")
    .order("created_at", { ascending: false });

  return <ReportsClient bookings={(data ?? []) as Booking[]} />;
}
