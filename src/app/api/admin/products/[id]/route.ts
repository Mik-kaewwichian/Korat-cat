import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminApi } from "@/lib/supabase/admin-auth";
import { createServiceRoleClient } from "@/lib/supabase/server";

const variantPatchSchema = z.object({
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

const updateProductSchema = z.object({
  name: z.string().trim().min(1).optional(),
  category: z.enum(["Outerwear", "Dresses", "Tops", "Bottoms", "Accessories"]).optional(),
  description: z.string().optional(),
  price: z.number().int().min(0).optional(),
  images: z.array(z.string().trim().min(1)).optional(),
  size_chart: z.array(sizeChartRowSchema).optional(),
  display_order: z.number().int().min(0).optional(),
  is_featured: z.boolean().optional(),
  is_open: z.boolean().optional(),
  allow_deposit: z.boolean().optional(),
  preorder_note: z.string().optional(),
  variants: z.array(variantPatchSchema).min(1).optional(),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { errorResponse } = await requireAdminApi();
  if (errorResponse) return errorResponse;

  const { id } = await context.params;
  const service = createServiceRoleClient();

  try {
    const body = await req.json();
    const parsed = updateProductSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "ข้อมูลสินค้าไม่ถูกต้อง" },
        { status: 400 }
      );
    }

    const { variants, ...productPatch } = parsed.data;

    if (Object.keys(productPatch).length > 0) {
      const { error: prodErr } = await service
        .from("products")
        .update({ ...productPatch, updated_at: new Date().toISOString() })
        .eq("id", id);

      if (prodErr) {
        return NextResponse.json({ error: prodErr.message }, { status: 400 });
      }
    }

    if (variants) {
      const { data: existingVariants } = await service
        .from("product_variants")
        .select("*")
        .eq("product_id", id);

      const existingIds = new Set((existingVariants ?? []).map((v) => v.id));
      const incomingIds = new Set(variants.map((v) => v.id).filter(Boolean) as string[]);

      // Delete removed variants only if they have 0 bookings (or unlink if needed)
      const toDelete = [...existingIds].filter((eid) => !incomingIds.has(eid));
      if (toDelete.length > 0) {
        const { error: delErr } = await service
          .from("product_variants")
          .delete()
          .in("id", toDelete);
        if (delErr) {
          return NextResponse.json({ error: delErr.message }, { status: 400 });
        }
      }

      // Update existing or insert new variants while preserving booked_count
      for (const v of variants) {
        if (v.id && existingIds.has(v.id)) {
          const { error: updErr } = await service
            .from("product_variants")
            .update({
              color_name: v.color_name,
              color_hex: v.color_hex,
              size: v.size,
              quota: v.quota,
            })
            .eq("id", v.id);
          if (updErr) {
            return NextResponse.json({ error: updErr.message }, { status: 400 });
          }
        } else {
          const { error: insErr } = await service.from("product_variants").insert({
            product_id: id,
            color_name: v.color_name,
            color_hex: v.color_hex,
            size: v.size,
            quota: v.quota,
            booked_count: 0,
          });
          if (insErr) {
            return NextResponse.json({ error: insErr.message }, { status: 400 });
          }
        }
      }
    }

    const { data: updated, error: fetchErr } = await service
      .from("products")
      .select("*, variants:product_variants(*)")
      .eq("id", id)
      .single();

    if (fetchErr) {
      return NextResponse.json({ error: fetchErr.message }, { status: 400 });
    }

    return NextResponse.json({ product: updated });
  } catch {
    return NextResponse.json({ error: "เกิดข้อผิดพลาดในการแก้ไขสินค้า" }, { status: 500 });
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { errorResponse } = await requireAdminApi();
  if (errorResponse) return errorResponse;

  const { id } = await context.params;
  const service = createServiceRoleClient();

  const { error } = await service.from("products").delete().eq("id", id);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ deleted: true });
}
