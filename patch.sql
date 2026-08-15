
-- ==========================================
-- FIX 1: MISSING TABLES (fee_details, student_subjects)
-- ==========================================
CREATE TABLE fee_details (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    student_id VARCHAR(50) REFERENCES students(roll_number) ON DELETE CASCADE,
    description VARCHAR(255) NOT NULL,
    amount DECIMAL(10,2) NOT NULL,
    status VARCHAR(50) DEFAULT 'Pending',
    date DATE
);

CREATE TABLE student_subjects (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    student_id VARCHAR(50) REFERENCES students(roll_number) ON DELETE CASCADE,
    subject_id UUID REFERENCES subjects(subject_id) ON DELETE CASCADE,
    is_arrear BOOLEAN DEFAULT false,
    no_due_status VARCHAR(50) DEFAULT 'Pending'
);

-- ==========================================
-- FIX 2: ROW LEVEL SECURITY FOR AUTHENTICATION
-- ==========================================
-- Since Supabase client logs in using Anon key FIRST, we MUST allow anon read access to verify credentials.
CREATE POLICY "Enable read access for all users" ON faculties FOR SELECT USING (true);
CREATE POLICY "Enable read access for all users" ON departments FOR SELECT USING (true);
CREATE POLICY "Enable read access for all users" ON subjects FOR SELECT USING (true);
CREATE POLICY "Enable read access for all users" ON class_advisors FOR SELECT USING (true);
CREATE POLICY "Enable read access for all users" ON fee_details FOR SELECT USING (true);
CREATE POLICY "Enable read access for all users" ON student_subjects FOR SELECT USING (true);
