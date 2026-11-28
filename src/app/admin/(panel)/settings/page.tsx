import { getCurrentAdmin } from "@/lib/supabase/admin-auth";
import { getPublicStoreSettings } from "@/lib/store-data";
import { SettingsClient } from "@/components/admin/SettingsClient";

export const dynamic = "force-dynamic";

export default async function AdminSettingsPage() {
  const [settings, admin] = await Promise.all([
    getPublicStoreSettings(),
    getCurrentAdmin(),
  ]);

  return (
    <SettingsClient
      initialSettings={settings}
      isSuperAdmin={admin?.role === "super_admin"}
    />
  );
}
