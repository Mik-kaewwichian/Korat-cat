import { createServiceRoleClient } from "@/lib/supabase/server";
import { ProductionClient } from "@/components/admin/ProductionClient";
import type { Booking } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function AdminProductionPage() {
  const service = createServiceRoleClient();
  const { data } = await service
    .from("bookings")
    .select("*, items:booking_items(*)")
    .order("created_at", { ascending: false });

  return <ProductionClient bookings={(data ?? []) as Booking[]} />;
}
