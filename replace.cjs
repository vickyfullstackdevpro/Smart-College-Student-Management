const fs = require('fs');

let content = fs.readFileSync('App.tsx', 'utf8');
const tempComponents = fs.readFileSync('TempComponents.tsx', 'utf8');
const tempLines = tempComponents.split('\n');
const componentsCode = tempLines.slice(4).join('\n'); // skip imports

// 1. Update imports
content = content.replace(
  "import { loginUser, addStudentToDB, addFacultyToDB, updateStudentProfile, updateRequestStatus, upsertStudentSubjectNoDue, fetchHallTicketRequests, createHallTicketRequest, updateHallTicketRequestStatus } from './services/supabaseApi';",
  "import { loginUser, addStudentToDB, addFacultyToDB, updateStudentProfile, updateRequestStatus, upsertStudentSubjectNoDue, fetchHallTicketRequests, createHallTicketRequest, updateHallTicketRequestStatus, updateFacultyTimetable, updateSaturdayMapping } from './services/supabaseApi';"
);
content = content.replace(
  "import { LogIn, UserPlus, Users, FileText, Activity, Upload, LogOut, CheckCircle, AlertCircle, Plus, MessageSquare, Trash2, Phone, Mail, ArrowLeft, X, Check, XCircle, Folder, Link as LinkIcon, Edit3, User as UserIcon, Settings, BookOpen, MapPin, Eye, EyeOff, Bot, Send, UserCheck, ShieldCheck, FileCheck, Ticket, ChevronLeft } from 'lucide-react';",
  "import { LogIn, UserPlus, Users, FileText, Activity, Upload, LogOut, CheckCircle, AlertCircle, Plus, MessageSquare, Trash2, Phone, Mail, ArrowLeft, X, Check, XCircle, Folder, Link as LinkIcon, Edit3, User as UserIcon, Settings, BookOpen, MapPin, Eye, EyeOff, Bot, Send, UserCheck, ShieldCheck, FileCheck, Ticket, ChevronLeft, Calendar, Clock, Save } from 'lucide-react';"
);

// 2. Insert components before Main App Shell
content = content.replace(
  "// 6. Main App Shell",
  componentsCode + "\n\n// 6. Main App Shell"
);

// 3. Update view state
content = content.replace(
  "const [view, setView] = useState<'profile' | 'home' | 'manage' | 'attendance' | 'faculty_list' | 'students' | 'subjects' | 'mappings' | 'requests' | 'ai_chat' | 'no_dues' | 'hall_tickets' | 'warden_hostel' | 'office_mgmt'>('home');",
  "const [view, setView] = useState<'profile' | 'home' | 'manage' | 'attendance' | 'faculty_list' | 'students' | 'subjects' | 'mappings' | 'requests' | 'ai_chat' | 'no_dues' | 'hall_tickets' | 'warden_hostel' | 'office_mgmt' | 'timetable' | 'status'>('home');"
);
content = content.replace(
  "const [view, setView] = useState<'home' | 'requests' | 'no_dues'>('home');",
  "const [view, setView] = useState<'home' | 'requests' | 'no_dues' | 'status'>('home');"
);

// 4. Update FacultyDashboard rendering
content = content.replace(
  "    if (view === 'ai_chat') return <Chatbot students={students} facultyList={facultyList} />;\n    if (view === 'warden_hostel' && (user as Faculty).facultyRole === FacultyRole.WARDEN) return renderWardenHostel();",
  "    if (view === 'ai_chat') return <Chatbot students={students} facultyList={facultyList} />;\n    if (view === 'timetable') return <TimetableEditor user={user} departments={departments} showSuccess={showSuccess} showError={showError} />;\n    if (view === 'status') return <StatusViewer facultyList={facultyList} departments={departments} />;\n    if (view === 'warden_hostel' && (user as Faculty).facultyRole === FacultyRole.WARDEN) return renderWardenHostel();"
);

