-- ==========================================
-- FIX 4: ROW LEVEL SECURITY POLICIES
-- ==========================================

-- Faculties
ALTER TABLE faculties ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Enable read access for all authenticated users" ON faculties;
DROP POLICY IF EXISTS "Enable read access for all users" ON faculties;
DROP POLICY IF EXISTS "Enable insert access for all users" ON faculties;
DROP POLICY IF EXISTS "Enable update access for all users" ON faculties;
DROP POLICY IF EXISTS "Enable delete access for all users" ON faculties;
CREATE POLICY "Enable read access for all users" ON faculties FOR SELECT USING (true);
CREATE POLICY "Enable insert access for all users" ON faculties FOR INSERT WITH CHECK (true);
CREATE POLICY "Enable update access for all users" ON faculties FOR UPDATE USING (true);
CREATE POLICY "Enable delete access for all users" ON faculties FOR DELETE USING (true);

-- Students
ALTER TABLE students ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Enable read access for all authenticated users" ON students;
DROP POLICY IF EXISTS "Enable update for students own record" ON students;
DROP POLICY IF EXISTS "Enable read access for all users" ON students;
DROP POLICY IF EXISTS "Enable insert access for all users" ON students;
DROP POLICY IF EXISTS "Enable update access for all users" ON students;
DROP POLICY IF EXISTS "Enable delete access for all users" ON students;
CREATE POLICY "Enable read access for all users" ON students FOR SELECT USING (true);
CREATE POLICY "Enable insert access for all users" ON students FOR INSERT WITH CHECK (true);
CREATE POLICY "Enable update access for all users" ON students FOR UPDATE USING (true);
CREATE POLICY "Enable delete access for all users" ON students FOR DELETE USING (true);

-- Subjects
ALTER TABLE subjects ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Enable read access for all users" ON subjects;
DROP POLICY IF EXISTS "Enable insert access for all users" ON subjects;
DROP POLICY IF EXISTS "Enable update access for all users" ON subjects;
DROP POLICY IF EXISTS "Enable delete access for all users" ON subjects;
CREATE POLICY "Enable read access for all users" ON subjects FOR SELECT USING (true);
CREATE POLICY "Enable insert access for all users" ON subjects FOR INSERT WITH CHECK (true);
CREATE POLICY "Enable update access for all users" ON subjects FOR UPDATE USING (true);
CREATE POLICY "Enable delete access for all users" ON subjects FOR DELETE USING (true);

-- Class Advisors
ALTER TABLE class_advisors ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Enable read access for all users" ON class_advisors;
DROP POLICY IF EXISTS "Enable insert access for all users" ON class_advisors;
DROP POLICY IF EXISTS "Enable update access for all users" ON class_advisors;
DROP POLICY IF EXISTS "Enable delete access for all users" ON class_advisors;
CREATE POLICY "Enable read access for all users" ON class_advisors FOR SELECT USING (true);
CREATE POLICY "Enable insert access for all users" ON class_advisors FOR INSERT WITH CHECK (true);
CREATE POLICY "Enable update access for all users" ON class_advisors FOR UPDATE USING (true);
CREATE POLICY "Enable delete access for all users" ON class_advisors FOR DELETE USING (true);

-- Requests
ALTER TABLE requests ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Enable read access for all users" ON requests;
DROP POLICY IF EXISTS "Enable insert access for all users" ON requests;
DROP POLICY IF EXISTS "Enable update access for all users" ON requests;
DROP POLICY IF EXISTS "Enable delete access for all users" ON requests;
CREATE POLICY "Enable read access for all users" ON requests FOR SELECT USING (true);
CREATE POLICY "Enable insert access for all users" ON requests FOR INSERT WITH CHECK (true);
CREATE POLICY "Enable update access for all users" ON requests FOR UPDATE USING (true);
CREATE POLICY "Enable delete access for all users" ON requests FOR DELETE USING (true);
