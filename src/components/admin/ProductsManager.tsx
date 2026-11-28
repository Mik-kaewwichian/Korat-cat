"use client";

import React, { useMemo, useState } from "react";
import {
  Edit3,
  Loader2,
  Plus,
  RefreshCw,
  Ruler,
  Search,
  Star,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { PRODUCT_CATEGORIES, formatBaht } from "@/lib/constants";
import type { Product, ProductCategory, SizeChartRow } from "@/types/database";

interface VariantDraft {
  id?: string;
  color_name: string;
  color_hex: string;
  size: string;
  quota: number;
  booked_count?: number;
}

const EMPTY_VARIANT: VariantDraft = {
  color_name: "Silver Blue",
  color_hex: "#4A607A",
  size: "M",
  quota: 20,
};

export function ProductsManager({ initialProducts }: { initialProducts: Product[] }) {
  const [products, setProducts] = useState<Product[]>(initialProducts);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("All");
  const [refreshing, setRefreshing] = useState(false);

  // Create / Edit Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);

  const [name, setName] = useState("");
  const [category, setCategory] = useState<ProductCategory>("Outerwear");
  const [price, setPrice] = useState(1990);
  const [displayOrder, setDisplayOrder] = useState(1);
  const [description, setDescription] = useState("");
  const [preorderNote, setPreorderNote] = useState(
    "ตัดเย็บตามลำดับการจอง (Made-to-Order) 3–5 วันทำการหลังยืนยันยอด"
  );
  const [isFeatured, setIsFeatured] = useState(false);
  const [isOpen, setIsOpen] = useState(true);
  const [allowDeposit, setAllowDeposit] = useState(true);
  const [images, setImages] = useState<string[]>([]);
  const [imageUrlInput, setImageUrlInput] = useState("");
  const [variants, setVariants] = useState<VariantDraft[]>([{ ...EMPTY_VARIANT }]);
  const [sizeChart, setSizeChart] = useState<SizeChartRow[]>([]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (categoryFilter !== "All" && p.category !== categoryFilter) return false;
      if (!q) return true;
      return p.name.toLowerCase().includes(q) || p.description.toLowerCase().includes(q);
    });
  }, [products, search, categoryFilter]);

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      const res = await fetch("/api/admin/products");
      const json = await res.json();
      if (res.ok && Array.isArray(json.products)) setProducts(json.products);
    } finally {
      setRefreshing(false);
    }
  };

  const openCreateModal = () => {
    setEditingId(null);
    setName("");
    setCategory("Outerwear");
    setPrice(1990);
    setDisplayOrder(products.length + 1);
    setDescription("");
    setPreorderNote("ตัดเย็บตามลำดับการจอง (Made-to-Order) 3–5 วันทำการหลังยืนยันยอด");
    setIsFeatured(false);
    setIsOpen(true);
    setAllowDeposit(true);
    setImages([]);
    setImageUrlInput("");
    setVariants([{ ...EMPTY_VARIANT }]);
    setSizeChart([
      { size: "S", chest: "36", waist: "28", hip: "38", length: "24", shoulder: "15" },
      { size: "M", chest: "38", waist: "30", hip: "40", length: "25", shoulder: "16" },
      { size: "L", chest: "40", waist: "32", hip: "42", length: "26", shoulder: "17" },
    ]);
    setModalOpen(true);
  };

  const openEditModal = (product: Product) => {
    setEditingId(product.id);
    setName(product.name);
    setCategory(product.category);
    setPrice(product.price);
    setDisplayOrder(product.display_order);
    setDescription(product.description);
    setPreorderNote(product.preorder_note);
    setIsFeatured(product.is_featured);
    setIsOpen(product.is_open);
    setAllowDeposit(product.allow_deposit);
    setImages(product.images ?? []);
    setImageUrlInput("");
    setVariants(
      (product.variants ?? []).length > 0
        ? (product.variants ?? []).map((v) => ({
            id: v.id,
            color_name: v.color_name,
            color_hex: v.color_hex,
            size: v.size,
            quota: v.quota,
            booked_count: v.booked_count,
          }))
        : [{ ...EMPTY_VARIANT }]
    );
    setSizeChart(Array.isArray(product.size_chart) ? product.size_chart : []);
    setModalOpen(true);
  };

  const handleImageUpload = async (file: File | null) => {
    if (!file) return;
    setUploadingImage(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("folder", "products");
      const res = await fetch("/api/admin/upload", { method: "POST", body: formData });
      const json = await res.json();
      if (!res.ok) {
        alert(json.error || "อัปโหลดรูปไม่สำเร็จ");
        return;
      }
      setImages((prev) => [...prev, json.url]);
    } finally {
      setUploadingImage(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (variants.length === 0) {
      alert("กรุณาเพิ่มตัวเลือกสีและไซส์อย่างน้อย 1 รายการ");
      return;
    }

    setSaving(true);
    try {
      const payload = {
        name,
        category,
        price: Number(price),
        display_order: Number(displayOrder),
        description,
        preorder_note: preorderNote,
        is_featured: isFeatured,
        is_open: isOpen,
        allow_deposit: allowDeposit,
        images,
        size_chart: sizeChart.filter((r) => r.size.trim()),
        variants: variants.map((v) => ({
          ...(v.id ? { id: v.id } : {}),
          color_name: v.color_name.trim(),
          color_hex: v.color_hex,
          size: v.size.trim(),
          quota: Number(v.quota),
        })),
      };

      const url = editingId ? `/api/admin/products/${editingId}` : "/api/admin/products";
      const method = editingId ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) {
        alert(json.error || "บันทึกสินค้าไม่สำเร็จ");
        return;
      }

      const saved = json.product as Product;
      setProducts((prev) =>
        editingId ? prev.map((p) => (p.id === saved.id ? saved : p)) : [saved, ...prev]
      );
      setModalOpen(false);
    } finally {
      setSaving(false);
    }
  };

  const quickToggle = async (product: Product, field: "is_open" | "is_featured" | "allow_deposit") => {
    const res = await fetch(`/api/admin/products/${product.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ [field]: !product[field] }),
    });
    const json = await res.json();
    if (res.ok && json.product) {
      setProducts((prev) => prev.map((p) => (p.id === product.id ? json.product : p)));
    }
  };

  const handleDelete = async (product: Product) => {
    if (!confirm(`ยืนยันการลบสินค้า "${product.name}" ถาวร?`)) return;
    const res = await fetch(`/api/admin/products/${product.id}`, { method: "DELETE" });
    if (res.ok) {
      setProducts((prev) => prev.filter((p) => p.id !== product.id));
    } else {
      const json = await res.json().catch(() => ({}));
      alert(json.error || "ลบสินค้าไม่สำเร็จ");
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-navy">จัดการสินค้า & โควตา (Catalog & Stock)</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            เพิ่ม แก้ไข ลบสินค้า ตั้งตารางไซส์ และดูยอดจองจริงต่อสต็อกแบบเรียลไทม์
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleRefresh}
            disabled={refreshing}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-medium text-navy hover:bg-slate-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? "animate-spin" : ""}`} />
            <span>รีเฟรช</span>
          </button>

          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-navy text-gold text-xs font-semibold hover:bg-navy-light"
          >
            <Plus className="w-4 h-4" />
            <span>เพิ่มสินค้าใหม่</span>
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col md:flex-row gap-3 justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="ค้นหาชื่อสินค้า..."
            className="w-full pl-9 pr-3.5 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-gold"
          />
        </div>

        <div className="flex flex-wrap gap-1.5 items-center">
          {["All", ...PRODUCT_CATEGORIES].map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`px-3 py-1.5 rounded-full text-xs font-medium ${
                categoryFilter === cat
                  ? "bg-navy text-gold"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Products Table */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-xs text-slate-500 border-b border-slate-200">
              <tr>
                <th className="py-3 px-4 whitespace-nowrap">สินค้า</th>
                <th className="py-3 px-4 whitespace-nowrap">หมวด / ราคา</th>
                <th className="py-3 px-4 whitespace-nowrap">สต็อกแยกสีและไซส์ (จองแล้ว/โควตา)</th>
                <th className="py-3 px-4 whitespace-nowrap">สถานะ</th>
                <th className="py-3 px-4 whitespace-nowrap text-right">จัดการ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-slate-400">
                    ยังไม่มีสินค้าในหมวดนี้
                  </td>
                </tr>
              ) : (
                filtered.map((product) => {
                  const vars = product.variants ?? [];
                  const totalQuota = vars.reduce((s, v) => s + v.quota, 0);
                  const totalBooked = vars.reduce((s, v) => s + v.booked_count, 0);

                  return (
                    <tr key={product.id} className="hover:bg-slate-50/70 align-top">
                      <td className="py-3.5 px-4 min-w-[230px]">
                        <div className="flex items-start gap-3">
                          <div className="w-14 h-16 rounded-lg overflow-hidden bg-slate-100 shrink-0 border border-slate-200">
                            {product.images?.[0] ? (
                              <img
                                src={product.images[0]}
                                alt={product.name}
                                className="w-full h-full object-cover"
                              />
                            ) : null}
                          </div>
                          <div>
                            <div className="font-semibold text-navy">{product.name}</div>
                            <div className="text-[11px] text-slate-500">
                              ลำดับโชว์: #{product.display_order} • รูป {product.images?.length ?? 0} ภาพ
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span className="inline-block px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 text-xs font-medium">
                          {product.category}
                        </span>
                        <div className="font-semibold text-navy mt-1">
                          {formatBaht(product.price)}
                        </div>
                      </td>

                      <td className="py-3.5 px-4 min-w-[260px]">
                        <div className="text-xs font-medium text-navy mb-1.5 whitespace-nowrap">
                          รวมสต็อก: {totalQuota} ชิ้น (จองแล้ว {totalBooked} ชิ้น)
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {vars.map((v) => (
                            <span
                              key={v.id}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100 text-[11px] text-slate-700 whitespace-nowrap"
                            >
                              <span
                                className="w-2.5 h-2.5 rounded-full border border-slate-300"
                                style={{ backgroundColor: v.color_hex }}
                              />
                              <span>
                                {v.color_name} ({v.size}): {v.booked_count}/{v.quota}
                              </span>
                            </span>
                          ))}
                        </div>
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap space-y-1.5">
                        <div className="flex flex-col gap-1.5 items-start">
                          <button
                            type="button"
                            onClick={() => quickToggle(product, "is_open")}
                            className={`px-2.5 py-1 rounded-full text-xs font-medium whitespace-nowrap ${
                              product.is_open
                                ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                : "bg-rose-50 text-rose-700 border border-rose-200"
                            }`}
                          >
                            {product.is_open ? "เปิดรับจอง" : "ปิดรับจอง"}
                          </button>

                          <button
                            type="button"
                            onClick={() => quickToggle(product, "allow_deposit")}
                            className="px-2.5 py-0.5 rounded-full text-[11px] bg-slate-100 text-slate-700 hover:bg-slate-200 whitespace-nowrap"
                          >
                            {product.allow_deposit ? "มัดจำ 50% ได้" : "จ่ายเต็ม 100%"}
                          </button>

                          <button
                            type="button"
                            onClick={() => quickToggle(product, "is_featured")}
                            className={`inline-flex items-center gap-1 text-[11px] whitespace-nowrap ${
                              product.is_featured ? "text-amber-600 font-semibold" : "text-slate-400"
                            }`}
                          >
                            <Star className="w-3.5 h-3.5 fill-current" />
                            <span>{product.is_featured ? "โชว์หน้าแรก" : "ไม่ปักหมุด"}</span>
                          </button>
                        </div>
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditModal(product)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-navy hover:bg-slate-100"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            <span>แก้ไข</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleDelete(product)}
                            className="p-1.5 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50"
                            title="ลบสินค้า"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create / Edit Product Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <form
            onSubmit={handleSave}
            className="bg-white rounded-2xl max-w-4xl w-full max-h-[92vh] overflow-y-auto shadow-2xl"
          >
            <div className="sticky top-0 bg-white px-6 py-4 border-b border-slate-200 flex items-center justify-between z-10">
              <h2 className="text-lg font-bold text-navy">
                {editingId ? "แก้ไขสินค้าพรีออเดอร์" : "เพิ่มสินค้าพรีออเดอร์ใหม่"}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-full hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-6">
              {/* Basic Info */}
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    ชื่อสินค้า *
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    หมวดหมู่ *
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as ProductCategory)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white"
                  >
                    {PRODUCT_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    ราคา (บาท) *
                  </label>
                  <input
                    type="number"
                    required
                    min={0}
                    value={price}
                    onChange={(e) => setPrice(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-center">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    ลำดับการแสดงผล
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={displayOrder}
                    onChange={(e) => setDisplayOrder(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
                <label className="inline-flex items-center gap-2 text-xs text-navy pt-5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isFeatured}
                    onChange={(e) => setIsFeatured(e.target.checked)}
                  />
                  <span>ปักหมุดแสดงหน้าแรก</span>
                </label>
                <label className="inline-flex items-center gap-2 text-xs text-navy pt-5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={allowDeposit}
                    onChange={(e) => setAllowDeposit(e.target.checked)}
                  />
                  <span>อนุญาตมัดจำ 50% เมื่อรับหน้าร้าน</span>
                </label>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  รายละเอียดสินค้า
                </label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  หมายเหตุ Pre-order (แสดงในหน้าสินค้า)
                </label>
                <input
                  type="text"
                  value={preorderNote}
                  onChange={(e) => setPreorderNote(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>

              {/* Images */}
              <div className="space-y-3 border-t border-slate-200 pt-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-navy">รูปภาพสินค้า</h3>
                  <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-medium text-navy cursor-pointer">
                    {uploadingImage ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Upload className="w-3.5 h-3.5" />
                    )}
                    <span>อัปโหลดรูป</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="hidden"
                      onChange={(e) => handleImageUpload(e.target.files?.[0] ?? null)}
                    />
                  </label>
                </div>

                <div className="flex gap-2">
                  <input
                    type="url"
                    value={imageUrlInput}
                    onChange={(e) => setImageUrlInput(e.target.value)}
                    placeholder="หรือวาง URL รูปภาพแล้วกดเพิ่ม..."
                    className="flex-1 px-3 py-2 rounded-xl border border-slate-200 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (imageUrlInput.trim()) {
                        setImages((prev) => [...prev, imageUrlInput.trim()]);
                        setImageUrlInput("");
                      }
                    }}
                    className="px-4 py-2 rounded-xl bg-slate-100 text-xs font-medium text-navy hover:bg-slate-200"
                  >
                    เพิ่ม URL
                  </button>
                </div>

                {images.length > 0 && (
                  <div className="flex flex-wrap gap-3">
                    {images.map((url, idx) => (
                      <div key={idx} className="relative w-20 h-24 rounded-lg overflow-hidden border">
                        <img src={url} alt="" className="w-full h-full object-cover" />
                        <button
                          type="button"
                          onClick={() => setImages((prev) => prev.filter((_, i) => i !== idx))}
                          className="absolute top-1 right-1 p-0.5 rounded-full bg-black/70 text-white"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Variants */}
              <div className="space-y-3 border-t border-slate-200 pt-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-navy">
                    ตัวเลือกสี ไซส์ และโควตา *
                  </h3>
                  <button
                    type="button"
                    onClick={() => setVariants((prev) => [...prev, { ...EMPTY_VARIANT }])}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-navy text-gold text-xs font-medium"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>เพิ่มแถวไซส์/สี</span>
                  </button>
                </div>

                <div className="space-y-2">
                  {variants.map((v, idx) => (
                    <div
                      key={idx}
                      className="grid grid-cols-12 gap-2 items-center bg-slate-50 p-2.5 rounded-xl"
                    >
                      <div className="col-span-2 sm:col-span-1">
                        <input
                          type="color"
                          value={v.color_hex}
                          onChange={(e) =>
                            setVariants((prev) =>
                              prev.map((row, i) =>
                                i === idx ? { ...row, color_hex: e.target.value } : row
                              )
                            )
                          }
                          className="w-full h-8 rounded cursor-pointer"
                        />
                      </div>
                      <div className="col-span-4 sm:col-span-4">
                        <input
                          type="text"
                          required
                          placeholder="ชื่อสี"
                          value={v.color_name}
                          onChange={(e) =>
                            setVariants((prev) =>
                              prev.map((row, i) =>
                                i === idx ? { ...row, color_name: e.target.value } : row
                              )
                            )
                          }
                          className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs bg-white"
                        />
                      </div>
                      <div className="col-span-3 sm:col-span-3">
                        <input
                          type="text"
                          required
                          placeholder="ไซส์ (S, M, L)"
                          value={v.size}
                          onChange={(e) =>
                            setVariants((prev) =>
                              prev.map((row, i) =>
                                i === idx ? { ...row, size: e.target.value } : row
                              )
                            )
                          }
                          className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs bg-white"
                        />
                      </div>
                      <div className="col-span-2 sm:col-span-3">
                        <input
                          type="number"
                          required
                          min={0}
                          placeholder="โควตา"
                          value={v.quota}
                          onChange={(e) =>
                            setVariants((prev) =>
                              prev.map((row, i) =>
                                i === idx ? { ...row, quota: Number(e.target.value) } : row
                              )
                            )
                          }
                          className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs bg-white"
                        />
                      </div>
                      <div className="col-span-1 text-right">
                        <button
                          type="button"
                          disabled={variants.length <= 1 || (v.booked_count ?? 0) > 0}
                          title={
                            (v.booked_count ?? 0) > 0
                              ? "มียอดจองแล้ว ลบไม่ได้"
                              : "ลบแถวนี้"
                          }
                          onClick={() =>
                            setVariants((prev) => prev.filter((_, i) => i !== idx))
                          }
                          className="p-1 text-rose-500 disabled:opacity-30"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Size Chart */}
              <div className="space-y-3 border-t border-slate-200 pt-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-navy flex items-center gap-1.5">
                    <Ruler className="w-4 h-4 text-gold-dark" />
                    <span>ตารางไซส์ (Size Chart — หน่วยนิ้ว)</span>
                  </h3>
                  <button
                    type="button"
                    onClick={() =>
                      setSizeChart((prev) => [
                        ...prev,
                        { size: "", chest: "", waist: "", hip: "", length: "", shoulder: "" },
                      ])
                    }
                    className="px-3 py-1 rounded-lg bg-slate-100 text-xs font-medium text-navy hover:bg-slate-200"
                  >
                    + เพิ่มแถวไซส์
                  </button>
                </div>

                {sizeChart.map((row, idx) => (
                  <div key={idx} className="grid grid-cols-7 gap-2 items-center">
                    <input
                      placeholder="ไซส์"
                      value={row.size}
                      onChange={(e) =>
                        setSizeChart((p) =>
                          p.map((r, i) => (i === idx ? { ...r, size: e.target.value } : r))
                        )
                      }
                      className="px-2 py-1.5 rounded-lg border border-slate-200 text-xs"
                    />
                    <input
                      placeholder="อก"
                      value={row.chest ?? ""}
                      onChange={(e) =>
                        setSizeChart((p) =>
                          p.map((r, i) => (i === idx ? { ...r, chest: e.target.value } : r))
                        )
                      }
                      className="px-2 py-1.5 rounded-lg border border-slate-200 text-xs"
                    />
                    <input
                      placeholder="เอว"
                      value={row.waist ?? ""}
                      onChange={(e) =>
                        setSizeChart((p) =>
                          p.map((r, i) => (i === idx ? { ...r, waist: e.target.value } : r))
                        )
                      }
                      className="px-2 py-1.5 rounded-lg border border-slate-200 text-xs"
                    />
                    <input
                      placeholder="สะโพก"
                      value={row.hip ?? ""}
                      onChange={(e) =>
                        setSizeChart((p) =>
                          p.map((r, i) => (i === idx ? { ...r, hip: e.target.value } : r))
                        )
                      }
                      className="px-2 py-1.5 rounded-lg border border-slate-200 text-xs"
                    />
                    <input
                      placeholder="ยาว"
                      value={row.length ?? ""}
                      onChange={(e) =>
                        setSizeChart((p) =>
                          p.map((r, i) => (i === idx ? { ...r, length: e.target.value } : r))
                        )
                      }
                      className="px-2 py-1.5 rounded-lg border border-slate-200 text-xs"
                    />
                    <input
                      placeholder="ไหล่"
                      value={row.shoulder ?? ""}
                      onChange={(e) =>
                        setSizeChart((p) =>
                          p.map((r, i) => (i === idx ? { ...r, shoulder: e.target.value } : r))
                        )
                      }
                      className="px-2 py-1.5 rounded-lg border border-slate-200 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => setSizeChart((p) => p.filter((_, i) => i !== idx))}
                      className="p-1 text-rose-500 justify-self-end"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="sticky bottom-0 bg-slate-50 px-6 py-4 border-t border-slate-200 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-700"
              >
                ยกเลิก
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-6 py-2 rounded-xl bg-navy text-gold text-xs font-semibold hover:bg-navy-light disabled:opacity-50"
              >
                {saving ? "กำลังบันทึก..." : editingId ? "บันทึกการแก้ไข" : "สร้างสินค้า"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
