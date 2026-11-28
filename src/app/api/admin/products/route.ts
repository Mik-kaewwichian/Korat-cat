import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminApi } from "@/lib/supabase/admin-auth";
import { createServiceRoleClient } from "@/lib/supabase/server";

const variantInputSchema = z.object({
  id: z.string().uuid().optional(),
  color_name: z.string().trim().min(1),
  color_hex: z.string().trim().min(4).default("#1E2E3E"),
  size: z.string().trim().min(1),
  quota: z.number().int().min(0),
});

const sizeChartRowSchema = z.object({
  size: z.string().trim().min(1),
  chest: z.string().optional().default(""),
  waist: z.string().optional().default(""),
  hip: z.string().optional().default(""),
  length: z.string().optional().default(""),
  shoulder: z.string().optional().default(""),
});

const createProductSchema = z.object({
  name: z.string().trim().min(1, "กรุณากรอกชื่อสินค้า"),
  category: z.enum(["Outerwear", "Dresses", "Tops", "Bottoms", "Accessories"]),
  description: z.string().optional().default(""),
  price: z.number().int().min(0),
  images: z.array(z.string().trim().min(1)).default([]),
  size_chart: z.array(sizeChartRowSchema).default([]),
  display_order: z.number().int().min(0).default(1),
  is_featured: z.boolean().default(false),
  is_open: z.boolean().default(true),
  allow_deposit: z.boolean().default(true),
  preorder_note: z.string().optional().default("ตัดเย็บตามลำดับการจอง 3–5 วันทำการหลังยืนยันยอด"),
  variants: z.array(variantInputSchema).min(1, "กรุณาเพิ่มตัวเลือกสีและไซส์อย่างน้อย 1 รายการ"),
});

export async function GET() {
  const { errorResponse } = await requireAdminApi();
  if (errorResponse) return errorResponse;

  const service = createServiceRoleClient();
  const { data, error } = await service
    .from("products")
    .select("*, variants:product_variants(*)")
    .order("display_order", { ascending: true })
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ products: data ?? [] });
}

export async function POST(req: NextRequest) {
  const { errorResponse } = await requireAdminApi();
  if (errorResponse) return errorResponse;

  try {
    const body = await req.json();
    const parsed = createProductSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "ข้อมูลสินค้าไม่ถูกต้อง" },
        { status: 400 }
      );
    }

    const { variants, ...productData } = parsed.data;
    const service = createServiceRoleClient();

    const { data: product, error: prodErr } = await service
      .from("products")
      .insert(productData)
      .select("*")
      .single();

    if (prodErr || !product) {
      return NextResponse.json(
        { error: prodErr?.message ?? "ไม่สามารถสร้างสินค้าได้" },
        { status: 400 }
      );
    }

    const variantRows = variants.map((v) => ({
      product_id: product.id,
      color_name: v.color_name,
      color_hex: v.color_hex,
      size: v.size,
      quota: v.quota,
      booked_count: 0,
    }));

    const { error: varErr } = await service.from("product_variants").insert(variantRows);
    if (varErr) {
      await service.from("products").delete().eq("id", product.id);
      return NextResponse.json({ error: varErr.message }, { status: 400 });
    }

    const { data: fullProduct } = await service
      .from("products")
      .select("*, variants:product_variants(*)")
      .eq("id", product.id)
      .single();

    return NextResponse.json({ product: fullProduct }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "เกิดข้อผิดพลาดในการสร้างสินค้า" }, { status: 500 });
  }
}
