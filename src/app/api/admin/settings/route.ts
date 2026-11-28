import { NextRequest, NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/supabase/admin-auth";
import { createServiceRoleClient } from "@/lib/supabase/server";

export async function GET() {
  const { errorResponse } = await requireAdminApi();
  if (errorResponse) return errorResponse;

  const service = createServiceRoleClient();
  const { data, error } = await service
    .from("store_settings")
    .select("*")
    .eq("id", 1)
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ settings: data });
}

export async function PATCH(req: NextRequest) {
  const { errorResponse } = await requireAdminApi();
  if (errorResponse) return errorResponse;

  try {
    const body = await req.json();
    const service = createServiceRoleClient();

    const allowedFields = [
      "brand_name_en",
      "brand_name_th",
      "slogan",
      "tagline",
      "story_title",
      "story_description",
      "logo_url",
      "hero_video_url",
      "bank_name",
      "bank_account_number",
      "bank_account_name",
      "promptpay_id",
      "allow_pickup_deposit",
      "pickup_location",
      "pickup_schedule_text",
      "pickup_instructions",
      "shipping_fee",
      "phone",
      "email",
      "address",
      "line_url",
      "facebook_url",
      "instagram_url",
      "tiktok_url",
    ] as const;

    const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };
    for (const key of allowedFields) {
      if (key in body) {
        patch[key] = body[key];
      }
    }

    const { data, error } = await service
      .from("store_settings")
      .update(patch)
      .eq("id", 1)
      .select("*")
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({ settings: data });
  } catch {
    return NextResponse.json({ error: "ไม่สามารถบันทึกการตั้งค่าได้" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const { admin, errorResponse } = await requireAdminApi();
  if (errorResponse) return errorResponse;

  if (admin.role !== "super_admin") {
    return NextResponse.json(
      { error: "เฉพาะ Super Admin เท่านั้นที่สามารถล้างข้อมูลทดสอบได้" },
      { status: 403 }
    );
  }

  const body = await req.json().catch(() => ({}));
  if (body.action !== "reset_test_bookings") {
    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  }

  const service = createServiceRoleClient();
  const { error: delErr } = await service
    .from("bookings")
    .delete()
    .neq("id", "00000000-0000-0000-0000-000000000000");

  if (delErr) {
    return NextResponse.json({ error: delErr.message }, { status: 500 });
  }

  const { error: resetErr } = await service
    .from("product_variants")
    .update({ booked_count: 0 })
    .neq("id", "00000000-0000-0000-0000-000000000000");

  if (resetErr) {
    return NextResponse.json({ error: resetErr.message }, { status: 500 });
  }

  return NextResponse.json({ reset: true });
}
