-- Create the new table for Faculty Subject Mappings
CREATE TABLE IF NOT EXISTS faculty_subject_mappings (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    faculty_id VARCHAR(50) REFERENCES faculties(faculty_id) ON DELETE CASCADE,
    subject_id UUID REFERENCES subjects(subject_id) ON DELETE CASCADE,
    department_id UUID REFERENCES departments(id) ON DELETE CASCADE,
    year VARCHAR(50) NOT NULL,
    section VARCHAR(10) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Enable Row Level Security (RLS)
ALTER TABLE faculty_subject_mappings ENABLE ROW LEVEL SECURITY;

-- Create policy to allow all authenticated users to read mappings
CREATE POLICY "Enable read access for all to faculty_subject_mappings" ON faculty_subject_mappings
    FOR SELECT USING (true);

-- Create policy to allow all authenticated users to insert/update/delete mappings
-- Note: You might want to restrict this to HODs/Admins in a real production app.
CREATE POLICY "Enable all access for all to faculty_subject_mappings" ON faculty_subject_mappings
    FOR ALL USING (true) WITH CHECK (true);
