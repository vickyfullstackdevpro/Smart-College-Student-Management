CREATE OR REPLACE VIEW students AS
SELECT user_id as id, student_reg_no as reg_no, full_name as name, student_email as email, dob::text as dob, cgpa as performance_score, attendance_percentage as attendance, 'CSE' as department, section,
  CASE current_year WHEN 1 THEN 'I Year' WHEN 2 THEN 'II Year' WHEN 3 THEN 'III Year' WHEN 4 THEN 'IV Year' ELSE 'I Year' END as college_class
FROM cs_students
UNION ALL
SELECT user_id as id, student_reg_no as reg_no, full_name as name, student_email as email, dob::text as dob, cgpa as performance_score, attendance_percentage as attendance, 'Mechanical' as department, section,
  CASE current_year WHEN 1 THEN 'I Year' WHEN 2 THEN 'II Year' WHEN 3 THEN 'III Year' WHEN 4 THEN 'IV Year' ELSE 'I Year' END as college_class
FROM mech_students
UNION ALL
SELECT user_id as id, student_reg_no as reg_no, full_name as name, student_email as email, dob::text as dob, cgpa as performance_score, attendance_percentage as attendance, 'Electrical & Electronics' as department, section,
  CASE current_year WHEN 1 THEN 'I Year' WHEN 2 THEN 'II Year' WHEN 3 THEN 'III Year' WHEN 4 THEN 'IV Year' ELSE 'I Year' END as college_class
FROM eee_students
UNION ALL
SELECT user_id as id, student_reg_no as reg_no, full_name as name, student_email as email, dob::text as dob, cgpa as performance_score, attendance_percentage as attendance, 'Civil' as department, section,
  CASE current_year WHEN 1 THEN 'I Year' WHEN 2 THEN 'II Year' WHEN 3 THEN 'III Year' WHEN 4 THEN 'IV Year' ELSE 'I Year' END as college_class
FROM ce_students
UNION ALL
SELECT user_id as id, student_reg_no as reg_no, full_name as name, student_email as email, dob::text as dob, cgpa as performance_score, attendance_percentage as attendance, 'Electronics & Comm' as department, section,
  CASE current_year WHEN 1 THEN 'I Year' WHEN 2 THEN 'II Year' WHEN 3 THEN 'III Year' WHEN 4 THEN 'IV Year' ELSE 'I Year' END as college_class
FROM ece_students
UNION ALL
SELECT user_id as id, student_reg_no as reg_no, full_name as name, student_email as email, dob::text as dob, cgpa as performance_score, attendance_percentage as attendance, 'Information Technology' as department, section,
  CASE current_year WHEN 1 THEN 'I Year' WHEN 2 THEN 'II Year' WHEN 3 THEN 'III Year' WHEN 4 THEN 'IV Year' ELSE 'I Year' END as college_class
FROM it_students
UNION ALL
SELECT user_id as id, student_reg_no as reg_no, full_name as name, student_email as email, dob::text as dob, cgpa as performance_score, attendance_percentage as attendance, 'AI & ML' as department, section,
  CASE current_year WHEN 1 THEN 'I Year' WHEN 2 THEN 'II Year' WHEN 3 THEN 'III Year' WHEN 4 THEN 'IV Year' ELSE 'I Year' END as college_class
FROM ai_students
UNION ALL
SELECT user_id as id, student_reg_no as reg_no, full_name as name, student_email as email, dob::text as dob, cgpa as performance_score, attendance_percentage as attendance, 'Cyber Security' as department, section,
  CASE current_year WHEN 1 THEN 'I Year' WHEN 2 THEN 'II Year' WHEN 3 THEN 'III Year' WHEN 4 THEN 'IV Year' ELSE 'I Year' END as college_class
FROM cy_students
UNION ALL
SELECT user_id as id, student_reg_no as reg_no, full_name as name, student_email as email, dob::text as dob, cgpa as performance_score, attendance_percentage as attendance, 'Biotechnology' as department, section,
  CASE current_year WHEN 1 THEN 'I Year' WHEN 2 THEN 'II Year' WHEN 3 THEN 'III Year' WHEN 4 THEN 'IV Year' ELSE 'I Year' END as college_class
FROM bt_students
UNION ALL
SELECT user_id as id, student_reg_no as reg_no, full_name as name, student_email as email, dob::text as dob, cgpa as performance_score, attendance_percentage as attendance, 'Business Administration' as department, section,
  CASE current_year WHEN 1 THEN 'I Year' WHEN 2 THEN 'II Year' WHEN 3 THEN 'III Year' WHEN 4 THEN 'IV Year' ELSE 'I Year' END as college_class
FROM bba_students;
