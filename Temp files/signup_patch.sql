-- ==========================================
-- FIX 3: PENDING REGISTRATIONS FOR SIGNUP
-- ==========================================
CREATE TABLE pending_registrations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(255) NOT NULL,
    role VARCHAR(50) NOT NULL,
    username VARCHAR(50), -- Used for Faculty (or Student Reg No)
    password VARCHAR(255),
    department_id UUID REFERENCES departments(id) ON DELETE CASCADE,
    section VARCHAR(10),
    college_class VARCHAR(20),
    dob VARCHAR(20),
    email VARCHAR(255),
    phone VARCHAR(20),
    gender VARCHAR(20),
    residential_status VARCHAR(50),
    faculty_role VARCHAR(50),
    status VARCHAR(50) DEFAULT 'Pending',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- RLS for pending_registrations
ALTER TABLE pending_registrations ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Enable insert access for all users" ON pending_registrations FOR INSERT WITH CHECK (true);
CREATE POLICY "Enable read access for all users" ON pending_registrations FOR SELECT USING (true);
CREATE POLICY "Enable update access for all users" ON pending_registrations FOR UPDATE USING (true);
CREATE POLICY "Enable delete access for all users" ON pending_registrations FOR DELETE USING (true);
