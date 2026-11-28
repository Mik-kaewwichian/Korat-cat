import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminApi } from "@/lib/supabase/admin-auth";
import { createServiceRoleClient } from "@/lib/supabase/server";

const createAdminSchema = z.object({
  email: z.string().trim().email("อีเมลไม่ถูกต้อง"),
  password: z.string().min(8, "รหัสผ่านต้องมีอย่างน้อย 8 ตัวอักษร").optional(),
  existing_user_id: z.string().uuid().optional(),
  display_name: z.string().trim().min(1, "กรุณากรอกชื่อแสดงผล"),
  role: z.enum(["admin", "super_admin"]).default("admin"),
});

export async function GET() {
  const { errorResponse } = await requireAdminApi();
  if (errorResponse) return errorResponse;

  const service = createServiceRoleClient();
  const { data, error } = await service
    .from("admin_users")
    .select("*")
    .order("created_at", { ascending: true });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ admins: data ?? [] });
}

export async function POST(req: NextRequest) {
  const { admin, errorResponse } = await requireAdminApi();
  if (errorResponse) return errorResponse;

  if (admin.role !== "super_admin") {
    return NextResponse.json(
      { error: "เฉพาะ Super Admin เท่านั้นที่เพิ่มผู้ดูแลระบบได้" },
      { status: 403 }
    );
  }

  try {
    const body = await req.json();
    const parsed = createAdminSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "ข้อมูลไม่ถูกต้อง" },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const service = createServiceRoleClient();
    let userId = d.existing_user_id;

    if (!userId) {
      if (!d.password) {
        return NextResponse.json(
          { error: "กรุณาระบุรหัสผ่าน (อย่างน้อย 8 ตัว) หรือ User UID ที่มีอยู่" },
          { status: 400 }
        );
      }

      const { data: createdUser, error: authErr } = await service.auth.admin.createUser({
        email: d.email,
        password: d.password,
        email_confirm: true,
      });

      if (authErr || !createdUser.user) {
        return NextResponse.json(
          { error: authErr?.message ?? "ไม่สามารถสร้างบัญชีผู้ใช้ได้" },
          { status: 400 }
        );
      }
      userId = createdUser.user.id;
    }

    const { data: newAdmin, error: insertErr } = await service
      .from("admin_users")
      .upsert({
        user_id: userId,
        email: d.email,
        display_name: d.display_name,
        role: d.role,
      })
      .select("*")
      .single();

    if (insertErr) {
      return NextResponse.json({ error: insertErr.message }, { status: 400 });
    }

    return NextResponse.json({ admin: newAdmin }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "เกิดข้อผิดพลาดในการเพิ่มผู้ดูแล" }, { status: 500 });
  }
}
