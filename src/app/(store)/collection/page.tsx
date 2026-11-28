import { getPublicProducts } from "@/lib/store-data";
import { CollectionGrid } from "@/components/store/CollectionGrid";

export const dynamic = "force-dynamic";

export default async function CollectionPage() {
  const products = await getPublicProducts();

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <div className="text-center space-y-2">
        <p className="text-xs font-semibold uppercase tracking-[0.25em] text-gold-dark">
          Pre-order Collection
        </p>
        <h1 className="font-display text-4xl sm:text-5xl font-semibold text-navy">
          The Collection
        </h1>
        <p className="text-sm text-navy/65 max-w-xl mx-auto">
          เลือกแบบ สี และไซส์ที่ต้องการเพิ่มลงตะกร้า สามารถสั่งจองรวมหลายชิ้นในคำสั่งเดียวได้โดยไม่ต้องเข้าสู่ระบบ
        </p>
      </div>

      <CollectionGrid products={products} />
    </div>
  );
}
