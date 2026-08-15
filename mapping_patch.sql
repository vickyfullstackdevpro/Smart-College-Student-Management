-- Drop the unique constraint that limits a class to one advisor
ALTER TABLE class_advisors DROP CONSTRAINT IF EXISTS class_advisors_department_id_year_section_key;

-- Add subject_id to class_advisors so we can map faculties to specific subjects for a class
ALTER TABLE class_advisors ADD COLUMN IF NOT EXISTS subject_id UUID REFERENCES subjects(subject_id) ON DELETE CASCADE;
