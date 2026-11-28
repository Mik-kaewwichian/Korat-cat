import { notFound } from "next/navigation";
import { getPublicProductById, getPublicStoreSettings } from "@/lib/store-data";
import { ProductDetailClient } from "@/components/store/ProductDetailClient";

export const dynamic = "force-dynamic";

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [product, settings] = await Promise.all([
    getPublicProductById(id),
    getPublicStoreSettings(),
  ]);

  if (!product) {
    notFound();
  }

  return <ProductDetailClient product={product} settings={settings} />;
}
