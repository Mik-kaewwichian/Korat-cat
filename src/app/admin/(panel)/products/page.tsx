import { createServiceRoleClient } from "@/lib/supabase/server";
import { ProductsManager } from "@/components/admin/ProductsManager";
import type { Product } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function AdminProductsPage() {
  const service = createServiceRoleClient();
  const { data } = await service
    .from("products")
    .select("*, variants:product_variants(*)")
    .order("display_order", { ascending: true })
    .order("created_at", { ascending: false });

  return <ProductsManager initialProducts={(data ?? []) as Product[]} />;
}
