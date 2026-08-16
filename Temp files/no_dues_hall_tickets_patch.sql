-- ==========================================
-- FIX NO DUES SCHEMA ERROR
-- ==========================================
-- The UI expects 'subject_name' to be present directly on the student_subjects table.
ALTER TABLE student_subjects ADD COLUMN IF NOT EXISTS subject_name VARCHAR(255);

-- ==========================================
-- HALL TICKET REQUESTS TABLE
-- ==========================================
CREATE TABLE IF NOT EXISTS hall_ticket_requests (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    student_id VARCHAR(50) REFERENCES students(roll_number) ON DELETE CASCADE,
    student_name VARCHAR(255),
    department VARCHAR(100),
    college_class VARCHAR(20),
    section VARCHAR(10),
    status VARCHAR(50) DEFAULT 'Pending',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- ==========================================
-- ROW LEVEL SECURITY (RLS)
-- ==========================================
ALTER TABLE hall_ticket_requests ENABLE ROW LEVEL SECURITY;

-- Allow all authenticated users (students/faculty) to read hall ticket requests
CREATE POLICY "Enable read access for all users on hall_ticket_requests" 
    ON hall_ticket_requests FOR SELECT USING (true);

-- Allow all authenticated users to insert (students making requests)
CREATE POLICY "Enable insert access for all users on hall_ticket_requests" 
    ON hall_ticket_requests FOR INSERT WITH CHECK (true);

-- Allow all authenticated users to update (HOD approving/declining)
CREATE POLICY "Enable update access for all users on hall_ticket_requests" 
    ON hall_ticket_requests FOR UPDATE USING (true);

-- Allow all authenticated users to delete (cleanup)
CREATE POLICY "Enable delete access for all users on hall_ticket_requests" 
    ON hall_ticket_requests FOR DELETE USING (true);
