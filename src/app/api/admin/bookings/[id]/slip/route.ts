import { NextRequest, NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/supabase/admin-auth";
import { createServiceRoleClient } from "@/lib/supabase/server";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { errorResponse } = await requireAdminApi();
  if (errorResponse) return errorResponse;

  const { id } = await context.params;
  const service = createServiceRoleClient();

  const { data: booking, error } = await service
    .from("bookings")
    .select("slip_path")
    .eq("id", id)
    .single();

  if (error || !booking?.slip_path) {
    return NextResponse.json({ error: "ไม่พบไฟล์สลิปสำหรับออเดอร์นี้" }, { status: 404 });
  }

  const { data: signed, error: signErr } = await service.storage
    .from("payment-slips")
    .createSignedUrl(booking.slip_path, 900);

  if (signErr || !signed) {
    return NextResponse.json({ error: "ไม่สามารถสร้างลิงก์ดูสลิปได้" }, { status: 500 });
  }

  return NextResponse.json({ signedUrl: signed.signedUrl });
}
