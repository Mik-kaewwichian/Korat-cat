import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminApi } from "@/lib/supabase/admin-auth";
import { createServiceRoleClient } from "@/lib/supabase/server";

const updateBookingSchema = z.object({
  order_status: z
    .enum([
      "pending_slip",
      "slip_approved",
      "in_production",
      "ready_for_pickup",
      "shipped",
      "completed",
      "cancelled",
    ])
    .optional(),
  slip_status: z.enum(["pending", "approved", "rejected"]).optional(),
  pickup_date_note: z.string().optional(),
  courier_name: z.string().optional(),
  tracking_number: z.string().optional(),
  slip_reject_reason: z.string().optional(),
  admin_note: z.string().optional(),
  mark_balance_paid: z.boolean().optional(),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { admin, errorResponse } = await requireAdminApi();
  if (errorResponse) return errorResponse;

  const { id } = await context.params;
  const service = createServiceRoleClient();

  try {
    const body = await req.json();
    const parsed = updateBookingSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "ข้อมูลอัปเดตไม่ถูกต้อง" },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const { data, error } = await service.rpc("admin_update_booking", {
      p_booking_id: id,
      p_order_status: d.order_status ?? null,
      p_slip_status: d.slip_status ?? null,
      p_pickup_date_note: d.pickup_date_note ?? null,
      p_courier_name: d.courier_name ?? null,
      p_tracking_number: d.tracking_number ?? null,
      p_slip_reject_reason: d.slip_reject_reason ?? null,
      p_admin_note: d.admin_note ?? null,
      p_mark_balance_paid: d.mark_balance_paid ?? false,
    });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    if (d.slip_status === "approved" || d.slip_status === "rejected") {
      await service
        .from("bookings")
        .update({ slip_verified_by: admin.user_id })
        .eq("id", id);
    }

    const { data: fullBooking } = await service
      .from("bookings")
      .select("*, items:booking_items(*)")
      .eq("id", data.id)
      .single();

    return NextResponse.json({ booking: fullBooking ?? data });
  } catch {
    return NextResponse.json({ error: "ไม่สามารถอัปเดตคำสั่งจองได้" }, { status: 500 });
  }
}
