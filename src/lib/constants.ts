import type { OrderStatus, ProductCategory, SlipStatus, StoreSettings } from "@/types/database";

export const PRODUCT_CATEGORIES: ProductCategory[] = [
  "Outerwear",
  "Dresses",
  "Tops",
  "Bottoms",
  "Accessories",
];

export const ORDER_STATUS_META: Record<
  OrderStatus,
  { label: string; colorClass: string; step: number }
> = {
  pending_slip: {
    label: "รอตรวจสอบสลิป",
    colorClass: "bg-amber-50 text-amber-800 border-amber-200",
    step: 1,
  },
  slip_approved: {
    label: "ยืนยันการจองแล้ว",
    colorClass: "bg-emerald-50 text-emerald-800 border-emerald-200",
    step: 2,
  },
  in_production: {
    label: "กำลังตัดเย็บ",
    colorClass: "bg-sky-50 text-sky-800 border-sky-200",
    step: 3,
  },
  ready_for_pickup: {
    label: "พร้อมรับที่สาขา",
    colorClass: "bg-indigo-50 text-indigo-800 border-indigo-200",
    step: 4,
  },
  shipped: {
    label: "จัดส่งพัสดุแล้ว",
    colorClass: "bg-blue-50 text-blue-800 border-blue-200",
    step: 4,
  },
  completed: {
    label: "เสร็จสมบูรณ์",
    colorClass: "bg-slate-100 text-slate-800 border-slate-300",
    step: 5,
  },
  cancelled: {
    label: "ยกเลิกคำสั่งจอง",
    colorClass: "bg-rose-50 text-rose-700 border-rose-200",
    step: 0,
  },
};

export const SLIP_STATUS_META: Record<
  SlipStatus,
  { label: string; colorClass: string }
> = {
  pending: {
    label: "รอตรวจสอบ",
    colorClass: "bg-amber-50 text-amber-800 border-amber-200",
  },
  approved: {
    label: "อนุมัติแล้ว",
    colorClass: "bg-emerald-50 text-emerald-800 border-emerald-200",
  },
  rejected: {
    label: "ปฏิเสธสลิป",
    colorClass: "bg-rose-50 text-rose-700 border-rose-200",
  },
};

export const DEFAULT_STORE_SETTINGS: StoreSettings = {
  id: 1,
  brand_name_en: "KORAT CAT",
  brand_name_th: "แมว โคราช",
  slogan: "The Silver-Blue Heritage Silk Collection",
  tagline: "Limited Batch Pre-order — Crafted with Korat Pride",
  story_title: "Born from Elegance & Fortune",
  story_description:
    "แรงบันดาลใจจากแมวมาเลศหรือแมวโคราช ขนสีเงินอมฟ้าและดวงตาสีเขียวมรกต ผสานงานตัดเย็บผ้าไหมและซิลูเอตสมัยใหม่อย่างประณีต",
  logo_url: "",
  hero_video_url: "",
  bank_name: "ธนาคารกสิกรไทย (KBANK)",
  bank_account_number: "089-2-87654-1",
  bank_account_name: "บจก. แมว โคราช แฟชั่น (KORAT CAT CO., LTD.)",
  promptpay_id: "0892876541",
  allow_pickup_deposit: true,
  pickup_location: "หน้าลานย่าโม นครราชสีมา",
  pickup_schedule_text: "เปิดตัว 11.11 (11 พฤศจิกายน 2569) เวลา 10:00 - 20:00 น.",
  pickup_instructions: "แสดงรหัสคำสั่งจอง (Booking Code) และเบอร์โทรศัพท์ที่หน้าร้านเพื่อรับสินค้า",
  shipping_fee: 0,
  phone: "089-287-6541",
  email: "contact@koratcat.com",
  address: "ถ.ราชดำเนิน ต.ในเมือง อ.เมือง จ.นครราชสีมา 30000",
  line_url: "",
  facebook_url: "",
  instagram_url: "",
  tiktok_url: "",
  updated_at: new Date().toISOString(),
};

export function formatBaht(amount: number): string {
  return `฿${Number(amount || 0).toLocaleString("th-TH")}`;
}

export function normalizePhone(phone: string): string {
  return phone.replace(/[^0-9]/g, "");
}

export function formatThaiDateTime(iso: string): string {
  try {
    return new Date(iso).toLocaleString("th-TH", {
      timeZone: "Asia/Bangkok",
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return iso;
  }
}
