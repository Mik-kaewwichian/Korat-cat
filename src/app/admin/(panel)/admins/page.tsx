import { getCurrentAdmin } from "@/lib/supabase/admin-auth";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { AdminsClient } from "@/components/admin/AdminsClient";
import type { AdminUser } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function AdminAdminsPage() {
  const [currentAdmin, service] = await Promise.all([
    getCurrentAdmin(),
    Promise.resolve(createServiceRoleClient()),
  ]);

  const { data } = await service
    .from("admin_users")
    .select("*")
    .order("created_at", { ascending: true });

  return (
    <AdminsClient
      initialAdmins={(data ?? []) as AdminUser[]}
      currentUserId={currentAdmin?.user_id ?? ""}
      isSuperAdmin={currentAdmin?.role === "super_admin"}
    />
  );
}
