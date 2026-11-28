import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createServiceRoleClient, isServerSupabaseConfigured } from "@/lib/supabase/server";
import { normalizePhone } from "@/lib/constants";

const bookingItemSchema = z.object({
  variant_id: z.string().uuid(),
  quantity: z.number().int().min(1).max(100),
});

const bookingPayloadSchema = z.object({
  customerName: z.string().trim().min(2, "กรุณากรอกชื่อ-นามสกุล"),
  customerPhone: z
    .string()
    .transform((v) => normalizePhone(v))
    .refine((v) => v.length >= 9 && v.length <= 10, "กรุณากรอกเบอร์โทรศัพท์ 9–10 หลัก"),
  customerEmail: z.string().trim().email("รูปแบบอีเมลไม่ถูกต้อง").or(z.literal("")),
  fulfillmentMethod: z.enum(["pickup", "delivery"]),
  shippingAddress: z.string().trim().optional().default(""),
  shippingPostalCode: z.string().trim().optional().default(""),
  shippingProvince: z.string().trim().optional().default(""),
  shippingDistrict: z.string().trim().optional().default(""),
  shippingSubdistrict: z.string().trim().optional().default(""),
  paymentPlan: z.enum(["deposit_50", "full_100"]),
  customerNote: z.string().trim().max(500).optional().default(""),
  items: z.array(bookingItemSchema).min(1, "กรุณาเลือกสินค้าอย่างน้อย 1 รายการ"),
});

const ALLOWED_SLIP_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const MAX_SLIP_BYTES = 5 * 1024 * 1024;

export async function POST(req: NextRequest) {
  if (!isServerSupabaseConfigured() || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return NextResponse.json(
      { error: "ระบบยังไม่ได้เชื่อมต่อฐานข้อมูล Supabase (.env.local)" },
      { status: 503 }
    );
  }

  let uploadedSlipPath = "";
  const service = createServiceRoleClient();

  try {
    const formData = await req.formData();
    const rawPayload = formData.get("payload");
    const slipFile = formData.get("slipFile");

    if (typeof rawPayload !== "string") {
      return NextResponse.json({ error: "ข้อมูลคำสั่งจองไม่ถูกต้อง" }, { status: 400 });
    }

    const parsed = bookingPayloadSchema.safeParse(JSON.parse(rawPayload));
    if (!parsed.success) {
      const firstErr = parsed.error.issues[0]?.message ?? "ข้อมูลไม่ครบถ้วน";
      return NextResponse.json({ error: firstErr }, { status: 400 });
    }

    const data = parsed.data;
    if (
      data.fulfillmentMethod === "delivery" &&
      (!data.shippingAddress || !data.shippingPostalCode || !data.shippingProvince)
    ) {
      return NextResponse.json(
        { error: "กรุณากรอกที่อยู่จัดส่งและรหัสไปรษณีย์ให้ครบถ้วน" },
        { status: 400 }
      );
    }

    if (!(slipFile instanceof File) || slipFile.size === 0) {
      return NextResponse.json({ error: "กรุณาแนบสลิปโอนเงิน" }, { status: 400 });
    }

    if (!ALLOWED_SLIP_TYPES.has(slipFile.type)) {
      return NextResponse.json(
        { error: "รองรับเฉพาะไฟล์สลิป JPG, PNG หรือ WEBP เท่านั้น" },
        { status: 400 }
      );
    }

    if (slipFile.size > MAX_SLIP_BYTES) {
      return NextResponse.json(
        { error: "ขนาดไฟล์สลิปต้องไม่เกิน 5 MB" },
        { status: 400 }
      );
    }

    const ext = slipFile.type === "image/png" ? "png" : slipFile.type === "image/webp" ? "webp" : "jpg";
    const fileName = `slips/${Date.now()}-${crypto.randomUUID()}.${ext}`;
    const buffer = Buffer.from(await slipFile.arrayBuffer());

    const { error: uploadErr } = await service.storage
      .from("payment-slips")
      .upload(fileName, buffer, {
        contentType: slipFile.type,
        upsert: false,
      });

    if (uploadErr) {
      return NextResponse.json(
        { error: `อัปโหลดสลิปไม่สำเร็จ: ${uploadErr.message}` },
        { status: 500 }
      );
    }

    uploadedSlipPath = fileName;

    const { data: rpcResult, error: rpcErr } = await service.rpc("create_guest_booking", {
      p_customer_name: data.customerName,
      p_customer_phone: data.customerPhone,
      p_customer_email: data.customerEmail,
      p_fulfillment_method: data.fulfillmentMethod,
      p_shipping_address: data.shippingAddress,
      p_shipping_postal_code: data.shippingPostalCode,
      p_shipping_province: data.shippingProvince,
      p_shipping_district: data.shippingDistrict,
      p_shipping_subdistrict: data.shippingSubdistrict,
      p_payment_plan: data.paymentPlan,
      p_slip_path: uploadedSlipPath,
      p_customer_note: data.customerNote,
      p_items: data.items,
    });

    if (rpcErr) {
      await service.storage.from("payment-slips").remove([uploadedSlipPath]);
      return NextResponse.json({ error: rpcErr.message }, { status: 400 });
    }

    return NextResponse.json(rpcResult, { status: 201 });
  } catch (err) {
    if (uploadedSlipPath) {
      await service.storage.from("payment-slips").remove([uploadedSlipPath]).catch(() => {});
    }
    const message = err instanceof Error ? err.message : "เกิดข้อผิดพลาดในการสร้างคำสั่งจอง";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
