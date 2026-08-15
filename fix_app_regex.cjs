const fs = require('fs');
let content = fs.readFileSync('App.tsx', 'utf8');

content = content.replace(/supabase\.from\('students'\)\.select\(`\*`\),\s*supabase\.from\('faculty'\)\.select\(`\*`\),\s*supabase\.from\('principal'\)\.select\(`\*`\),\s*supabase\.from\('subjects'\)\.select\('\*'\),\s*supabase\.from\('faculty_class_mappings'\)\.select\('\*'\),\s*supabase\.from\('student_subjects'\)\.select\('\*'\),\s*supabase\.from\('gate_pass_requests'\)\.select\('\*'\),\s*supabase\.from\('fee_details'\)\.select\('\*'\)/g, 
  "supabase.from('students').select(`*, departments(department_code)`),\n          supabase.from('faculties').select(`*, departments!faculties_department_id_fkey(department_code)`),\n          supabase.from('faculties').select(`*, departments!faculties_department_id_fkey(department_code)`).eq('role', 'PRINCIPAL'),\n          supabase.from('subjects').select(`*, departments(department_code)`),\n          supabase.from('faculty_subject_mappings').select(`*, departments(department_code)`),\n          supabase.from('student_subjects').select('*'),\n          supabase.from('requests').select('*'),\n          supabase.from('fee_details').select('*'),\n          supabase.from('departments').select('*')"
);

const loginStart = content.indexOf("if (role === UserRole.PRINCIPAL) {");
const loginEnd = content.indexOf("} catch (err: any) {", loginStart);

if (loginStart !== -1 && loginEnd !== -1) {
    const before = content.substring(0, loginStart);
    const after = content.substring(loginEnd);
    content = before + "const user = await loginUser(role, id, password);\n      onLogin(user);\n    " + after;
}

fs.writeFileSync('App.tsx', content);
console.log('Fixed with regex and substring!');
