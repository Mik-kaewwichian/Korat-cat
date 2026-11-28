import Link from "next/link";
import { ArrowRight, Award, MapPin, ShieldCheck, Sparkles } from "lucide-react";
import { getPublicProducts, getPublicStoreSettings } from "@/lib/store-data";
import { formatBaht } from "@/lib/constants";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [settings, products] = await Promise.all([
    getPublicStoreSettings(),
    getPublicProducts(),
  ]);

  const featured = products.filter((p) => p.is_featured).slice(0, 3);
  const displayFeatured = featured.length > 0 ? featured : products.slice(0, 3);

  return (
    <div>
      {/* Hero Section */}
      <section className="relative bg-navy-deep text-white overflow-hidden">
        {settings.hero_video_url ? (
          <video
            src={settings.hero_video_url}
            autoPlay
            loop
            muted
            playsInline
            className="absolute inset-0 w-full h-full object-cover opacity-35"
          />
        ) : (
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(197,160,89,0.22),transparent_55%),radial-gradient(circle_at_bottom_left,rgba(43,64,84,0.6),transparent_60%)]" />
        )}

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24 sm:py-32 text-center space-y-6">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-gold/40 bg-navy/70 text-gold text-xs tracking-[0.2em] uppercase">
            <Sparkles className="w-3.5 h-3.5" />
            <span>{settings.tagline}</span>
          </div>

          <h1 className="font-display text-4xl sm:text-6xl font-semibold tracking-wide text-white leading-tight">
            {settings.brand_name_en}
            <span className="block font-serif text-2xl sm:text-3xl text-gold font-normal mt-2">
              {settings.brand_name_th}
            </span>
          </h1>

          <p className="max-w-2xl mx-auto text-sm sm:text-base text-white/80 leading-relaxed">
            {settings.slogan}
          </p>

          <div className="flex flex-wrap items-center justify-center gap-4 pt-4">
            <Link
              href="/collection"
              className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-gold text-navy-deep font-semibold text-sm hover:bg-gold-light transition-colors"
            >
              <span>สำรวจ Collection พรีออเดอร์</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/track"
              className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full border border-white/30 text-white text-sm hover:border-gold hover:text-gold transition-colors"
            >
              <span>ติดตามคำสั่งจอง</span>
            </Link>
          </div>
        </div>
      </section>

      {/* Launch / Pickup Banner */}
      <section className="bg-navy text-ivory border-y border-gold/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs sm:text-sm">
          <span className="font-medium text-gold">✦ {settings.pickup_location}</span>
          <span className="text-white/85 text-center">{settings.pickup_schedule_text}</span>
          <span className="text-gold/90">สั่งจองได้ทันทีโดยไม่ต้อง Login</span>
        </div>
      </section>

      {/* Heritage Story */}
      <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20 text-center space-y-4">
        <p className="text-xs font-semibold uppercase tracking-[0.25em] text-gold-dark">
          The Heritage Story
        </p>
        <h2 className="font-display text-3xl sm:text-4xl font-semibold text-navy">
          {settings.story_title}
        </h2>
        <p className="text-navy/75 leading-relaxed text-sm sm:text-base">
          {settings.story_description}
        </p>
      </section>

      {/* Featured Pre-order Pieces */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16">
        <div className="flex items-end justify-between mb-8">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-gold-dark">
              Featured Pre-order Pieces
            </p>
            <h2 className="font-display text-3xl font-semibold text-navy mt-1">
              ชิ้นเด่นประจำคอลเลกชัน
            </h2>
          </div>
          <Link
            href="/collection"
            className="text-xs font-medium text-navy hover:text-gold-dark inline-flex items-center gap-1"
          >
            ดูทั้งหมด <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {displayFeatured.length === 0 ? (
          <div className="rounded-2xl border border-navy/10 bg-white p-12 text-center text-sm text-navy/60">
            ยังไม่มีสินค้าในระบบ — ผู้ดูแลสามารถเพิ่มสินค้าได้ที่หน้า{" "}
            <Link href="/admin" className="underline text-navy font-medium">
              Admin Portal
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
            {displayFeatured.map((product) => {
              const totalStock = (product.variants ?? []).reduce(
                (s, v) => s + Math.max(0, v.quota - v.booked_count),
                0
              );
              return (
                <Link
                  key={product.id}
                  href={`/product/${product.id}`}
                  className="group bg-white rounded-2xl border border-navy/10 overflow-hidden hover:shadow-xl transition-all"
                >
                  <div className="aspect-[4/5] bg-ivory-dark relative overflow-hidden">
                    {product.images?.[0] ? (
                      <img
                        src={product.images[0]}
                        alt={product.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-navy/30 font-display text-xl">
                        KORAT CAT
                      </div>
                    )}
                    <span className="absolute top-3 left-3 px-3 py-1 rounded-full bg-navy/85 text-gold text-[11px] font-medium">
                      {product.category}
                    </span>
                    {!product.is_open || totalStock <= 0 ? (
                      <span className="absolute top-3 right-3 px-3 py-1 rounded-full bg-rose-600 text-white text-[11px] font-medium">
                        ปิดรับจอง
                      </span>
                    ) : null}
                  </div>
                  <div className="p-5 space-y-1.5">
                    <h3 className="font-serif text-lg font-semibold text-navy group-hover:text-gold-dark transition-colors">
                      {product.name}
                    </h3>
                    <div className="flex items-center justify-between pt-1">
                      <span className="text-base font-semibold text-navy">
                        {formatBaht(product.price)}
                      </span>
                      <span className="text-xs text-navy/55">เหลือโควตา {totalStock} ชิ้น</span>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </section>

      {/* Value Props */}
      <section className="bg-white border-t border-navy/10 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="p-6 rounded-2xl bg-ivory border border-navy/10 space-y-2">
            <Award className="w-7 h-7 text-gold-dark" />
            <h3 className="font-serif text-lg font-semibold text-navy">Limited Batch Craft</h3>
            <p className="text-sm text-navy/70 leading-relaxed">
              ตัดเย็บตามลำดับการจองด้วยความประณีต มีโควตาจำกัดต่อรอบเพื่อควบคุมคุณภาพ
            </p>
          </div>
          <div className="p-6 rounded-2xl bg-ivory border border-navy/10 space-y-2">
            <MapPin className="w-7 h-7 text-gold-dark" />
            <h3 className="font-serif text-lg font-semibold text-navy">
              {settings.pickup_location}
            </h3>
            <p className="text-sm text-navy/70 leading-relaxed">
              เลือกรับสินค้าที่หน้าร้านพร้อมสิทธิ์มัดจำ 50% หรือจัดส่งพัสดุถึงบ้านทั่วประเทศ
            </p>
          </div>
          <div className="p-6 rounded-2xl bg-ivory border border-navy/10 space-y-2">
            <ShieldCheck className="w-7 h-7 text-gold-dark" />
            <h3 className="font-serif text-lg font-semibold text-navy">ตรวจสอบสถานะได้ตลอด 24 ชม.</h3>
            <p className="text-sm text-navy/70 leading-relaxed">
              สั่งซื้อได้โดยไม่ต้องสมัครสมาชิก พร้อมรับรหัส Booking Code สำหรับติดตามสถานะและเลขพัสดุ
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
