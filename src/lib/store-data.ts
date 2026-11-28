import { createServerSupabase, isServerSupabaseConfigured } from "@/lib/supabase/server";
import { DEFAULT_STORE_SETTINGS } from "@/lib/constants";
import type { Product, StoreSettings } from "@/types/database";

export async function getPublicStoreSettings(): Promise<StoreSettings> {
  if (!isServerSupabaseConfigured()) {
    return DEFAULT_STORE_SETTINGS;
  }

  try {
    const supabase = await createServerSupabase();
    const { data, error } = await supabase
      .from("store_settings")
      .select("*")
      .eq("id", 1)
      .single();

    if (error || !data) return DEFAULT_STORE_SETTINGS;
    return data as StoreSettings;
  } catch {
    return DEFAULT_STORE_SETTINGS;
  }
}

export async function getPublicProducts(): Promise<Product[]> {
  if (!isServerSupabaseConfigured()) {
    return [];
  }

  try {
    const supabase = await createServerSupabase();
    const { data, error } = await supabase
      .from("products")
      .select("*, variants:product_variants(*)")
      .order("display_order", { ascending: true })
      .order("created_at", { ascending: false });

    if (error || !data) return [];
    return data as Product[];
  } catch {
    return [];
  }
}

export async function getPublicProductById(id: string): Promise<Product | null> {
  if (!isServerSupabaseConfigured()) return null;

  try {
    const supabase = await createServerSupabase();
    const { data, error } = await supabase
      .from("products")
      .select("*, variants:product_variants(*)")
      .eq("id", id)
      .single();

    if (error || !data) return null;
    return data as Product;
  } catch {
    return null;
  }
}
