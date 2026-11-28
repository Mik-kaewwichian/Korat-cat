<<<<<<< HEAD
# KORAT CAT — ระบบเว็บไซต์ Pre-order เสื้อผ้า (Next.js + Supabase)

ระบบสั่งจองพรีออเดอร์แบบ **ลูกค้าไม่ต้อง Login** พร้อม **หน้า Admin (ต้อง Login)** ที่ออกแบบมาเพื่อแก้ปัญหาทั้งหมดจากระบบเดิม:

- **ตะกร้าสินค้าหลายรายการ (Multi-item Cart):** ลูกค้าเลือกหลายแบบ หลายสี/ไซส์ รวมในออเดอร์เดียวได้
- **สร้าง PromptPay QR Code อัตโนมัติ:** คำนวณ QR ตามยอดเงินสุทธิจริงของออเดอร์ (มัดจำ 50% หรือจ่ายเต็ม 100%) จากหมายเลข PromptPay ในหน้าตั้งค่า
- **รวมตรวจสลิปไว้ในหน้ารายการคำสั่งจอง:** ตัดหน้าตรวจสลิปแยกออก ตรวจดูรูปสลิป กดอนุมัติ/ปฏิเสธ กรอกเลขพัสดุ และอัปเดตสถานะในหน้าเดียว (Single Source of Truth)
- **ตัวเลขบัญชี & สต็อกตรงกัน:**
  - ยอด `Cash In` นับเฉพาะสลิปที่อนุมัติแล้วเท่านั้น
  - ใบสั่งผลิตโรงงานนับเฉพาะออเดอร์ที่ยืนยันแล้วและยังไม่ได้จัดส่ง/ปิดงาน
  - ยกเลิกออเดอร์แล้วคืนโควตาสต็อกให้อัตโนมัติ (Atomic RPC)
- **จัดการสินค้าครบ (CRUD + Size Chart):** เพิ่ม แก้ไข ลบสินค้า จัดการตารางไซส์ได้จริง
- **ติดตามสถานะปลอดภัย:** ลูกค้าใช้ `Booking Code + เบอร์โทรศัพท์` คู่กันเพื่อเช็กสถานะและเลขพัสดุในหน้า `/track`

---

## ขั้นตอนการติดตั้งและตั้งค่า Supabase

1. **ติดตั้งแพ็กเกจ (กรณีเพิ่งโคลนโปรเจกต์):**
   ```bash
   npm install
   ```

2. **ตั้งค่าไฟล์ `.env.local`:**
   คัดลอก `.env.example` เป็น `.env.local` แล้วใส่ค่าจากโปรเจกต์ Supabase ของคุณ:
   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
   SUPABASE_SERVICE_ROLE_KEY=eyJ...
   ```

3. **สร้างตารางและฟังก์ชันฐานข้อมูล:**
   เปิด **SQL Editor** ใน Supabase Dashboard แล้วคัดลอกคำสั่งทั้งหมดจากไฟล์ `supabase/schema.sql` ไปรัน (Run)

4. **สร้างบัญชี Super Admin คนแรก:**
   - ไปที่ Supabase Dashboard → **Authentication** → **Users** → **Add user** (ใส่อีเมล + รหัสผ่าน และติ๊ก Auto Confirm) แล้วคัดลอก **User UID**
   - รันคำสั่ง SQL นี้ใน SQL Editor (แทนที่ `USER_UID_HERE`, `email`, `display_name` ตามจริง):
     ```sql
     insert into public.admin_users (user_id, email, display_name, role)
     values ('USER_UID_HERE', 'admin@koratcat.com', 'Super Admin', 'super_admin');
     ```

5. **รันทดสอบในเครื่อง:**
   ```bash
   npm run dev
   ```
   - หน้าร้าน: `http://localhost:3000`
   - หน้า Admin: `http://localhost:3000/admin/login`
=======
# Korat-cat
Korat-cat pos pre order
>>>>>>> 88e1d875443c3ff812b5d9c054f9e9f50df73758
