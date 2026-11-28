import { getPublicStoreSettings } from "@/lib/store-data";
import { CheckoutClient } from "@/components/store/CheckoutClient";

export const dynamic = "force-dynamic";

export default async function CheckoutPage() {
  const settings = await getPublicStoreSettings();
  return <CheckoutClient settings={settings} />;
}
