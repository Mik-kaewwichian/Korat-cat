"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Copy,
  Download,
  Loader2,
  MapPin,
  Minus,
  Plus,
  QrCode,
  ShoppingBag,
  Trash2,
  Truck,
  Upload,
} from "lucide-react";
import { useCart } from "./CartProvider";
import { formatBaht } from "@/lib/constants";
import type { FulfillmentMethod, PaymentPlan, StoreSettings } from "@/types/database";

interface BookingConfirmation {
  booking_code: string;
  total_amount: number;
  payable_amount: number;
  balance_due: number;
  payment_plan: PaymentPlan;
}

export function CheckoutClient({ settings }: { settings: StoreSettings }) {
  const { items, subtotal, updateQuantity, removeItem, clearCart } = useCart();

  const [fulfillment, setFulfillment] = useState<FulfillmentMethod>("pickup");
  const [paymentPlan, setPaymentPlan] = useState<PaymentPlan>("deposit_50");
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [shippingAddress, setShippingAddress] = useState("");
  const [shippingPostalCode, setShippingPostalCode] = useState("");
  const [shippingProvince, setShippingProvince] = useState("");
  const [shippingDistrict, setShippingDistrict] = useState("");
  const [shippingSubdistrict, setShippingSubdistrict] = useState("");
  const [customerNote, setCustomerNote] = useState("");

  const [slipFile, setSlipFile] = useState<File | null>(null);
  const [slipPreview, setSlipPreview] = useState<string>("");
  const [qrDataUrl, setQrDataUrl] = useState<string>("");
  const [qrLoading, setQrLoading] = useState(false);
  const [qrError, setQrError] = useState("");

  const [copiedField, setCopiedField] = useState<string>("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [confirmation, setConfirmation] = useState<BookingConfirmation | null>(null);

  const canDeposit = useMemo(
    () =>
      fulfillment === "pickup" &&
      settings.allow_pickup_deposit &&
      items.length > 0 &&
      items.every((i) => i.allowDeposit),
    [fulfillment, settings.allow_pickup_deposit, items]
  );

  const effectivePlan: PaymentPlan = canDeposit ? paymentPlan : "full_100";
  const shippingFee = fulfillment === "delivery" ? Number(settings.shipping_fee || 0) : 0;
  const totalAmount = subtotal + shippingFee;
  const payableAmount =
    effectivePlan === "deposit_50" ? Math.ceil(totalAmount / 2) : totalAmount;
  const balanceDue = Math.max(0, totalAmount - payableAmount);

  useEffect(() => {
    if (payableAmount <= 0) {
      setQrDataUrl("");
      return;
    }

    let cancelled = false;
    setQrLoading(true);
    setQrError("");

    fetch(`/api/promptpay-qr?amount=${payableAmount}`)
      .then(async (res) => {
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || "ไม่สามารถสร้าง QR Code ได้");
        if (!cancelled) setQrDataUrl(json.dataUrl);
      })
      .catch((err) => {
        if (!cancelled) setQrError(err instanceof Error ? err.message : "QR Error");
      })
      .finally(() => {
        if (!cancelled) setQrLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [payableAmount]);

  const handleSlipSelect = (file: File | null) => {
    setSlipFile(file);
    if (!file) {
      setSlipPreview("");
      return;
    }
    const url = URL.createObjectURL(file);
    setSlipPreview(url);
  };

  const handleCopy = async (label: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(label);
      setTimeout(() => setCopiedField(""), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");

    if (items.length === 0) {
      setErrorMsg("ตะกร้าสินค้าว่างเปล่า");
      return;
    }
    if (!slipFile) {
      setErrorMsg("กรุณาแนบสลิปโอนเงินก่อนยืนยันคำสั่งจอง");
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        customerName,
        customerPhone,
        customerEmail,
        fulfillmentMethod: fulfillment,
        shippingAddress,
        shippingPostalCode,
        shippingProvince,
        shippingDistrict,
        shippingSubdistrict,
        paymentPlan: effectivePlan,
        customerNote,
        items: items.map((i) => ({
          variant_id: i.variantId,
          quantity: i.quantity,
        })),
      };

      const formData = new FormData();
      formData.append("payload", JSON.stringify(payload));
      formData.append("slipFile", slipFile);

      const res = await fetch("/api/bookings", {
        method: "POST",
        body: formData,
      });
      const json = await res.json();

      if (!res.ok) {
        setErrorMsg(json.error || "ไม่สามารถบันทึกคำสั่งจองได้");
        return;
      }

      clearCart();
      setConfirmation(json as BookingConfirmation);
    } catch {
      setErrorMsg("เกิดข้อผิดพลาดในการเชื่อมต่อ กรุณาลองใหม่อีกครั้ง");
    } finally {
      setSubmitting(false);
    }
  };

  if (confirmation) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16">
        <div className="bg-white rounded-3xl border border-gold/40 p-8 sm:p-10 text-center space-y-6 shadow-lg">
          <div className="w-16 h-16 rounded-full bg-emerald-50 text-emerald-600 mx-auto flex items-center justify-center">
            <CheckCircle2 className="w-9 h-9" />
          </div>

          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-dark">
              Pre-order Received
            </p>
            <h1 className="font-display text-3xl font-semibold text-navy">
              ส่งคำสั่งจองเรียบร้อยแล้ว
            </h1>
            <p className="text-sm text-navy/70">
              กรุณาบันทึกรหัสคำสั่งจองด้านล่างไว้ เพื่อใช้ร่วมกับเบอร์โทรศัพท์สำหรับตรวจสอบสถานะและรับสินค้า
            </p>
          </div>

          <div className="rounded-2xl bg-navy text-white p-6 space-y-2">
            <div className="text-xs text-gold uppercase tracking-widest">Booking Code</div>
            <div className="text-2xl sm:text-3xl font-mono font-bold tracking-wider">
              {confirmation.booking_code}
            </div>
            <button
              type="button"
              onClick={() => handleCopy("code", confirmation.booking_code)}
              className="inline-flex items-center gap-1.5 text-xs text-gold hover:underline pt-1"
            >
              <Copy className="w-3.5 h-3.5" />
              <span>{copiedField === "code" ? "คัดลอกรหัสแล้ว!" : "คัดลอกรหัสคำสั่งจอง"}</span>
            </button>
          </div>

          <div className="rounded-xl bg-ivory p-4 text-sm space-y-1.5 text-left">
            <div className="flex justify-between">
              <span className="text-navy/65">ยอดรวมทั้งสิ้น:</span>
              <span className="font-semibold text-navy">{formatBaht(confirmation.total_amount)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-navy/65">ยอดโอนรอบนี้ (รอตรวจสลิป):</span>
              <span className="font-semibold text-emerald-700">
                {formatBaht(confirmation.payable_amount)}
              </span>
            </div>
            {confirmation.balance_due > 0 && (
              <div className="flex justify-between">
                <span className="text-navy/65">ยอดคงเหลือชำระวันรับหน้าร้าน:</span>
                <span className="font-semibold text-amber-700">
                  {formatBaht(confirmation.balance_due)}
                </span>
              </div>
            )}
          </div>

          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <Link
              href={`/track?code=${encodeURIComponent(confirmation.booking_code)}`}
              className="flex-1 py-3.5 px-6 rounded-full bg-navy text-gold font-semibold text-sm hover:bg-navy-light transition-colors"
            >
              เช็กสถานะคำสั่งจอง
            </Link>
            <Link
              href="/collection"
              className="flex-1 py-3.5 px-6 rounded-full border border-navy/20 text-navy font-medium text-sm hover:bg-ivory"
            >
              กลับหน้าสินค้า
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-5">
        <div className="w-16 h-16 rounded-full bg-white border border-navy/10 mx-auto flex items-center justify-center">
          <ShoppingBag className="w-7 h-7 text-navy/35" />
        </div>
        <h1 className="font-display text-3xl font-semibold text-navy">ตะกร้าสินค้าของคุณยังว่างอยู่</h1>
        <p className="text-sm text-navy/65">
          เลือกสินค้าที่ต้องการจากหน้า Collection แล้วกลับมาชำระเงินโดยไม่ต้อง Login
        </p>
        <Link
          href="/collection"
          className="inline-block px-7 py-3 rounded-full bg-navy text-gold text-sm font-semibold hover:bg-navy-light"
        >
          ไปเลือกดูสินค้า
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.22em] text-gold-dark">
          Guest Pre-order Checkout
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-navy mt-1">
          สรุปคำสั่งจองและชำระเงิน
        </h1>
        <p className="text-sm text-navy/65 mt-1">
          สั่งจองได้ทันทีโดยไม่ต้องสมัครสมาชิก ระบบจะสร้าง PromptPay QR Code ตามยอดสุทธิให้อัตโนมัติ
        </p>
      </div>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Form */}
        <div className="lg:col-span-7 space-y-6">
          {/* Step 1: Fulfillment */}
          <section className="bg-white rounded-2xl border border-navy/10 p-6 space-y-4">
            <h2 className="font-serif text-lg font-semibold text-navy">
              1. เลือกวิธีรับสินค้า
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setFulfillment("pickup")}
                className={`p-4 rounded-xl border-2 text-left transition-all space-y-1 ${
                  fulfillment === "pickup"
                    ? "border-navy bg-ivory"
                    : "border-navy/10 hover:border-navy/30"
                }`}
              >
                <div className="flex items-center gap-2 font-semibold text-sm text-navy">
                  <MapPin className="w-4 h-4 text-gold-dark" />
                  <span>รับที่สาขา ({settings.pickup_location})</span>
                </div>
                <p className="text-xs text-navy/65">
                  {settings.allow_pickup_deposit
                    ? "สามารถเลือกมัดจำ 50% หรือจ่ายเต็ม 100% ได้"
                    : "ชำระเต็มจำนวน 100%"}
                </p>
              </button>

              <button
                type="button"
                onClick={() => setFulfillment("delivery")}
                className={`p-4 rounded-xl border-2 text-left transition-all space-y-1 ${
                  fulfillment === "delivery"
                    ? "border-navy bg-ivory"
                    : "border-navy/10 hover:border-navy/30"
                }`}
              >
                <div className="flex items-center gap-2 font-semibold text-sm text-navy">
                  <Truck className="w-4 h-4 text-gold-dark" />
                  <span>จัดส่งพัสดุถึงบ้าน</span>
                </div>
                <p className="text-xs text-navy/65">
                  {settings.shipping_fee > 0
                    ? `ค่าจัดส่ง ${formatBaht(settings.shipping_fee)} • ชำระเต็ม 100%`
                    : "ส่งฟรีทั่วประเทศ • ชำระเต็มจำนวน 100%"}
                </p>
              </button>
            </div>

            {fulfillment === "pickup" && canDeposit && (
              <div className="pt-2 space-y-2">
                <div className="text-xs font-medium text-navy/75">เลือกแผนการชำระเงิน</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label
                    className={`flex items-center justify-between p-3.5 rounded-xl border cursor-pointer ${
                      paymentPlan === "deposit_50"
                        ? "border-gold bg-amber-50/50"
                        : "border-navy/15"
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <input
                        type="radio"
                        name="plan"
                        checked={paymentPlan === "deposit_50"}
                        onChange={() => setPaymentPlan("deposit_50")}
                      />
                      <div>
                        <div className="text-xs font-semibold text-navy">มัดจำ 50% วันนี้</div>
                        <div className="text-[11px] text-navy/60">
                          ที่เหลือชำระหน้าร้านวันรับสินค้า
                        </div>
                      </div>
                    </div>
                  </label>

                  <label
                    className={`flex items-center justify-between p-3.5 rounded-xl border cursor-pointer ${
                      paymentPlan === "full_100"
                        ? "border-gold bg-amber-50/50"
                        : "border-navy/15"
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <input
                        type="radio"
                        name="plan"
                        checked={paymentPlan === "full_100"}
                        onChange={() => setPaymentPlan("full_100")}
                      />
                      <div>
                        <div className="text-xs font-semibold text-navy">ชำระเต็มจำนวน 100%</div>
                        <div className="text-[11px] text-navy/60">รับสินค้าได้ทันทีเมื่อพร้อม</div>
                      </div>
                    </div>
                  </label>
                </div>
              </div>
            )}
          </section>

          {/* Step 2: Customer Details */}
          <section className="bg-white rounded-2xl border border-navy/10 p-6 space-y-4">
            <h2 className="font-serif text-lg font-semibold text-navy">
              2. ข้อมูลผู้สั่งจอง
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-navy/75 mb-1">
                  ชื่อ-นามสกุล <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="เช่น สมหญิง ใจดี"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-navy/20 text-sm focus:outline-none focus:border-gold"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-navy/75 mb-1">
                  เบอร์โทรศัพท์ (ใช้เช็กสถานะออเดอร์) <span className="text-rose-500">*</span>
                </label>
                <input
                  type="tel"
                  required
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="0891234567"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-navy/20 text-sm focus:outline-none focus:border-gold"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-navy/75 mb-1">
                อีเมลหรือ LINE ID (ไม่บังคับ)
              </label>
              <input
                type="email"
                value={customerEmail}
                onChange={(e) => setCustomerEmail(e.target.value)}
                placeholder="name@example.com"
                className="w-full px-3.5 py-2.5 rounded-xl border border-navy/20 text-sm focus:outline-none focus:border-gold"
              />
            </div>

            {fulfillment === "delivery" && (
              <div className="pt-3 border-t border-navy/10 space-y-3">
                <h3 className="text-sm font-semibold text-navy">ที่อยู่จัดส่งพัสดุ</h3>
                <div>
                  <label className="block text-xs font-medium text-navy/75 mb-1">
                    บ้านเลขที่ / ซอย / ถนน <span className="text-rose-500">*</span>
                  </label>
                  <textarea
                    rows={2}
                    required
                    value={shippingAddress}
                    onChange={(e) => setShippingAddress(e.target.value)}
                    placeholder="บ้านเลขที่ หมู่บ้าน ซอย ถนน"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-navy/20 text-sm focus:outline-none focus:border-gold"
                  />
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-navy/75 mb-1">
                      แขวง/ตำบล
                    </label>
                    <input
                      type="text"
                      value={shippingSubdistrict}
                      onChange={(e) => setShippingSubdistrict(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-navy/20 text-sm focus:outline-none focus:border-gold"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-navy/75 mb-1">
                      เขต/อำเภอ
                    </label>
                    <input
                      type="text"
                      value={shippingDistrict}
                      onChange={(e) => setShippingDistrict(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-navy/20 text-sm focus:outline-none focus:border-gold"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-navy/75 mb-1">
                      จังหวัด <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={shippingProvince}
                      onChange={(e) => setShippingProvince(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-navy/20 text-sm focus:outline-none focus:border-gold"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-navy/75 mb-1">
                      รหัสไปรษณีย์ <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={5}
                      value={shippingPostalCode}
                      onChange={(e) => setShippingPostalCode(e.target.value)}
                      placeholder="30000"
                      className="w-full px-3 py-2 rounded-xl border border-navy/20 text-sm focus:outline-none focus:border-gold"
                    />
                  </div>
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-navy/75 mb-1">
                หมายเหตุเพิ่มเติมถึงร้าน (ถ้ามี)
              </label>
              <input
                type="text"
                value={customerNote}
                onChange={(e) => setCustomerNote(e.target.value)}
                placeholder="เช่น ต้องการรับช่วงบ่าย หรือระบุขนาดพิเศษ"
                className="w-full px-3.5 py-2.5 rounded-xl border border-navy/20 text-sm focus:outline-none focus:border-gold"
              />
            </div>
          </section>

          {/* Step 3: Dynamic PromptPay QR + Slip Upload */}
          <section className="bg-white rounded-2xl border border-navy/10 p-6 space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-lg font-semibold text-navy">
                3. สแกน PromptPay QR และแนบสลิป
              </h2>
              <span className="px-3 py-1 rounded-full bg-navy text-gold text-xs font-semibold">
                ยอดโอน {formatBaht(payableAmount)}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center bg-ivory p-5 rounded-2xl border border-gold/30">
              <div className="flex flex-col items-center space-y-3">
                <div className="bg-white p-3 rounded-2xl border border-navy/10 shadow-sm w-52 h-52 flex items-center justify-center">
                  {qrLoading ? (
                    <Loader2 className="w-7 h-7 animate-spin text-navy/50" />
                  ) : qrDataUrl ? (
                    <img
                      src={qrDataUrl}
                      alt="PromptPay QR Code"
                      className="w-full h-full object-contain"
                    />
                  ) : (
                    <div className="text-center text-xs text-rose-600 px-2">
                      <QrCode className="w-8 h-8 mx-auto mb-1 opacity-40" />
                      {qrError || "ไม่สามารถสร้าง QR ได้"}
                    </div>
                  )}
                </div>

                {qrDataUrl && (
                  <a
                    href={qrDataUrl}
                    download={`koratcat-promptpay-${payableAmount}.png`}
                    className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-white border border-navy/15 text-xs font-medium text-navy hover:border-gold"
                  >
                    <Download className="w-3.5 h-3.5 text-gold-dark" />
                    <span>บันทึกรูป QR Code</span>
                  </a>
                )}
              </div>

              <div className="space-y-3 text-sm">
                <div className="text-xs font-semibold uppercase tracking-wider text-gold-dark">
                  ช่องทางโอนเงิน
                </div>
                <div>
                  <div className="font-semibold text-navy">{settings.bank_name}</div>
                  <div className="text-xs text-navy/70">{settings.bank_account_name}</div>
                </div>

                <div className="flex items-center justify-between bg-white px-3 py-2 rounded-xl border border-navy/10">
                  <div>
                    <div className="text-[11px] text-navy/55">เลขบัญชีธนาคาร</div>
                    <div className="font-mono font-semibold text-navy">
                      {settings.bank_account_number}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopy("bank", settings.bank_account_number)}
                    className="text-xs text-gold-dark hover:underline inline-flex items-center gap-1"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>{copiedField === "bank" ? "คัดลอกแล้ว" : "คัดลอก"}</span>
                  </button>
                </div>

                <div className="flex items-center justify-between bg-white px-3 py-2 rounded-xl border border-navy/10">
                  <div>
                    <div className="text-[11px] text-navy/55">PromptPay</div>
                    <div className="font-mono font-semibold text-navy">{settings.promptpay_id}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopy("pp", settings.promptpay_id)}
                    className="text-xs text-gold-dark hover:underline inline-flex items-center gap-1"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>{copiedField === "pp" ? "คัดลอกแล้ว" : "คัดลอก"}</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Slip Upload */}
            <div className="space-y-3">
              <label className="block text-xs font-medium text-navy/75">
                อัปโหลดสลิปโอนเงิน (JPG, PNG, WEBP ไม่เกิน 5MB) <span className="text-rose-500">*</span>
              </label>

              <label className="flex flex-col items-center justify-center border-2 border-dashed border-navy/25 rounded-2xl p-6 cursor-pointer hover:border-gold hover:bg-ivory/40 transition-colors">
                <Upload className="w-7 h-7 text-gold-dark mb-2" />
                <span className="text-sm font-medium text-navy">
                  {slipFile ? slipFile.name : "คลิกเพื่อเลือกรูปสลิปโอนเงิน"}
                </span>
                <span className="text-xs text-navy/55 mt-1">
                  เจ้าหน้าที่จะตรวจสอบสลิปในหน้าคำสั่งจองและยืนยันสถานะให้ทันที
                </span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={(e) => handleSlipSelect(e.target.files?.[0] ?? null)}
                />
              </label>

              {slipPreview && (
                <div className="flex items-center gap-4 p-3 rounded-xl bg-ivory border border-navy/10">
                  <img
                    src={slipPreview}
                    alt="ตัวอย่างสลิป"
                    className="w-20 h-24 object-cover rounded-lg border border-navy/10"
                  />
                  <div className="text-xs text-navy/75 space-y-1">
                    <div className="font-semibold text-emerald-700">แนบไฟล์สลิปแล้ว</div>
                    <button
                      type="button"
                      onClick={() => handleSlipSelect(null)}
                      className="text-rose-600 hover:underline"
                    >
                      เปลี่ยนรูปสลิป
                    </button>
                  </div>
                </div>
              )}
            </div>
          </section>
        </div>

        {/* Right: Cart Summary */}
        <aside className="lg:col-span-5 bg-white rounded-2xl border border-navy/10 p-6 space-y-5 lg:sticky lg:top-24">
          <h2 className="font-serif text-lg font-semibold text-navy">
            รายการสินค้าในตะกร้า ({items.reduce((s, i) => s + i.quantity, 0)} ชิ้น)
          </h2>

          <div className="space-y-3 max-h-[340px] overflow-y-auto pr-1">
            {items.map((item) => (
              <div
                key={item.variantId}
                className="flex gap-3 p-3 rounded-xl bg-ivory/50 border border-navy/10"
              >
                <div className="w-16 h-20 rounded-lg overflow-hidden bg-ivory-dark shrink-0">
                  {item.image ? (
                    <img
                      src={item.image}
                      alt={item.productName}
                      className="w-full h-full object-cover"
                    />
                  ) : null}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex justify-between gap-2">
                    <div className="text-sm font-medium text-navy truncate">{item.productName}</div>
                    <button
                      type="button"
                      onClick={() => removeItem(item.variantId)}
                      className="text-navy/40 hover:text-rose-600"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="text-xs text-navy/60 mt-0.5">
                    {item.colorName} • ไซส์ {item.size}
                  </div>
                  <div className="flex items-center justify-between mt-2">
                    <div className="inline-flex items-center border border-navy/15 rounded-full bg-white">
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.variantId, item.quantity - 1)}
                        className="p-1 text-navy"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="px-2 text-xs font-medium">{item.quantity}</span>
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.variantId, item.quantity + 1)}
                        disabled={item.quantity >= item.maxAvailable}
                        className="p-1 text-navy disabled:opacity-30"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>
                    <div className="text-sm font-semibold text-navy">
                      {formatBaht(item.unitPrice * item.quantity)}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="border-t border-navy/10 pt-4 space-y-2 text-sm">
            <div className="flex justify-between text-navy/70">
              <span>ค่าสินค้า</span>
              <span>{formatBaht(subtotal)}</span>
            </div>
            <div className="flex justify-between text-navy/70">
              <span>ค่าจัดส่ง</span>
              <span>{shippingFee > 0 ? formatBaht(shippingFee) : "ฟรี"}</span>
            </div>
            <div className="flex justify-between font-semibold text-navy pt-1 border-t border-navy/10">
              <span>ยอดรวมทั้งสิ้น</span>
              <span>{formatBaht(totalAmount)}</span>
            </div>
            <div className="flex justify-between items-center text-base font-bold text-navy bg-ivory p-3 rounded-xl border border-gold/40">
              <span>
                {effectivePlan === "deposit_50" ? "ยอดโอนมัดจำ 50% วันนี้" : "ยอดที่ต้องโอนวันนี้"}
              </span>
              <span className="text-lg text-gold-dark">{formatBaht(payableAmount)}</span>
            </div>
            {balanceDue > 0 && (
              <div className="flex justify-between text-xs text-amber-700 px-1">
                <span>ยอดค้างชำระวันรับสินค้าที่สาขา</span>
                <span>{formatBaht(balanceDue)}</span>
              </div>
            )}
          </div>

          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700">
              {errorMsg}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting || !slipFile}
            className="w-full py-3.5 rounded-full bg-navy text-gold font-semibold text-sm hover:bg-navy-light transition-colors disabled:opacity-45 disabled:cursor-not-allowed inline-flex items-center justify-center gap-2"
          >
            {submitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>กำลังส่งคำสั่งจอง...</span>
              </>
            ) : !slipFile ? (
              <span>กรุณาแนบสลิปโอนเงินเพื่อยืนยันการสั่งจอง</span>
            ) : (
              <span>ยืนยันคำสั่งจอง ({formatBaht(payableAmount)})</span>
            )}
          </button>
        </aside>
      </form>
    </div>
  );
}
