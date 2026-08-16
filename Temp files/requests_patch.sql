-- ==========================================
-- FIX 5: ALIGN REQUESTS TABLE WITH UI
-- ==========================================

-- Allow other request types and remove strict constraint
ALTER TABLE requests DROP CONSTRAINT IF EXISTS requests_request_type_check;
ALTER TABLE requests DROP CONSTRAINT IF EXISTS requests_status_check;

-- Add new approval columns
ALTER TABLE requests ADD COLUMN IF NOT EXISTS hod_approval VARCHAR(50) DEFAULT 'Pending';
ALTER TABLE requests ADD COLUMN IF NOT EXISTS warden_approval VARCHAR(50) DEFAULT 'Pending';
ALTER TABLE requests ADD COLUMN IF NOT EXISTS date VARCHAR(50);

-- Make strict timestamp columns optional since UI uses simple date strings
ALTER TABLE requests ALTER COLUMN from_date DROP NOT NULL;
ALTER TABLE requests ALTER COLUMN to_date DROP NOT NULL;