// 5. Update StudentDashboard rendering
content = content.replace(
  "      {view === 'home' && renderHome()}\n      {view === 'requests' && renderRequests()}\n      {view === 'no_dues' && renderNoDues()}",
  "      {view === 'home' && renderHome()}\n      {view === 'requests' && renderRequests()}\n      {view === 'no_dues' && renderNoDues()}\n      {view === 'status' && <StatusViewer facultyList={facultyList} departments={departments} />}"
);

// 6. Sidebar buttons Faculty
content = content.replace(
  "           <button \n             onClick={() => setView('ai_chat')} \n             className={`px-4 py-2 rounded-md text-sm font-medium transition flex-1 sm:flex-none ${view === 'ai_chat' ? 'bg-indigo-100 text-indigo-700' : 'text-gray-500 hover:text-gray-900'}`}\n           >\n             <MessageSquare size={16} className=\"inline mr-2\"/> AI Chat\n           </button>\n        </div>",
  "           <button \n             onClick={() => setView('ai_chat')} \n             className={`px-4 py-2 rounded-md text-sm font-medium transition flex-1 sm:flex-none ${view === 'ai_chat' ? 'bg-indigo-100 text-indigo-700' : 'text-gray-500 hover:text-gray-900'}`}\n           >\n             <MessageSquare size={16} className=\"inline mr-2\"/> AI Chat\n           </button>\n           <button \n             onClick={() => setView('timetable')} \n             className={`px-4 py-2 rounded-md text-sm font-medium transition flex-1 sm:flex-none ${view === 'timetable' ? 'bg-indigo-100 text-indigo-700' : 'text-gray-500 hover:text-gray-900'}`}\n           >\n             <Calendar size={16} className=\"inline mr-2\"/> Time Table\n           </button>\n           <button \n             onClick={() => setView('status')} \n             className={`px-4 py-2 rounded-md text-sm font-medium transition flex-1 sm:flex-none ${view === 'status' ? 'bg-indigo-100 text-indigo-700' : 'text-gray-500 hover:text-gray-900'}`}\n           >\n             <Clock size={16} className=\"inline mr-2\"/> Status\n           </button>\n        </div>"
);

// 7. Sidebar buttons Student
content = content.replace(
  "          <button onClick={() => setView('no_dues')} className={`px-4 py-2 rounded-md text-sm font-bold transition ${view === 'no_dues' ? 'bg-indigo-600 text-white shadow-md' : 'text-gray-500 hover:text-gray-900'}`}>No Dues</button>\n        </div>",
  "          <button onClick={() => setView('no_dues')} className={`px-4 py-2 rounded-md text-sm font-bold transition ${view === 'no_dues' ? 'bg-indigo-600 text-white shadow-md' : 'text-gray-500 hover:text-gray-900'}`}>No Dues</button>\n          <button onClick={() => setView('status')} className={`px-4 py-2 rounded-md text-sm font-bold transition ${view === 'status' ? 'bg-indigo-600 text-white shadow-md' : 'text-gray-500 hover:text-gray-900'}`}>Status</button>\n        </div>"
);

// 8. Add `departments` to Dashboards Props
content = content.replace(
  "    classAdvisors: ClassAdvisorMapping[], setClassAdvisors: React.Dispatch<React.SetStateAction<ClassAdvisorMapping[]>>,\n    transactions: Transaction[], setTransactions: React.Dispatch<React.SetStateAction<Transaction[]>>,\n    showSuccess: (msg: string) => void, showError: (msg: string) => void\n  }) => {",
  "    classAdvisors: ClassAdvisorMapping[], setClassAdvisors: React.Dispatch<React.SetStateAction<ClassAdvisorMapping[]>>,\n    transactions: Transaction[], setTransactions: React.Dispatch<React.SetStateAction<Transaction[]>>,\n    departments: DepartmentData[], setDepartments: React.Dispatch<React.SetStateAction<DepartmentData[]>>,\n    showSuccess: (msg: string) => void, showError: (msg: string) => void\n  }) => {"
);
content = content.replace(
  "    studentSubjects: StudentSubject[], hallTicketRequests: HallTicketRequest[], setHallTicketRequests: React.Dispatch<React.SetStateAction<HallTicketRequest[]>>,\n    showSuccess: (msg: string) => void, showError: (msg: string) => void, facultyMappings: FacultyClassMapping[], subjects: Subject[]\n  }) => {",
  "    studentSubjects: StudentSubject[], hallTicketRequests: HallTicketRequest[], setHallTicketRequests: React.Dispatch<React.SetStateAction<HallTicketRequest[]>>,\n    showSuccess: (msg: string) => void, showError: (msg: string) => void, facultyMappings: FacultyClassMapping[], subjects: Subject[], departments: DepartmentData[]\n  }) => {"
);
content = content.replace(
  "            setTransactions={setTransactions}\n            showSuccess={showSuccess}",
  "            setTransactions={setTransactions}\n            departments={departments}\n            setDepartments={setDepartments}\n            showSuccess={showSuccess}"
);
content = content.replace(
  "            facultyMappings={facultyMappings}\n            subjects={subjects}\n            showSuccess={showSuccess}",
  "            facultyMappings={facultyMappings}\n            subjects={subjects}\n            departments={departments}\n            showSuccess={showSuccess}"
);

