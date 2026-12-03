-- ข้อมูลตัวอย่างเริ่มต้นสำหรับ OptiBoard
-- รหัสผ่านของผู้ใช้ตัวอย่างทั้งหมดคือ: Password123!

INSERT INTO departments (id, code, name, parent_id)
VALUES
  ('11111111-1111-1111-1111-111111111111', 'CORP', 'ฝ่ายบริหารองค์กร', NULL),
  ('22222222-2222-2222-2222-222222222222', 'SALES', 'ฝ่ายขายและรายได้', '11111111-1111-1111-1111-111111111111'),
  ('33333333-3333-3333-3333-333333333333', 'OPS', 'ฝ่ายปฏิบัติการและจัดส่ง', '11111111-1111-1111-1111-111111111111'),
  ('44444444-4444-4444-4444-444444444444', 'FIN', 'ฝ่ายการเงินและบัญชี', '11111111-1111-1111-1111-111111111111'),
  ('55555555-5555-5555-5555-555555555555', 'IT', 'ฝ่ายเทคโนโลยีสารสนเทศ (IT)', '11111111-1111-1111-1111-111111111111')
ON CONFLICT (code) DO NOTHING;

-- ผู้ใช้งานตัวอย่าง (รหัสผ่าน: Password123!)
INSERT INTO users (id, username, password_hash, full_name, role, department_id)
VALUES
  (
    'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1',
    'EMP001',
    '$2a$10$KftyT3R09cQe/nFCDl41IOFffLYDX1u4A2oBpsW.tHzrS6Hp0u1Ka',
    'สมชาย วงศ์บริหาร',
    'executive',
    '11111111-1111-1111-1111-111111111111'
  ),
  (
    'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa2',
    'EMP002',
    '$2a$10$KftyT3R09cQe/nFCDl41IOFffLYDX1u4A2oBpsW.tHzrS6Hp0u1Ka',
    'นารี พัฒนาการขาย',
    'manager',
    '22222222-2222-2222-2222-222222222222'
  ),
  (
    'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa3',
    'EMP003',
    '$2a$10$KftyT3R09cQe/nFCDl41IOFffLYDX1u4A2oBpsW.tHzrS6Hp0u1Ka',
    'กิตติพงศ์ วิเคราะห์ข้อมูล',
    'analyst',
    '11111111-1111-1111-1111-111111111111'
  )
ON CONFLICT (username) DO NOTHING;

-- ตัวชี้วัด (KPI) ตัวอย่าง
INSERT INTO kpis (id, code, name, description, unit, direction, frequency, weight, green_threshold, amber_threshold, department_id, owner_id)
VALUES
  (
    'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb1',
    'REV-MRR',
    'รายได้ประจำรายเดือน',
    'รายได้ต่อเนื่องรายเดือนจากสัญญาบริการที่เปิดใช้งานทั้งหมด',
    'บาท',
    'higher_is_better',
    'monthly',
    3.00,
    100.00,
    85.00,
    '22222222-2222-2222-2222-222222222222',
    'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa2'
  ),
  (
    'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb2',
    'CUST-CHURN',
    'อัตราการยกเลิกสัญญาของลูกค้า',
    'สัดส่วนลูกค้าที่ยกเลิกบริการในแต่ละเดือน (ยิ่งน้อยยิ่งดี)',
    '%',
    'lower_is_better',
    'monthly',
    2.00,
    100.00,
    80.00,
    '22222222-2222-2222-2222-222222222222',
    'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa2'
  ),
  (
    'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb3',
    'OPS-SLA',
    'อัตราจัดส่งสินค้าตรงเวลาตามเกณฑ์',
    'สัดส่วนคำสั่งซื้อที่จัดส่งถึงลูกค้าทันตามกำหนดเวลา',
    '%',
    'higher_is_better',
    'monthly',
    2.00,
    100.00,
    90.00,
    '33333333-3333-3333-3333-333333333333',
    'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1'
  ),
  (
    'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb4',
    'FIN-MARGIN',
    'อัตรากำไรสุทธิ',
    'สัดส่วนกำไรสุทธิเทียบกับรายได้รวมทั้งหมดของบริษัท',
    '%',
    'higher_is_better',
    'monthly',
    3.00,
    100.00,
    85.00,
    '44444444-4444-4444-4444-444444444444',
    'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1'
  ),
  (
    'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb5',
    'IT-UPTIME',
    'ความพร้อมใช้งานของระบบสารสนเทศ',
    'สัดส่วนเวลาที่ระบบเครือข่ายและเซิร์ฟเวอร์หลักทำงานได้ปกติ',
    '%',
    'higher_is_better',
    'monthly',
    2.00,
    100.00,
    98.00,
    '55555555-5555-5555-5555-555555555555',
    'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1'
  )
ON CONFLICT (code) DO NOTHING;

-- ค่าเป้าหมายตัวอย่าง รอบ 2026-10 ถึง 2026-12
INSERT INTO kpi_targets (kpi_id, period_key, target_value, created_by)
VALUES
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb1', '2026-10', 5000000, 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb1', '2026-11', 5200000, 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb1', '2026-12', 5500000, 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb2', '2026-10', 2.5, 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb2', '2026-11', 2.5, 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb2', '2026-12', 2.0, 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb3', '2026-12', 98.0, 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb4', '2026-12', 22.0, 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb5', '2026-12', 99.9, 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1')
ON CONFLICT (kpi_id, period_key) DO NOTHING;

-- ค่าผลงานจริงตัวอย่าง
INSERT INTO kpi_actuals (kpi_id, period_key, actual_value, source, note, created_by)
VALUES
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb1', '2026-10', 5120000, 'erp_sync', 'ยอดต้นไตรมาส 4 เติบโตตามเป้า', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa3'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb1', '2026-11', 4980000, 'erp_sync', 'ชะลอตัวจากการเลื่อนต่อสัญญาองค์กร', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa3'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb1', '2026-12', 5610000, 'erp_sync', 'ปิดดีลลูกค้ารายใหญ่ช่วงสิ้นปีสำเร็จ', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa3'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb2', '2026-10', 2.2, 'crm_sync', 'อยู่ในเกณฑ์ปกติ', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa3'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb2', '2026-11', 2.9, 'crm_sync', 'ลูกค้ารายย่อยยกเลิกเพิ่มขึ้น', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa3'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb2', '2026-12', 2.4, 'crm_sync', 'ดีขึ้นหลังจัดแคมเปญดูแลลูกค้า', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa3'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb3', '2026-12', 94.5, 'ops_db', 'ขนส่งหนาแน่นช่วงเทศกาลปลายปี', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa3'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb4', '2026-12', 23.4, 'erp_sync', 'ควบคุมต้นทุนการดำเนินงานได้ดีขึ้น', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa3'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb5', '2026-12', 99.95, 'ops_db', 'ระบบเซิร์ฟเวอร์ทำงานเสถียรตามเป้าหมาย', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa3');
