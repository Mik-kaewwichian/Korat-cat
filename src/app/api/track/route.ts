import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createServiceRoleClient, isServerSupabaseConfigured } from "@/lib/supabase/server";
import { normalizePhone } from "@/lib/constants";

const trackSchema = z.object({
  bookingCode: z.string().trim().min(4, "กรุณากรอกรหัสคำสั่งจอง"),
  phone: z
    .string()
    .transform((v) => normalizePhone(v))
    .refine((v) => v.length >= 9 && v.length <= 10, "กรุณากรอกเบอร์โทรศัพท์ 9–10 หลัก"),
});

export async function POST(req: NextRequest) {
  if (!isServerSupabaseConfigured() || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return NextResponse.json(
      { error: "ระบบยังไม่ได้เชื่อมต่อฐานข้อมูล Supabase" },
      { status: 503 }
    );
  }

  try {
    const body = await req.json();
    const parsed = trackSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "ข้อมูลค้นหาไม่ถูกต้อง" },
        { status: 400 }
      );
    }

    const code = parsed.data.bookingCode.toUpperCase();
    const phone = parsed.data.phone;

    const service = createServiceRoleClient();
    const { data, error } = await service
      .from("bookings")
      .select(
        `
        id,
        booking_code,
        customer_name,
        customer_phone,
        fulfillment_method,
        shipping_province,
        shipping_postal_code,
        payment_plan,
        subtotal_amount,
        shipping_fee,
        total_amount,
        payable_amount,
        paid_amount,
        balance_due,
        slip_status,
        slip_reject_reason,
        order_status,
        pickup_date_note,
        courier_name,
        tracking_number,
        created_at,
        updated_at,
        items:booking_items(
          id,
          product_name,
          color_name,
          color_hex,
          size,
          unit_price,
          quantity,
          line_total
        )
      `
      )
      .eq("booking_code", code)
      .eq("customer_phone", phone)
      .single();

    if (error || !data) {
      return NextResponse.json(
        { error: "ไม่พบคำสั่งจองที่ตรงกับรหัสจองและเบอร์โทรศัพท์นี้" },
        { status: 404 }
      );
    }

    return NextResponse.json({ booking: data });
  } catch {
    return NextResponse.json({ error: "ไม่สามารถค้นหาข้อมูลได้ในขณะนี้" }, { status: 500 });
  }
}