// 9. Main App state and loadData (departments)
content = content.replace(
  "const [gatePassRequests, setGatePassRequests] = useState<GatePassRequest[]>([]);",
  "const [gatePassRequests, setGatePassRequests] = useState<GatePassRequest[]>([]);\n  const [departments, setDepartments] = useState<DepartmentData[]>([]);"
);

content = content.replace(
  "          { data: gpass }, { data: fees }\n        ] = await Promise.all([\n          supabase.from('students').select(`*, departments(department_code)`),\n          supabase.from('faculties').select(`*, departments!faculties_department_id_fkey(department_code)`),\n          supabase.from('faculties').select(`*, departments!faculties_department_id_fkey(department_code)`).eq('role', 'PRINCIPAL'),\n          supabase.from('subjects').select(`*, departments(department_code)`),\n          supabase.from('faculty_subject_mappings').select(`*, departments(department_code)`),\n          supabase.from('student_subjects').select('*'),\n          supabase.from('requests').select('*'),\n          supabase.from('fee_details').select('*')\n        ]);",
  "          { data: gpass }, { data: fees }, { data: depts }\n        ] = await Promise.all([\n          supabase.from('students').select(`*, departments(department_code)`),\n          supabase.from('faculties').select(`*, departments!faculties_department_id_fkey(department_code)`),\n          supabase.from('faculties').select(`*, departments!faculties_department_id_fkey(department_code)`).eq('role', 'PRINCIPAL'),\n          supabase.from('subjects').select(`*, departments(department_code)`),\n          supabase.from('faculty_subject_mappings').select(`*, departments(department_code)`),\n          supabase.from('student_subjects').select('*'),\n          supabase.from('requests').select('*'),\n          supabase.from('fee_details').select('*'),\n          supabase.from('departments').select('*')\n        ]);"
);

content = content.replace(
  "if (fa) setFacultyList(fa.map((f: any) => ({ ...f, id: f.faculty_id, name: f.full_name, department: f.departments?.department_code || f.department_id, facultyRole: f.role === 'HOD' ? FacultyRole.HOD : FacultyRole.PROFESSOR, academicDetails: f.academic_details })));\n        if (pr && pr.length > 0) setPrincipal({ ...pr[0], id: pr[0].faculty_id, name: pr[0].full_name });\n        if (sub) setSubjects(sub.map((s: any) => ({",
  "if (fa) setFacultyList(fa.map((f: any) => ({ ...f, id: f.faculty_id, name: f.full_name, department: f.departments?.department_code || f.department_id, facultyRole: f.role === 'HOD' ? FacultyRole.HOD : FacultyRole.PROFESSOR, academicDetails: f.academic_details, timetable: f.timetable })));\n        if (pr && pr.length > 0) setPrincipal({ ...pr[0], id: pr[0].faculty_id, name: pr[0].full_name });\n        if (depts) setDepartments(depts.map((d: any) => ({ id: d.id, departmentCode: d.department_code, departmentName: d.department_name, saturdayMapping: d.saturday_mapping })));\n        if (sub) setSubjects(sub.map((s: any) => ({"
);

fs.writeFileSync('App.tsx', content);
console.log("Done");
