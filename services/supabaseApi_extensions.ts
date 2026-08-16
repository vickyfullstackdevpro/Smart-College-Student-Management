
// --- PENDING REGISTRATIONS API ---
import { PendingRequest, Subject } from '../types';
import { supabase } from '../supabase';
import { isSupabaseConfigured, addStudentToDB, addFacultyToDB } from './supabaseApi';

export const submitRegistrationRequest = async (req: PendingRequest) => {
  if (!isSupabaseConfigured()) throw new Error('Supabase not configured');
  
  // Find department ID if department exists
  let deptId = null;
  if (req.department) {
    const { data: deptData } = await supabase.from('departments').select('id').eq('department_code', req.department).single();
    if (deptData) deptId = deptData.id;
  }

  const { error } = await supabase.from('pending_registrations').insert({
    name: req.name,
    role: req.role,
    username: req.username || req.regNo, // store regNo in username for students
    password: req.password,
    department_id: deptId,
    section: req.section,
    college_class: req.collegeClass,
    dob: req.dob,
    email: req.email,
    phone: req.phone,
    gender: req.gender,
    residential_status: req.residentialStatus,
    faculty_role: req.facultyRole
  });

  if (error) throw new Error('Failed to submit registration request: ' + error.message);
};

export const fetchPendingRegistrations = async () => {
  if (!isSupabaseConfigured()) return [];
  const { data, error } = await supabase.from('pending_registrations').select('*, departments(department_code)').eq('status', 'Pending');
  if (error) throw new Error('Failed to fetch registrations: ' + error.message);
  
  return data.map(d => ({
    id: d.id,
    name: d.name,
    role: d.role,
    username: d.role === 'FACULTY' ? d.username : undefined,
    regNo: d.role === 'STUDENT' ? d.username : undefined,
    password: d.password,
    department: d.departments?.department_code,
    section: d.section,
    collegeClass: d.college_class,
    dob: d.dob,
    email: d.email,
    phone: d.phone,
    gender: d.gender,
    residentialStatus: d.residential_status,
    facultyRole: d.faculty_role
  }));
};

export const approveRegistration = async (id: string, req: PendingRequest) => {
  if (!isSupabaseConfigured()) throw new Error('Supabase not configured');
  
  // Update status in pending_registrations
  const { error: updateError } = await supabase.from('pending_registrations').update({ status: 'Approved' }).eq('id', id);
  if (updateError) throw new Error('Failed to approve registration: ' + updateError.message);
  
  // Insert into actual table based on role
  if (req.role === 'STUDENT') {
    await addStudentToDB({
      id: `STU${Date.now()}`,
      studentRegNo: req.regNo!,
      name: req.name,
      department: req.department!,
      section: req.section!,
      collegeClass: req.collegeClass || 'I Year',
      dob: req.dob!,
      bloodGroup: 'O+',
      contactNo: req.phone || '',
      email: req.email || '',
      fatherName: 'Unknown',
      motherName: 'Unknown',
      guardianContact: '0000000000',
      address: 'Unknown',
      fees: [],
      gatePassHistory: [],
      outpassHistory: [],
      gender: req.gender!,
      residentialStatus: req.residentialStatus!,
      profileImageUrl: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?auto=format&fit=crop&q=80&w=150&h=150',
      subjects: [],
      cgpa: 0,
      attendancePercentage: 0,
      internalMarks: [],
      semesterPerformance: []
    });
  } else if (req.role === 'FACULTY') {
    await addFacultyToDB({
      id: `FAC${Date.now()}`,
      name: req.name,
      username: req.username!,
      password: req.password!,
      facultyRole: req.facultyRole!,
      department: req.department!,
      handledSubjects: [],
      qualification: 'Master Degree',
      experienceYears: 0,
      joiningDate: new Date().toISOString().split('T')[0],
      phone: req.phone || '',
      assignedClasses: []
    });
  }
};

export const rejectRegistration = async (id: string) => {
  if (!isSupabaseConfigured()) throw new Error('Supabase not configured');
  const { error } = await supabase.from('pending_registrations').update({ status: 'Rejected' }).eq('id', id);
  if (error) throw new Error('Failed to reject registration: ' + error.message);
};

export const addSubjectToDB = async (subject: Subject) => {
  if (!isSupabaseConfigured()) throw new Error('Supabase not configured');
  
  let deptId = null;
  if (subject.department) {
    const { data: deptData } = await supabase.from('departments').select('id').eq('department_code', subject.department).single();
    if (deptData) deptId = deptData.id;
  }

  const { error } = await supabase.from('subjects').insert({
    subject_code: subject.code,
    subject_name: subject.name,
    department_id: deptId,
    semester: parseInt(subject.semester) || 1,
    credits: 3 // Default
  });
  if (error) throw new Error('Failed to add subject: ' + error.message);
};

export const addClassAdvisorMappingToDB = async (facultyId: string, department: string, collegeClass: string, section: string, subjectId: string) => {
  if (!isSupabaseConfigured()) throw new Error('Supabase not configured');
  
  let deptId = null;
  if (department) {
    const { data: deptData } = await supabase.from('departments').select('id').eq('department_code', department).single();
    if (deptData) deptId = deptData.id;
  }

  const { error } = await supabase.from('faculty_subject_mappings').insert({
    department_id: deptId,
    year: collegeClass,
    section: section,
    faculty_id: facultyId,
    subject_id: subjectId
  });
  if (error) throw new Error('Failed to map faculty: ' + error.message);

  // Fetch subject name
  const { data: subj } = await supabase.from('subjects').select('subject_name').eq('subject_id', subjectId).single();
  const subjectName = subj?.subject_name || 'Unknown Subject';

  // Fetch all students in this class
  const { data: students } = await supabase.from('students')
    .select('roll_number')
    .eq('department_id', deptId)
    .eq('year', collegeClass)
    .eq('section', section);

  // Insert PENDING records for all students
  if (students && students.length > 0) {
    const studentSubjects = students.map((st: any) => ({
      student_id: st.roll_number,
      subject_id: subjectId,
      subject_name: subjectName,
      faculty_id: facultyId,
      no_due_status: 'PENDING'
    }));

    await supabase.from('student_subjects').upsert(studentSubjects, { onConflict: 'student_id, subject_id' });
  }
};

export const addStudentRequestToDB = async (req: any) => {
  if (!isSupabaseConfigured()) throw new Error('Supabase not configured');
  
  const { error } = await supabase.from('requests').insert({
    student_roll_number: req.studentId,
    request_type: req.type,
    reason: req.reason,
    date: req.date,
    status: req.status,
    hod_approval: req.hodApproval,
    warden_approval: req.wardenApproval
  });
  if (error) throw new Error('Failed to send request: ' + error.message);
};
