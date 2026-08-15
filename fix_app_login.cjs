const fs = require('fs');
let content = fs.readFileSync('App.tsx', 'utf8');

// 1. Update loadData tables
content = content.replace(
  "          supabase.from('students').select(`*, departments(department_code)`),\n          supabase.from('faculty').select(`*`),\n          supabase.from('principal').select(`*`),\n          supabase.from('subjects').select('*'),\n          supabase.from('faculty_class_mappings').select('*'),\n          supabase.from('student_subjects').select('*'),\n          supabase.from('gate_pass_requests').select('*'),\n          supabase.from('fee_details').select('*'),\n          supabase.from('departments').select('*')",
  "          supabase.from('students').select(`*, departments(department_code)`),\n          supabase.from('faculties').select(`*, departments!faculties_department_id_fkey(department_code)`),\n          supabase.from('faculties').select(`*, departments!faculties_department_id_fkey(department_code)`).eq('role', 'PRINCIPAL'),\n          supabase.from('subjects').select(`*, departments(department_code)`),\n          supabase.from('faculty_subject_mappings').select(`*, departments(department_code)`),\n          supabase.from('student_subjects').select('*'),\n          supabase.from('requests').select('*'),\n          supabase.from('fee_details').select('*'),\n          supabase.from('departments').select('*')"
);

// Fallback in case the earlier replacement in replace.cjs didn't match perfectly, replace old array:
content = content.replace(
  "          supabase.from('students').select(`*`),\n          supabase.from('faculty').select(`*`),\n          supabase.from('principal').select(`*`),\n          supabase.from('subjects').select('*'),\n          supabase.from('faculty_class_mappings').select('*'),\n          supabase.from('student_subjects').select('*'),\n          supabase.from('gate_pass_requests').select('*'),\n          supabase.from('fee_details').select('*')",
  "          supabase.from('students').select(`*, departments(department_code)`),\n          supabase.from('faculties').select(`*, departments!faculties_department_id_fkey(department_code)`),\n          supabase.from('faculties').select(`*, departments!faculties_department_id_fkey(department_code)`).eq('role', 'PRINCIPAL'),\n          supabase.from('subjects').select(`*, departments(department_code)`),\n          supabase.from('faculty_subject_mappings').select(`*, departments(department_code)`),\n          supabase.from('student_subjects').select('*'),\n          supabase.from('requests').select('*'),\n          supabase.from('fee_details').select('*')"
);


// 2. Fix Login Logic
const oldLoginLogic = `    try {
      if (role === UserRole.PRINCIPAL) {
        const { data, error } = await supabase.from('principal').select('*').eq('username', id).eq('password_hash', password).single();
        if (data) onLogin({ ...data, id: data.id, name: data.name, role: data.role });
        else setError('Invalid Principal credentials');
      } else if (role === UserRole.FACULTY) {
        const { data, error } = await supabase.from('faculty').select('*').eq('username', id).eq('password_hash', password).single();
        if (data) onLogin({ ...data, id: data.id, name: data.name, role: data.role, facultyRole: data.faculty_role });
        else setError('Invalid Faculty credentials');
      } else {
        const { data, error } = await supabase.from('students').select('*').eq('reg_no', id).single();
        if (data) {
          if (data.dob && data.dob.replace(/-/g, '') === password) {
             onLogin({ ...data, id: data.id, name: data.name, role: data.role, regNo: data.reg_no, rollNo: data.roll_no, collegeClass: data.college_class, residentialStatus: data.residential_status, performanceScore: data.performance_score });
          } else {
             setError('Invalid Student password (DOB: DDMMYYYY)');
          }
        } else {
          setError('Invalid Student ID');
        }
      }
    } catch (err: any) {`;

const newLoginLogic = `    try {
      const user = await loginUser(role, id, password);
      onLogin(user);
    } catch (err: any) {`;

content = content.replace(oldLoginLogic, newLoginLogic);

fs.writeFileSync('App.tsx', content);
console.log('App.tsx fixed successfully');
