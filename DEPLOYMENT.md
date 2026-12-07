# คู่มือการ Deploy OptiBoard (All-in-One สำหรับตัวอย่างเสนอขาย)

โปรเจกต์ถูกตั้งค่าให้รัน **Frontend (Executive Dashboard) + Backend API + Backoffice Console + SQLite Demo Data** รวมอยู่ใน URL เดียวกัน:

- `/` — **Executive & Team KPI Portal** (หน้า Dashboard สำหรับผู้บริหารและทีมงาน)
- `/admin` — **Backoffice Console** (หน้าจัดการผู้ใช้งาน แผนก ตัวชี้วัด และสำรองข้อมูล)
- `/health` — Health Check Endpoint

---

## บัญชีผู้ใช้สำหรับ Demo เสนอขาย

ระบบจะสร้างฐานข้อมูล SQLite พร้อมข้อมูล KPI ตัวอย่างให้อัตโนมัติเมื่อเริ่มต้นครั้งแรก (รหัสผ่านทุกบัญชีคือ `Password123!`)

| ชื่อผู้ใช้ | บทบาท | คำอธิบาย |
| :--- | :--- | :--- |
| `EMP001` | Executive | ผู้บริหาร (ดูภาพรวมทุกฝ่ายในองค์กร) |
| `EMP002` | Manager | ผู้จัดการฝ่ายขายและรายได้ (อัปเดตผลงานจริง/แผนงาน) |
| `EMP003` | Analyst | นักวิเคราะห์ข้อมูล |
| `admin` | Admin | ผู้ดูแลระบบ (ใช้เข้า `/admin` Backoffice Console) |

---

## วิธีที่ 1: Deploy ออนไลน์ฟรีด้วย Render (แนะนำสำหรับส่งลิงก์ให้ลูกค้า)

1. Push โค้ดขึ้น GitHub Repository ของคุณ
2. เข้า [Render Dashboard](https://dashboard.render.com/) แล้วเลือก **New +** -> **Blueprint**
3. เชื่อมต่อ Repository `thongek-next-wpm/OptiBoard` (Render จะอ่านไฟล์ `render.yaml` ให้อัตโนมัติ)
4. กด **Apply** และรอ Build ประมาณ 2–3 นาที จะได้ URL สาธารณะ เช่น `https://optiboard-demo.onrender.com` พร้อมใช้งานทันที

> **หมายเหตุสำหรับ Demo:** แพ็กเกจ Free ของ Render ใช้ดิสก์ชั่วคราว ข้อมูลที่แก้ไขใน Demo จะรีเซ็ตกลับเป็นข้อมูลตัวอย่างเริ่มต้นเมื่อ Server รีสตาร์ท (เหมาะมากสำหรับ Demo เสนอขาย) หากต้องการเก็บข้อมูลถาวรสามารถเชื่อมต่อ PostgreSQL ผ่าน `DATABASE_URL` หรือติด Persistent Disk ได้

---

## วิธีที่ 2: รันด้วย Docker (บน VPS, Cloud Run, Railway หรือเครื่องส่วนตัว)

```bash
docker build -t optiboard-demo .
docker run -d -p 4000:4000 -e JWT_SECRET=your-strong-secret --name optiboard optiboard-demo
```

เปิดใช้งานได้ที่ `http://localhost:4000` (และ `http://localhost:4000/admin`)

---

## วิธีที่ 3: รันด้วย Node.js โดยตรง (ต้องใช้ Node.js 22+)

```bash
npm run install:all
npm run build
NODE_ENV=production npm start
```
