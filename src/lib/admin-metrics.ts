import type { Booking } from "@/types/database";

export interface DashboardMetrics {
  totalActiveBookings: number;
  pendingSlipCount: number;
  approvedBookingCount: number;
  cashInAmount: number;
  pickupBalanceDue: number;
  totalOrderValue: number;
  totalPieces: number;
  pickupOrderCount: number;
  deliveryOrderCount: number;
}

/**
 * Computes consistent, Single-Source-of-Truth metrics across Dashboard, Reports, and CRM.
 * - Cash In ONLY sums `paid_amount` on bookings with `slip_status === 'approved'` and non-cancelled.
 * - Total Order Value sums `total_amount` on confirmed (`slip_status === 'approved'`) non-cancelled orders.
 * - Pickup Balance Due sums `balance_due` on approved pickup orders not yet completed.
 */
export function computeDashboardMetrics(bookings: Booking[]): DashboardMetrics {
  const active = bookings.filter((b) => b.order_status !== "cancelled");
  const pendingSlip = active.filter((b) => b.slip_status === "pending");
  const approved = active.filter((b) => b.slip_status === "approved");

  const cashInAmount = approved.reduce((sum, b) => sum + Number(b.paid_amount || 0), 0);
  const pickupBalanceDue = approved
    .filter((b) => b.fulfillment_method === "pickup" && b.order_status !== "completed")
    .reduce((sum, b) => sum + Number(b.balance_due || 0), 0);
  const totalOrderValue = approved.reduce((sum, b) => sum + Number(b.total_amount || 0), 0);
  const totalPieces = approved.reduce(
    (sum, b) => sum + (b.items ?? []).reduce((iSum, item) => iSum + item.quantity, 0),
    0
  );

  return {
    totalActiveBookings: active.length,
    pendingSlipCount: pendingSlip.length,
    approvedBookingCount: approved.length,
    cashInAmount,
    pickupBalanceDue,
    totalOrderValue,
    totalPieces,
    pickupOrderCount: active.filter((b) => b.fulfillment_method === "pickup").length,
    deliveryOrderCount: active.filter((b) => b.fulfillment_method === "delivery").length,
  };
}

export interface ProductionRow {
  key: string;
  productId: string;
  productName: string;
  category: string;
  colorName: string;
  colorHex: string;
  size: string;
  quantityToSew: number;
}

/**
 * Aggregates ONLY confirmed orders currently needing production/fulfillment
 * (slip_status === 'approved' AND order_status in ['slip_approved', 'in_production']).
 * Unverified slips, cancelled orders, and completed/shipped orders are excluded.
 */
export function computeProductionSummary(
  bookings: Booking[],
  includeReadyForPickup = false
): ProductionRow[] {
  const targetStatuses = new Set(
    includeReadyForPickup
      ? ["slip_approved", "in_production", "ready_for_pickup"]
      : ["slip_approved", "in_production"]
  );

  const map = new Map<string, ProductionRow>();

  for (const b of bookings) {
    if (b.slip_status !== "approved" || !targetStatuses.has(b.order_status)) {
      continue;
    }
    for (const item of b.items ?? []) {
      const key = `${item.product_id ?? item.product_name}__${item.color_name}__${item.size}`;
      const existing = map.get(key);
      if (existing) {
        existing.quantityToSew += item.quantity;
      } else {
        map.set(key, {
          key,
          productId: item.product_id ?? item.product_name,
          productName: item.product_name,
          category: item.category || "-",
          colorName: item.color_name,
          colorHex: item.color_hex || "#1E2E3E",
          size: item.size,
          quantityToSew: item.quantity,
        });
      }
    }
  }

  return Array.from(map.values()).sort((a, b) =>
    `${a.productName}-${a.colorName}-${a.size}`.localeCompare(
      `${b.productName}-${b.colorName}-${b.size}`,
      "th"
    )
  );
}

export interface CustomerRecord {
  phone: string;
  latestName: string;
  latestEmail: string;
  latestAddress: string;
  usesPickup: boolean;
  usesDelivery: boolean;
  orderCount: number;
  confirmedSpend: number;
  latestBookingAt: string;
  bookings: Booking[];
}

export function computeCustomerRecords(bookings: Booking[]): CustomerRecord[] {
  const map = new Map<string, CustomerRecord>();

  // Sort newest first so latestName/email/address reflect most recent booking
  const sorted = [...bookings].sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  );

  for (const b of sorted) {
    const phone = b.customer_phone;
    const addr =
      b.fulfillment_method === "delivery"
        ? [b.shipping_address, b.shipping_subdistrict, b.shipping_district, b.shipping_province, b.shipping_postal_code]
            .filter(Boolean)
            .join(" ")
        : "รับที่หน้าร้าน";

    const existing = map.get(phone);
    const spend =
      b.order_status !== "cancelled" && b.slip_status === "approved"
        ? Number(b.total_amount || 0)
        : 0;

    if (!existing) {
      map.set(phone, {
        phone,
        latestName: b.customer_name,
        latestEmail: b.customer_email,
        latestAddress: addr,
        usesPickup: b.fulfillment_method === "pickup",
        usesDelivery: b.fulfillment_method === "delivery",
        orderCount: b.order_status === "cancelled" ? 0 : 1,
        confirmedSpend: spend,
        latestBookingAt: b.created_at,
        bookings: [b],
      });
    } else {
      if (b.fulfillment_method === "pickup") existing.usesPickup = true;
      if (b.fulfillment_method === "delivery") existing.usesDelivery = true;
      if (b.order_status !== "cancelled") existing.orderCount += 1;
      existing.confirmedSpend += spend;
      existing.bookings.push(b);
    }
  }

  return Array.from(map.values());
}
