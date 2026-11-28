import { createServiceRoleClient } from "@/lib/supabase/server";
import { CustomersClient } from "@/components/admin/CustomersClient";
import type { Booking } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function AdminCustomersPage() {
  const service = createServiceRoleClient();
  const { data } = await service
    .from("bookings")
    .select("*, items:booking_items(*)")
    .order("created_at", { ascending: false });

  return <CustomersClient bookings={(data ?? []) as Booking[]} />;
}
