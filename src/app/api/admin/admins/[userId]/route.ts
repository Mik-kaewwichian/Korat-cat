import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminApi } from "@/lib/supabase/admin-auth";
import { createServiceRoleClient } from "@/lib/supabase/server";

const patchSchema = z.object({
  display_name: z.string().trim().min(1).optional(),
  role: z.enum(["admin", "super_admin"]).optional(),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ userId: string }> }
) {
  const { admin, errorResponse } = await requireAdminApi();
  if (errorResponse) return errorResponse;

  if (admin.role !== "super_admin") {
    return NextResponse.json({ error: "เฉพาะ Super Admin เท่านั้น" }, { status: 403 });
  }

  const { userId } = await context.params;
  const body = await req.json();
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "ข้อมูลไม่ถูกต้อง" }, { status: 400 });
  }

  const service = createServiceRoleClient();
  const { data, error } = await service
    .from("admin_users")
    .update(parsed.data)
    .eq("user_id", userId)
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ admin: data });
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ userId: string }> }
) {
  const { admin, errorResponse } = await requireAdminApi();
  if (errorResponse) return errorResponse;

  if (admin.role !== "super_admin") {
    return NextResponse.json({ error: "เฉพาะ Super Admin เท่านั้น" }, { status: 403 });
  }

  const { userId } = await context.params;
  if (userId === admin.user_id) {
    return NextResponse.json(
      { error: "ไม่สามารถลบบัญชีของตัวเองขณะที่ล็อกอินอยู่ได้" },
      { status: 400 }
    );
  }

  const service = createServiceRoleClient();
  const { error } = await service.from("admin_users").delete().eq("user_id", userId);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ deleted: true });
}
