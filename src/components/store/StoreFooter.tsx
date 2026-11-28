import Link from "next/link";
import type { StoreSettings } from "@/types/database";

export function StoreFooter({ settings }: { settings: StoreSettings }) {
  const socials = [
    { label: "LINE OA", url: settings.line_url },
    { label: "Facebook", url: settings.facebook_url },
    { label: "Instagram", url: settings.instagram_url },
    { label: "TikTok", url: settings.tiktok_url },
  ].filter((s) => Boolean(s.url?.trim()));

  return (
    <footer className="bg-navy-deep text-white/85 mt-auto no-print">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 grid grid-cols-1 md:grid-cols-3 gap-10">
        <div className="space-y-3">
          <div className="font-display text-2xl font-semibold tracking-wider text-white">
            {settings.brand_name_en}
          </div>
          <div className="text-xs text-gold font-serif">{settings.brand_name_th}</div>
          <p className="text-sm text-white/70 leading-relaxed">{settings.story_description}</p>
          <p className="text-xs text-gold/90 pt-1">✦ {settings.tagline}</p>
        </div>

        <div className="space-y-3">
          <h3 className="text-xs font-semibold uppercase tracking-[0.2em] text-gold">
            Navigation
          </h3>
          <ul className="space-y-2 text-sm text-white/75">
            <li>
              <Link href="/" className="hover:text-gold transition-colors">
                หน้าหลัก (Home)
              </Link>
            </li>
            <li>
              <Link href="/collection" className="hover:text-gold transition-colors">
                คอลเลกชันพรีออเดอร์ (Collection)
              </Link>
            </li>
            <li>
              <Link href="/checkout" className="hover:text-gold transition-colors">
                ตะกร้าและชำระเงิน (Checkout)
              </Link>
            </li>
            <li>
              <Link href="/track" className="hover:text-gold transition-colors">
                ติดตามคำสั่งจอง (Track Order)
              </Link>
            </li>
          </ul>
        </div>

        <div className="space-y-3">
          <h3 className="text-xs font-semibold uppercase tracking-[0.2em] text-gold">
            Store & Contact
          </h3>
          <div className="text-sm text-white/75 space-y-1.5">
            <p className="font-medium text-white">{settings.pickup_location}</p>
            <p className="text-xs text-white/65">{settings.address}</p>
            <p className="text-xs text-gold/90">{settings.pickup_schedule_text}</p>
            <p className="pt-1">
              โทร:{" "}
              <a href={`tel:${settings.phone}`} className="hover:text-gold underline">
                {settings.phone}
              </a>
            </p>
            <p>
              อีเมล:{" "}
              <a href={`mailto:${settings.email}`} className="hover:text-gold underline">
                {settings.email}
              </a>
            </p>
          </div>

          {socials.length > 0 && (
            <div className="flex flex-wrap gap-2 pt-2">
              {socials.map((s) => (
                <a
                  key={s.label}
                  href={s.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-1 rounded-full border border-white/20 text-xs hover:border-gold hover:text-gold transition-colors"
                >
                  {s.label}
                </a>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-white/55">
          <span>
            © {new Date().getFullYear()} {settings.brand_name_en} ({settings.brand_name_th}). All rights reserved.
          </span>
          <Link href="/admin" className="hover:text-gold transition-colors">
            เข้าสู่ระบบผู้ดูแล (Admin Portal)
          </Link>
        </div>
      </div>
    </footer>
  );
}
