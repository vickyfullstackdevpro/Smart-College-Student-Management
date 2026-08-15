-- ==========================================
-- ADD SATURDAY MAPPING TO DEPARTMENTS
-- ==========================================
ALTER TABLE departments ADD COLUMN IF NOT EXISTS saturday_mapping VARCHAR(20) DEFAULT 'Holiday';
