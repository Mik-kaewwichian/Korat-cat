import React from "react";
import { CartProvider } from "@/components/store/CartProvider";
import { StoreHeader } from "@/components/store/StoreHeader";
import { CartDrawer } from "@/components/store/CartDrawer";
import { StoreFooter } from "@/components/store/StoreFooter";
import { getPublicStoreSettings } from "@/lib/store-data";

export const dynamic = "force-dynamic";

export default async function StoreLayout({ children }: { children: React.ReactNode }) {
  const settings = await getPublicStoreSettings();

  return (
    <CartProvider>
      <StoreHeader settings={settings} />
      <CartDrawer />
      <main className="flex-1">{children}</main>
      <StoreFooter settings={settings} />
    </CartProvider>
  );
}
