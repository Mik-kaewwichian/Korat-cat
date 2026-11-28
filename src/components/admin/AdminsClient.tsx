"use client";

import React, { useState } from "react";
import { Plus, Shield, Trash2, X } from "lucide-react";
import { formatThaiDateTime } from "@/lib/constants";
import type { AdminUser } from "@/types/database";

export function AdminsClient({
  initialAdmins,
  currentUserId,
  isSuperAdmin,
}: {
  initialAdmins: AdminUser[];
  currentUserId: string;
  isSuperAdmin: boolean;
}) {
  const [admins, setAdmins] = useState<AdminUser[]>(initialAdmins);
  const [modalOpen, setModalOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [role, setRole] = useState<"admin" | "super_admin">("admin");
  const [saving, setSaving] = useState(false);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/admin/admins", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          password,
          display_name: displayName,
          role,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        alert(json.error || "เพิ่มผู้ดูแลไม่สำเร็จ");
        return;
      }
      setAdmins((prev) => [...prev, json.admin as AdminUser]);
      setModalOpen(false);
      setEmail("");
      setPassword("");
      setDisplayName("");
      setRole("admin");
    } finally {
      setSaving(false);
    }
  };

  const handleToggleRole = async (target: AdminUser) => {
    const nextRole = target.role === "super_admin" ? "admin" : "super_admin";
    const res = await fetch(`/api/admin/admins/${target.user_id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ role: nextRole }),
    });
    const json = await res.json();
    if (res.ok && json.admin) {
      setAdmins((prev) =>
        prev.map((a) => (a.user_id === target.user_id ? (json.admin as AdminUser) : a))
      );
    } else {
      alert(json.error || "อัปเดตสิทธิ์ไม่สำเร็จ");
    }
  };

  const handleDelete = async (target: AdminUser) => {
    if (!confirm(`ยืนยันถอนสิทธิ์ผู้ดูแล "${target.display_name}"?`)) return;
    const res = await fetch(`/api/admin/admins/${target.user_id}`, { method: "DELETE" });
    const json = await res.json();
    if (res.ok) {
      setAdmins((prev) => prev.filter((a) => a.user_id !== target.user_id));
    } else {
      alert(json.error || "ลบไม่สำเร็จ");
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-navy">ผู้ดูแลระบบ (Admins & Access Control)</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            เพิ่มผู้ดูแล ปรับระดับสิทธิ์ และถอนสิทธิ์การเข้าถึงหน้าหลังบ้านได้ทันที
          </p>
        </div>

        {isSuperAdmin && (
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-navy text-gold text-xs font-semibold hover:bg-navy-light self-start"
          >
            <Plus className="w-4 h-4" />
            <span>เพิ่มผู้ดูแลระบบใหม่</span>
          </button>
        )}
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-xs text-slate-500 border-b border-slate-200">
              <tr>
                <th className="py-3 px-4 whitespace-nowrap">ชื่อแสดงผล</th>
                <th className="py-3 px-4 whitespace-nowrap">อีเมล</th>
                <th className="py-3 px-4 whitespace-nowrap">สิทธิ์</th>
                <th className="py-3 px-4 whitespace-nowrap">วันที่แต่งตั้ง</th>
                {isSuperAdmin && <th className="py-3 px-4 whitespace-nowrap text-right">จัดการ</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {admins.map((a) => (
                <tr key={a.user_id} className="hover:bg-slate-50">
                  <td className="py-3.5 px-4 font-semibold text-navy whitespace-nowrap">
                    {a.display_name}
                    {a.user_id === currentUserId && (
                      <span className="ml-2 text-[11px] text-emerald-700 font-normal">(คุณ)</span>
                    )}
                  </td>
                  <td className="py-3.5 px-4 text-xs text-slate-600 whitespace-nowrap">{a.email}</td>
                  <td className="py-3.5 px-4 whitespace-nowrap">
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium ${
                        a.role === "super_admin"
                          ? "bg-navy text-gold"
                          : "bg-slate-100 text-slate-700"
                      }`}
                    >
                      <Shield className="w-3 h-3" />
                      <span>{a.role}</span>
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-xs text-slate-500 whitespace-nowrap">
                    {formatThaiDateTime(a.created_at)}
                  </td>
                  {isSuperAdmin && (
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleToggleRole(a)}
                          className="px-2.5 py-1 rounded-lg border border-slate-200 text-xs text-navy hover:bg-slate-100"
                        >
                          สลับสิทธิ์
                        </button>
                        <button
                          type="button"
                          disabled={a.user_id === currentUserId}
                          onClick={() => handleDelete(a)}
                          className="p-1.5 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50 disabled:opacity-30"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <form
            onSubmit={handleCreate}
            className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-navy">เพิ่มผู้ดูแลระบบใหม่</h2>
              <button type="button" onClick={() => setModalOpen(false)}>
                <X className="w-5 h-5" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">ชื่อแสดงผล *</label>
              <input
                type="text"
                required
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">อีเมล *</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                รหัสผ่านเริ่มต้น (อย่างน้อย 8 ตัว) *
              </label>
              <input
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">ระดับสิทธิ์</label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value as "admin" | "super_admin")}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white"
              >
                <option value="admin">Admin</option>
                <option value="super_admin">Super Admin</option>
              </select>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs"
              >
                ยกเลิก
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2 rounded-xl bg-navy text-gold text-xs font-semibold disabled:opacity-50"
              >
                {saving ? "กำลังสร้าง..." : "สร้างบัญชีผู้ดูแล"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
