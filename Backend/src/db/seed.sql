-- Sample Seed Data for OptiBoard
-- Password for demo users is: Password123! (bcrypt hash generated via bcryptjs)

INSERT INTO departments (id, code, name, parent_id)
VALUES
  ('11111111-1111-1111-1111-111111111111', 'CORP', 'Corporate Executive', NULL),
  ('22222222-2222-2222-2222-222222222222', 'SALES', 'Sales & Revenue', '11111111-1111-1111-1111-111111111111'),
  ('33333333-3333-3333-3333-333333333333', 'OPS', 'Operations & Delivery', '11111111-1111-1111-1111-111111111111'),
  ('44444444-4444-4444-4444-444444444444', 'FIN', 'Finance', '11111111-1111-1111-1111-111111111111')
ON CONFLICT (code) DO NOTHING;

-- Demo users (password: Password123!)
INSERT INTO users (id, username, password_hash, full_name, role, department_id)
VALUES
  (
    'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1',
    'EMP001',
    '$2a$10$KftyT3R09cQe/nFCDl41IOFffLYDX1u4A2oBpsW.tHzrS6Hp0u1Ka',
    'Somchai Executive',
    'executive',
    '11111111-1111-1111-1111-111111111111'
  ),
  (
    'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa2',
    'EMP002',
    '$2a$10$KftyT3R09cQe/nFCDl41IOFffLYDX1u4A2oBpsW.tHzrS6Hp0u1Ka',
    'Naree Sales Lead',
    'manager',
    '22222222-2222-2222-2222-222222222222'
  ),
  (
    'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa3',
    'EMP003',
    '$2a$10$KftyT3R09cQe/nFCDl41IOFffLYDX1u4A2oBpsW.tHzrS6Hp0u1Ka',
    'Kittipong Data Analyst',
    'analyst',
    '11111111-1111-1111-1111-111111111111'
  )
ON CONFLICT (username) DO NOTHING;

-- Sample KPIs
INSERT INTO kpis (id, code, name, description, unit, direction, frequency, weight, green_threshold, amber_threshold, department_id, owner_id)
VALUES
  (
    'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb1',
    'REV-MRR',
    'Monthly Recurring Revenue',
    'Total monthly recurring revenue across all active subscriptions',
    'THB',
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
    'Customer Churn Rate',
    'Percentage of customers cancelling within the month',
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
    'On-Time Delivery SLA',
    'Percentage of orders delivered within SLA target',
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
    'Net Profit Margin',
    'Net profit as a percentage of total revenue',
    '%',
    'higher_is_better',
    'monthly',
    3.00,
    100.00,
    85.00,
    '44444444-4444-4444-4444-444444444444',
    'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1'
  )
ON CONFLICT (code) DO NOTHING;

-- Sample Targets for 2026-10, 2026-11, 2026-12
INSERT INTO kpi_targets (kpi_id, period_key, target_value, created_by)
VALUES
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb1', '2026-10', 5000000, 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb1', '2026-11', 5200000, 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb1', '2026-12', 5500000, 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb2', '2026-10', 2.5, 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb2', '2026-11', 2.5, 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb2', '2026-12', 2.0, 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb3', '2026-12', 98.0, 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb4', '2026-12', 22.0, 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1')
ON CONFLICT (kpi_id, period_key) DO NOTHING;

-- Sample Actuals
INSERT INTO kpi_actuals (kpi_id, period_key, actual_value, source, note, created_by)
VALUES
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb1', '2026-10', 5120000, 'erp_sync', 'Strong Q4 start', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa3'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb1', '2026-11', 4980000, 'erp_sync', 'Slight dip in enterprise renewals', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa3'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb1', '2026-12', 5610000, 'erp_sync', 'Year-end enterprise deals closed', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa3'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb2', '2026-10', 2.2, 'crm_sync', 'Within target', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa3'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb2', '2026-11', 2.9, 'crm_sync', 'SMB churn spike', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa3'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb2', '2026-12', 2.4, 'crm_sync', 'Improving after retention campaign', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa3'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb3', '2026-12', 94.5, 'ops_db', 'Holiday shipping congestion', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa3'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb4', '2026-12', 23.4, 'erp_sync', 'Cost optimization impact', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa3');
