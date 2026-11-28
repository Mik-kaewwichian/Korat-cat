"use client";

import React, { useState } from "react";
import { AlertTriangle, Check, Loader2, QrCode, Save, Upload } from "lucide-react";
import type { StoreSettings } from "@/types/database";

export function SettingsClient({
  initialSettings,
  isSuperAdmin,
}: {
  initialSettings: StoreSettings;
  isSuperAdmin: boolean;
}) {
  const [form, setForm] = useState<StoreSettings>(initialSettings);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [uploadingField, setUploadingField] = useState<"logo_url" | "hero_video_url" | null>(null);
  const [testQrUrl, setTestQrUrl] = useState<string>("");
  const [testingQr, setTestingQr] = useState(false);
  const [resetting, setResetting] = useState(false);

  const updateField = <K extends keyof StoreSettings>(key: K, val: StoreSettings[K]) => {
    setForm((prev) => ({ ...prev, [key]: val }));
  };

  const handleUpload = async (field: "logo_url" | "hero_video_url", file: File | null) => {
    if (!file) return;
    setUploadingField(field);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("folder", field === "logo_url" ? "brand" : "videos");
      const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
      const json = await res.json();
      if (!res.ok) {
        alert(json.error || "อัปโหลดไม่สำเร็จ");
        return;
      }
      updateField(field, json.url);
    } finally {
      setUploadingField(null);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedNotice(false);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const json = await res.json();
      if (!res.ok) {
        alert(json.error || "บันทึกการตั้งค่าไม่สำเร็จ");
        return;
      }
      setForm(json.settings);
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 2500);
    } finally {
      setSaving(false);
    }
  };

  const handleTestQr = async () => {
    setTestingQr(true);
    try {
      const res = await fetch("/api/promptpay-qr?amount=100");
      const json = await res.json();
      if (!res.ok) {
        alert(json.error || "สร้าง QR ไม่สำเร็จ");
        return;
      }
      setTestQrUrl(json.dataUrl);
    } finally {
      setTestingQr(false);
    }
  };

  const handleResetBookings = async () => {
    if (
      !confirm(
        "คำเตือน: การล้างข้อมูลทดสอบจะลบคำสั่งจองทั้งหมดและรีเซ็ตยอดจองเป็น 0 ถาวร ยืนยันดำเนินการต่อ?"
      )
    ) {
      return;
    }

    setResetting(true);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "reset_test_bookings" }),
      });
      const json = await res.json();
      if (!res.ok) {
        alert(json.error || "ล้างข้อมูลไม่สำเร็จ");
        return;
      }
      alert("ล้างข้อมูลคำสั่งจองทดสอบและรีเซ็ตสต็อกเรียบร้อยแล้ว");
    } finally {
      setResetting(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-navy">ตั้งค่าร้านค้า & บัญชีรับเงิน</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            ระบบจะสร้าง PromptPay QR Code อัตโนมัติตามยอดเงินจากหมายเลข PromptPay ที่ตั้งไว้ด้านล่าง
          </p>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-navy text-gold text-xs font-semibold hover:bg-navy-light disabled:opacity-50 self-start"
        >
          {saving ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : savedNotice ? (
            <Check className="w-4 h-4 text-emerald-400" />
          ) : (
            <Save className="w-4 h-4" />
          )}
          <span>{savedNotice ? "บันทึกเรียบร้อย!" : "บันทึกการตั้งค่าทั้งหมด"}</span>
        </button>
      </div>

      {/* 1. Bank & Dynamic PromptPay */}
      <section className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold text-navy">1. บัญชีธนาคาร & PromptPay QR อัตโนมัติ</h2>
          <button
            type="button"
            onClick={handleTestQr}
            disabled={testingQr}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-medium text-navy"
          >
            <QrCode className="w-3.5 h-3.5" />
            <span>ทดสอบ QR (ยอด ฿100 หลังบันทึก)</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              หมายเลข PromptPay (เบอร์โทร 10 หลัก หรือเลขนิติบุคคล 13 หลัก) *
            </label>
            <input
              type="text"
              required
              value={form.promptpay_id}
              onChange={(e) => updateField("promptpay_id", e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">ชื่อธนาคาร</label>
            <input
              type="text"
              value={form.bank_name}
              onChange={(e) => updateField("bank_name", e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">เลขบัญชีธนาคาร</label>
            <input
              type="text"
              value={form.bank_account_number}
              onChange={(e) => updateField("bank_account_number", e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">ชื่อบัญชี</label>
            <input
              type="text"
              value={form.bank_account_name}
              onChange={(e) => updateField("bank_account_name", e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
            />
          </div>
        </div>

        {testQrUrl && (
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 inline-flex items-center gap-4">
            <img src={testQrUrl} alt="Test PromptPay QR" className="w-28 h-28 rounded-lg bg-white p-1" />
            <div className="text-xs text-slate-600">
              <div className="font-semibold text-navy">ตัวอย่าง QR ทดสอบ (฿100)</div>
              <div>สร้างจาก PromptPay ID ในระบบจริง</div>
            </div>
          </div>
        )}
      </section>

      {/* 2. Pickup & Shipping */}
      <section className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
        <h2 className="font-semibold text-navy">2. การรับหน้าร้าน & ค่าจัดส่ง</h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">สถานที่รับสินค้าหน้าร้าน</label>
            <input
              type="text"
              value={form.pickup_location}
              onChange={(e) => updateField("pickup_location", e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">รอบวัน/เวลาเปิดรับหน้าร้าน</label>
            <input
              type="text"
              value={form.pickup_schedule_text}
              onChange={(e) => updateField("pickup_schedule_text", e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              ค่าจัดส่งพัสดุถึงบ้าน (บาท — ใส่ 0 หากส่งฟรี)
            </label>
            <input
              type="number"
              min={0}
              value={form.shipping_fee}
              onChange={(e) => updateField("shipping_fee", Number(e.target.value))}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
            />
          </div>
          <div className="flex items-end pb-2">
            <label className="inline-flex items-center gap-2 text-xs text-navy cursor-pointer">
              <input
                type="checkbox"
                checked={form.allow_pickup_deposit}
                onChange={(e) => updateField("allow_pickup_deposit", e.target.checked)}
              />
              <span>เปิดให้ลูกค้าที่รับหน้าร้านเลือกมัดจำ 50% ได้</span>
            </label>
          </div>
        </div>
      </section>

      {/* 3. Brand Identity & Media */}
      <section className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
        <h2 className="font-semibold text-navy">3. ข้อมูลแบรนด์ & สื่อหน้าแรก</h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">ชื่อแบรนด์ (EN)</label>
            <input
              type="text"
              value={form.brand_name_en}
              onChange={(e) => updateField("brand_name_en", e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">ชื่อแบรนด์ (TH)</label>
            <input
              type="text"
              value={form.brand_name_th}
              onChange={(e) => updateField("brand_name_th", e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Slogan</label>
            <input
              type="text"
              value={form.slogan}
              onChange={(e) => updateField("slogan", e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Tagline</label>
            <input
              type="text"
              value={form.tagline}
              onChange={(e) => updateField("tagline", e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">หัวข้อ Story</label>
          <input
            type="text"
            value={form.story_title}
            onChange={(e) => updateField("story_title", e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">คำอธิบายแบรนด์</label>
          <textarea
            rows={2}
            value={form.story_description}
            onChange={(e) => updateField("story_description", e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-2">
            <label className="block text-xs font-medium text-slate-700">โลโก้แบรนด์ URL</label>
            <div className="flex gap-2">
              <input
                type="text"
                value={form.logo_url}
                onChange={(e) => updateField("logo_url", e.target.value)}
                className="flex-1 px-3 py-2 rounded-xl border border-slate-200 text-xs"
              />
              <label className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-slate-100 text-xs font-medium cursor-pointer hover:bg-slate-200">
                {uploadingField === "logo_url" ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Upload className="w-3.5 h-3.5" />
                )}
                <span>อัปโหลด</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={(e) => handleUpload("logo_url", e.target.files?.[0] ?? null)}
                />
              </label>
            </div>
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-medium text-slate-700">
              วิดีโอ Hero หน้าแรก (.mp4/.webm)
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={form.hero_video_url}
                onChange={(e) => updateField("hero_video_url", e.target.value)}
                className="flex-1 px-3 py-2 rounded-xl border border-slate-200 text-xs"
              />
              <label className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-slate-100 text-xs font-medium cursor-pointer hover:bg-slate-200">
                {uploadingField === "hero_video_url" ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Upload className="w-3.5 h-3.5" />
                )}
                <span>อัปโหลด</span>
                <input
                  type="file"
                  accept="video/mp4,video/webm"
                  className="hidden"
                  onChange={(e) => handleUpload("hero_video_url", e.target.files?.[0] ?? null)}
                />
              </label>
            </div>
          </div>
        </div>
      </section>

      {/* 4. Contact & Social */}
      <section className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
        <h2 className="font-semibold text-navy">4. ข้อมูลติดต่อ & Social Media</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <input
            placeholder="เบอร์โทรร้าน"
            value={form.phone}
            onChange={(e) => updateField("phone", e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 text-sm"
          />
          <input
            placeholder="อีเมลติดต่อ"
            value={form.email}
            onChange={(e) => updateField("email", e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 text-sm"
          />
          <input
            placeholder="ที่อยู่ร้าน"
            value={form.address}
            onChange={(e) => updateField("address", e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 text-sm"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <input
            placeholder="LINE OA URL"
            value={form.line_url}
            onChange={(e) => updateField("line_url", e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 text-xs"
          />
          <input
            placeholder="Facebook URL"
            value={form.facebook_url}
            onChange={(e) => updateField("facebook_url", e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 text-xs"
          />
          <input
            placeholder="Instagram URL"
            value={form.instagram_url}
            onChange={(e) => updateField("instagram_url", e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 text-xs"
          />
          <input
            placeholder="TikTok URL"
            value={form.tiktok_url}
            onChange={(e) => updateField("tiktok_url", e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 text-xs"
          />
        </div>
      </section>

      {/* Danger Zone */}
      {isSuperAdmin && (
        <section className="bg-rose-50 rounded-2xl border border-rose-200 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 font-semibold text-rose-800 text-sm">
              <AlertTriangle className="w-4 h-4" />
              <span>Danger Zone — ล้างข้อมูลทดสอบก่อนเปิดขายจริง</span>
            </div>
            <p className="text-xs text-rose-700">
              ลบคำสั่งจองทั้งหมดและรีเซ็ตยอดจอง (booked_count) ของสินค้าทุกรายการเป็น 0
            </p>
          </div>
          <button
            type="button"
            disabled={resetting}
            onClick={handleResetBookings}
            className="px-4 py-2 rounded-xl bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700 disabled:opacity-50 shrink-0"
          >
            {resetting ? "กำลังล้างข้อมูล..." : "ล้างข้อมูลคำสั่งจองทดสอบ"}
          </button>
        </section>
      )}
    </form>
  );
}
