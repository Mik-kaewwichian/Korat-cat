export type ProductCategory =
  | "Outerwear"
  | "Dresses"
  | "Tops"
  | "Bottoms"
  | "Accessories";

export interface SizeChartRow {
  size: string;
  chest?: string;
  waist?: string;
  hip?: string;
  length?: string;
  shoulder?: string;
}

export interface ProductVariant {
  id: string;
  product_id: string;
  color_name: string;
  color_hex: string;
  size: string;
  quota: number;
  booked_count: number;
}

export interface Product {
  id: string;
  name: string;
  category: ProductCategory;
  description: string;
  price: number;
  images: string[];
  size_chart: SizeChartRow[];
  display_order: number;
  is_featured: boolean;
  is_open: boolean;
  allow_deposit: boolean;
  preorder_note: string;
  created_at: string;
  updated_at: string;
  variants?: ProductVariant[];
}

export interface StoreSettings {
  id: number;
  brand_name_en: string;
  brand_name_th: string;
  slogan: string;
  tagline: string;
  story_title: string;
  story_description: string;
  logo_url: string;
  hero_video_url: string;
  bank_name: string;
  bank_account_number: string;
  bank_account_name: string;
  promptpay_id: string;
  allow_pickup_deposit: boolean;
  pickup_location: string;
  pickup_schedule_text: string;
  pickup_instructions: string;
  shipping_fee: number;
  phone: string;
  email: string;
  address: string;
  line_url: string;
  facebook_url: string;
  instagram_url: string;
  tiktok_url: string;
  updated_at: string;
}

export type FulfillmentMethod = "pickup" | "delivery";
export type PaymentPlan = "deposit_50" | "full_100";
export type SlipStatus = "pending" | "approved" | "rejected";
export type OrderStatus =
  | "pending_slip"
  | "slip_approved"
  | "in_production"
  | "ready_for_pickup"
  | "shipped"
  | "completed"
  | "cancelled";

export interface BookingItem {
  id: string;
  booking_id: string;
  product_id: string | null;
  variant_id: string | null;
  product_name: string;
  category: string;
  color_name: string;
  color_hex: string;
  size: string;
  unit_price: number;
  quantity: number;
  line_total: number;
}

export interface Booking {
  id: string;
  booking_code: string;
  customer_name: string;
  customer_phone: string;
  customer_email: string;
  fulfillment_method: FulfillmentMethod;
  shipping_address: string;
  shipping_postal_code: string;
  shipping_province: string;
  shipping_district: string;
  shipping_subdistrict: string;
  payment_plan: PaymentPlan;
  subtotal_amount: number;
  shipping_fee: number;
  total_amount: number;
  payable_amount: number;
  paid_amount: number;
  balance_due: number;
  slip_path: string;
  slip_status: SlipStatus;
  slip_verified_at: string | null;
  slip_verified_by: string | null;
  slip_reject_reason: string;
  order_status: OrderStatus;
  pickup_date_note: string;
  courier_name: string;
  tracking_number: string;
  customer_note: string;
  admin_note: string;
  created_at: string;
  updated_at: string;
  items?: BookingItem[];
}

export interface AdminUser {
  user_id: string;
  email: string;
  display_name: string;
  role: "admin" | "super_admin";
  created_at: string;
}

export interface CartItem {
  variantId: string;
  productId: string;
  productName: string;
  category: ProductCategory;
  image: string;
  colorName: string;
  colorHex: string;
  size: string;
  unitPrice: number;
  quantity: number;
  maxAvailable: number;
  allowDeposit: boolean;
}
