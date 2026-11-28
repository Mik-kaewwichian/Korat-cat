import { NextResponse } from "next/server";
import { createServerSupabase, createServiceRoleClient, isServerSupabaseConfigured } from "./server";
import type { AdminUser } from "@/types/database";

export async function getCurrentAdmin(): Promise<AdminUser | null> {
  if (!isServerSupabaseConfigured()) return null;

  try {
    const supabase = await createServerSupabase();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) return null;

    const service = createServiceRoleClient();
    const { data: admin } = await service
      .from("admin_users")
      .select("*")
      .eq("user_id", user.id)
      .single();

    return (admin as AdminUser) ?? null;
  } catch {
    return null;
  }
}

export async function requireAdminApi(): Promise<
  { admin: AdminUser; errorResponse: null } | { admin: null; errorResponse: NextResponse }
> {
  const admin = await getCurrentAdmin();
  if (!admin) {
    return {
      admin: null,
      errorResponse: NextResponse.json(
        { error: "Unauthorized: กรุณาเข้าสู่ระบบผู้ดูแลก่อน" },
        { status: 401 }
      ),
    };
  }
  return { admin, errorResponse: null };
}
