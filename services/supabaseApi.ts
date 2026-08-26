/// <reference types="vite/client" />
import { supabase } from '../supabase';
import { UserRole, Student, Faculty, Principal, GatePassRequest, PendingRequest, RequestStatus, StudentSubject, HallTicketRequest, NoDueStatus, PaperType, FacultyRole, ResidentialStatus } from '../types';

// Check if Supabase is configured
export const isSupabaseConfigured = () => {
  return !!import.meta.env.VITE_SUPABASE_URL && !!import.meta.env.VITE_SUPABASE_ANON_KEY;
};

export const fetchStudents = async (): Promise<Student[]> => {
  if (!isSupabaseConfigured()) return [];
  
  const { data, error } = await supabase
    .from('students')
    .select('*, users(*)');
    
  if (error) {
    console.error("Error fetching students:", error);
    return [];
  }
  
  return data.map((s: any) => ({
    ...s,
    ...s.users,
    role: UserRole.STUDENT,
    id: s.id
  })) as unknown as Student[];
};

export const fetchFaculty = async (): Promise<Faculty[]> => {
  if (!isSupabaseConfigured()) return [];
  
  const { data, error } = await supabase
    .from('faculties')
    .select('*, users(*)');
    
  if (error) {
    console.error("Error fetching faculty:", error);
    return [];
  }
  
  return data.map((f: any) => ({
    ...f,
    ...f.users,
    role: UserRole.FACULTY,
    id: f.id
  })) as unknown as Faculty[];
};

// --- AUTHENTICATION ---

export const loginUser = async (role: UserRole, idStr: string, passwordStr: string) => {
  if (!isSupabaseConfigured()) throw new Error("Supabase not configured");

  if (role === UserRole.STUDENT) {
    const { data: authData, error: authError } = await supabase
      .from('students')
      .select('*, departments(*)')
      .eq('user_id', idStr)
      .eq('password_hash', passwordStr)
      .single();
      
    if (authError || !authData) throw new Error("Invalid Student credentials");
    
    return {
      id: authData.roll_number,
      userId: authData.user_id,
      rollNo: authData.roll_number,
      studentRegNo: authData.roll_number,
      name: authData.full_name,
      role: UserRole.STUDENT,
      department: authData.departments?.department_code || 'Unknown',
      collegeClass: authData.year,
      section: authData.section,
      residentialStatus: authData.accommodation_type === 'hosteler' ? ResidentialStatus.HOSTELER : ResidentialStatus.DAY_SCHOLAR,
      email: authData.email,
      phone: authData.phone,
      mustChangePassword: authData.must_change_password,
      bloodGroup: authData.blood_group,
      roomNumber: authData.room_number,
      busNumber: authData.bus_number,
      currentAddress: authData.address,
      fatherName: authData.parent_names,
      guardianContact: authData.parent_phone_numbers,
    } as unknown as Student;
  } 
  else if (role === UserRole.FACULTY || role === UserRole.WARDEN || role === UserRole.PRINCIPAL) {
    const { data: authData, error: authError } = await supabase
      .from('faculties')
      .select('*, departments!faculties_department_id_fkey(*)')
      .eq('user_id', idStr)
      .eq('password_hash', passwordStr)
      .single();

    if (authError || !authData) throw new Error("Invalid Faculty credentials");
    
    if (role === UserRole.PRINCIPAL && authData.role !== 'PRINCIPAL') {
        throw new Error("Invalid Principal credentials");
    }

    return {
      id: authData.faculty_id,
      userId: authData.user_id,
      facultyId: authData.faculty_id,
      name: authData.full_name,
      role: authData.role === 'PRINCIPAL' ? UserRole.PRINCIPAL : UserRole.FACULTY,
      facultyRole: authData.role === 'HOD' ? FacultyRole.HOD : FacultyRole.PROFESSOR,
      department: authData.departments?.department_code || 'Unknown',
      email: authData.email,
      phone: authData.phone,
      mustChangePassword: authData.must_change_password,
      username: authData.user_id,
      academicDetails: authData.qualification,
      experienceYears: authData.experience_years,
      joiningDate: authData.joining_date,
    } as unknown as Faculty;
  }
  
  throw new Error("Invalid role specified");
};

export const changePassword = async (role: UserRole, idStr: string, newPassword: string) => {
  if (!isSupabaseConfigured()) throw new Error('Supabase not configured');
  const table = (role === UserRole.STUDENT) ? 'students' : 'faculties';
  const { error } = await supabase.from(table).update({ password_hash: newPassword, must_change_password: false }).eq('user_id', idStr);
  if (error) throw new Error('Failed to change password');
};

// --- REQUESTS (GATE PASS / OUTPASS) ---

export const fetchGatePassRequests = async (): Promise<GatePassRequest[]> => {
  if (!isSupabaseConfigured()) return [];
  
  const { data, error } = await supabase
    .from('requests')
    .select('*, students(full_name, year, section, departments(department_code))')
    .order('created_at', { ascending: false });
    
  if (error) {
    console.error("Error fetching requests:", error);
    return [];
  }
  
  return data.map((req: any) => ({
    id: req.request_id,
    studentId: req.student_roll_number,
    studentName: req.students?.full_name || 'Unknown',
    facultyId: req.faculty_id,
    targetRole: req.target_role,
    type: req.request_type,
    reason: req.reason,
    date: req.date,
    status: req.status,
    hodApproval: req.hod_approval,
    wardenApproval: req.warden_approval,
    createdAt: req.created_at,
    department: req.students?.departments?.department_code,
    collegeClass: req.students?.year,
    section: req.students?.section
  }));
};

export const createGatePassRequest = async (req: GatePassRequest) => {
  if (!isSupabaseConfigured()) return req;
  
  const { data, error } = await supabase
    .from('requests')
    .insert([{
      student_roll_number: req.studentId || null,
      faculty_id: req.facultyId || null,
      target_role: req.targetRole || null,
      request_type: req.type,
      reason: req.reason,
      date: req.date,
      status: req.status,
      hod_approval: req.hodApproval,
      warden_approval: req.wardenApproval
    }])
    .select('*, students(full_name, year, section, departments(department_code))')
    .single();
    
  if (error) throw error;
  
  return {
    id: data.request_id,
    studentId: data.student_roll_number,
    studentName: data.students?.full_name || req.studentName,
    facultyId: (data as any).faculty_id,
    targetRole: (data as any).target_role,
    type: data.request_type,
    reason: data.reason,
    date: data.date,
    status: data.status,
    hodApproval: data.hod_approval,
    wardenApproval: data.warden_approval,
    createdAt: data.created_at,
    department: data.students?.departments?.department_code || req.department,
    collegeClass: data.students?.year || req.collegeClass,
    section: data.students?.section || req.section
  } as GatePassRequest;
};

export const updateRequestStatus = async (requestId: string, updates: any) => {
  if (!isSupabaseConfigured()) return;
  
  const { error } = await supabase
    .from('requests')
    .update({
      status: updates.status,
      hod_approval: updates.hodApproval,
      warden_approval: updates.wardenApproval
    })
    .eq('request_id', requestId);
    
  if (error) throw error;
};

  // --- NO DUES CLEARANCE ---

export const fetchStudentSubjects = async (): Promise<StudentSubject[]> => {
  if (!isSupabaseConfigured()) return [];
  
  const { data, error } = await supabase
    .from('student_subjects')
    .select('*');
    
  if (error) {
    console.error("Error fetching student subjects:", error);
    return [];
  }
  
  return data.map((ss: any) => ({
    id: ss.id,
    studentId: ss.student_id,
    subjectId: ss.subject_id,
    subjectName: ss.subject_name,
    isArrear: ss.is_arrear,
    type: ss.is_arrear ? PaperType.ARREAR : PaperType.CURRENT,
    noDueStatus: ss.no_due_status
  }));
};

export const upsertStudentSubjectNoDue = async (
  studentId: string, 
  subjectId: string, 
  subjectName: string, 
  status: NoDueStatus,
  isArrear: boolean = false
) => {
  if (!isSupabaseConfigured()) return;
  
  // First check if it exists
  const { data: existing } = await supabase
    .from('student_subjects')
    .select('id')
    .eq('student_id', studentId)
    .eq('subject_id', subjectId)
    .single();
    
  if (existing) {
    const { error } = await supabase
      .from('student_subjects')
      .update({ no_due_status: status })
      .eq('id', existing.id);
    if (error) throw error;
    return existing.id;
  } else {
    const { data, error } = await supabase
      .from('student_subjects')
      .insert([{
        student_id: studentId,
        subject_id: subjectId,
        subject_name: subjectName,
        no_due_status: status,
        is_arrear: isArrear
      }])
      .select()
      .single();
    if (error) throw error;
    return data.id;
  }
};

// --- PENDING SIGNUP REQUESTS ---

export const fetchPendingRequests = async (): Promise<PendingRequest[]> => {
  if (!isSupabaseConfigured()) return [];
  
  const { data, error } = await supabase
    .from('pending_registrations')
    .select('*')
    .order('created_at', { ascending: false });
    
  if (error) {
    console.error("Error fetching pending requests:", error);
    return [];
  }
  
  return data.map((req: any) => ({
    id: req.id,
    name: req.name,
    role: req.role as UserRole,
    username: req.username,
    regNo: req.reg_no,
    password: req.password,
    department: req.department,
    section: req.section,
    collegeClass: req.college_class,
    dob: req.dob,
    email: req.email,
    phone: req.phone,
    gender: req.gender,
    residentialStatus: req.residential_status,
    facultyRole: req.faculty_role
  })) as PendingRequest[];
};

export const createPendingRequest = async (req: PendingRequest) => {
  if (!isSupabaseConfigured()) return req;
  
  const { data, error } = await supabase
    .from('pending_registrations')
    .insert([{
      name: req.name,
      role: req.role,
      username: req.username,
      reg_no: req.regNo,
      password: req.password,
      department: req.department,
      section: req.section,
      college_class: req.collegeClass,
      dob: req.dob,
      email: req.email,
      phone: req.phone,
      gender: req.gender,
      residential_status: req.residentialStatus,
      faculty_role: req.facultyRole
    }])
    .select()
    .single();
    
  if (error) throw error;
  return {
    ...req,
    id: data.id
  };
};

export const approvePendingRequest = async (req: PendingRequest) => {
  if (!isSupabaseConfigured()) return;

  const newId = crypto.randomUUID();

  // 1. Create Student or Faculty record
  if (req.role === UserRole.STUDENT) {
    const { error: studentError } = await supabase
      .from('students')
      .insert([{
        user_id: newId,
        roll_number: req.regNo || `ROLL${Date.now().toString().slice(-4)}`,
        department_id: null,
        section: req.section || 'A',
        year: req.collegeClass || '1',
        email: req.email || `${req.regNo}@example.com`,
        full_name: req.name
      }]);
    if (studentError) throw studentError;
  } else {
    const { error: facultyError } = await supabase
      .from('faculties')
      .insert([{
        faculty_id: newId,
        user_id: req.username || newId,
        department_id: null,
        full_name: req.name,
        email: req.email || `${req.username}@example.com`,
        designation: req.facultyRole || 'Assistant Professor',
        joining_date: new Date().toISOString()
      }]);
    if (facultyError) throw facultyError;
  }

  // 3. Delete from pending_requests
  const { error: deleteError } = await supabase
    .from('pending_registrations')
    .delete()
    .eq('id', req.id);

  if (deleteError) throw deleteError;
};

export const rejectPendingRequest = async (id: string) => {
  if (!isSupabaseConfigured()) return;
  
  const { error } = await supabase
    .from('pending_registrations')
    .delete()
    .eq('id', id);
    
  if (error) throw error;
};

export const fetchHallTicketRequests = async (): Promise<HallTicketRequest[]> => {
  if (!isSupabaseConfigured()) return [];
    const { data, error } = await supabase
      .from('hall_ticket_requests')
      .select('*')
      .order('created_at', { ascending: false });
    
  if (error) {
    console.error("Error fetching hall ticket requests:", error);
    return [];
  }
  
  return data.map((req: any) => ({
    id: req.id,
    studentId: req.student_id,
    studentName: req.student_name,
    department: req.department,
    collegeClass: req.college_class,
    section: req.section,
    status: req.status,
    createdAt: req.created_at
  }));
};

export const createHallTicketRequest = async (req: HallTicketRequest) => {
  if (!isSupabaseConfigured()) return req;
  
  const { data, error } = await supabase
    .from('hall_ticket_requests')
    .insert([{
      student_id: req.studentId,
      student_name: req.studentName,
      department: req.department,
      college_class: req.collegeClass,
      section: req.section,
      status: req.status
    }])
    .select()
    .single();
    
  if (error) throw error;
  return {
    id: data.id,
    studentId: data.student_id,
    studentName: data.student_name,
    department: data.department,
    collegeClass: data.college_class,
    section: data.section,
    status: data.status,
    createdAt: data.created_at
  };
};

export const updateHallTicketRequestStatus = async (id: string, status: RequestStatus) => {
  if (!isSupabaseConfigured()) return;
  
  const { error } = await supabase
    .from('hall_ticket_requests')
    .update({ status })
    .eq('id', id);
    
  if (error) throw error;
};

export const deleteHallTicketRequest = async (id: string) => {
  if (!isSupabaseConfigured()) return;
  
  const { error } = await supabase
    .from('hall_ticket_requests')
    .delete()
    .eq('id', id);
    
  if (error) throw error;
};

export const addStudentToDB = async (student: any) => {
  if (!isSupabaseConfigured()) throw new Error('Supabase not configured');
  
  // Find department ID
  const { data: deptData } = await supabase.from('departments').select('id').eq('department_code', student.department).single();
  const deptId = deptData?.id || null;

  const { error: profileError } = await supabase
    .from(`students`)
    .insert({
      roll_number: student.studentRegNo,
      user_id: student.studentRegNo,
      full_name: student.name,
      department_id: deptId,
      email: student.email,
      password_hash: student.password || student.dob,
      phone: '0000000000',
      blood_group: student.bloodGroup || 'O+',
      accommodation_type: student.residentialStatus === 'Hosteler' ? 'hosteler' : 'dayscholar',
        room_number: student.residentialStatus === 'Hosteler' ? 'N/A' : null,
        bus_number: student.residentialStatus === 'Hosteler' ? null : 'N/A',
      parent_names: student.fatherName || 'Unknown',
      parent_phone_numbers: student.guardianContact || '0000000000',
      address: student.currentAddress || 'N/A',
      year: student.collegeClass || 'I Year',
      section: student.section || 'A',
      cgpa: 0,
      attendance_percentage: 100
    });
  if (profileError) throw new Error('Failed to create student profile: ' + profileError.message);
};

export const addFacultyToDB = async (faculty: any) => {
  if (!isSupabaseConfigured()) throw new Error('Supabase not configured');
  
  // Find department ID
  const { data: deptData } = await supabase.from('departments').select('id').eq('department_code', faculty.department).single();
  const deptId = deptData?.id || null;

  const { error: profileError } = await supabase
    .from(`faculties`)
    .insert({
      faculty_id: 'FAC' + Date.now(),
      user_id: faculty.username,
      password_hash: faculty.password,
      role: faculty.facultyRole === 'HOD' ? 'HOD' : 'FACULTY',
      full_name: faculty.name,
      department_id: deptId,
      designation: faculty.facultyRole === 'HOD' ? 'PROFESSOR' : 'ASSISTANT_PROFESSOR',
      qualification: faculty.qualification || 'M.Tech',
      experience_years: faculty.experienceYears || 0,
      phone: faculty.phone || '0000000000',
      email: faculty.username + '@university.edu',
      joining_date: faculty.joiningDate || new Date().toISOString().split('T')[0],
    });
  if (profileError) throw new Error('Failed to create faculty profile: ' + profileError.message);
};

export const updateStudentProfile = async (rollNo: string, updates: any) => {
  if (!isSupabaseConfigured()) throw new Error('Supabase not configured');
  
  const dbUpdates: any = {};
  if (updates.phone !== undefined) dbUpdates.phone = updates.phone;
  if (updates.email !== undefined) dbUpdates.email = updates.email;
  if (updates.bloodGroup !== undefined) dbUpdates.blood_group = updates.bloodGroup;
  
  if (updates.residentialStatus !== undefined) {
      const isHosteler = updates.residentialStatus.toLowerCase() === 'hosteler';
      dbUpdates.accommodation_type = isHosteler ? 'hosteler' : 'dayscholar';
      
      // Enforce DB check constraints
      if (isHosteler) {
          dbUpdates.room_number = updates.roomNumber || 'N/A'; // Provide default if empty
          dbUpdates.bus_number = null; // MUST be null for hosteler
      } else {
          dbUpdates.bus_number = updates.busNumber || 'N/A'; // Provide default if empty
          dbUpdates.room_number = null; // MUST be null for dayscholar
      }
  }

  if (updates.currentAddress !== undefined) dbUpdates.address = updates.currentAddress;
  if (updates.fatherName !== undefined) dbUpdates.parent_names = updates.fatherName;
  if (updates.guardianContact !== undefined) dbUpdates.parent_phone_numbers = updates.guardianContact;

  const { error } = await supabase.from('students').update(dbUpdates).eq('roll_number', rollNo);
  if (error) throw new Error('Failed to update profile: ' + error.message);
};

export const updateFacultyProfile = async (facultyId: string, updates: any) => {
  if (!isSupabaseConfigured()) throw new Error('Supabase not configured');
  
  const dbUpdates: any = {};
  if (updates.email !== undefined) dbUpdates.email = updates.email;
  if (updates.phone !== undefined) dbUpdates.phone = updates.phone;
  if (updates.experienceYears !== undefined) dbUpdates.experience_years = updates.experienceYears;

  const { error } = await supabase.from('faculties').update(dbUpdates).eq('faculty_id', facultyId);
  if (error) throw new Error('Failed to update faculty profile: ' + error.message);
};


// --- PENDING REGISTRATIONS API ---
import { Subject } from '../types';

export const submitRegistrationRequest = async (req: PendingRequest) => {
  if (!isSupabaseConfigured()) throw new Error('Supabase not configured');
  
  // Find department ID if department exists
  let deptId = null;
  if (req.department) {
    const { data: deptData } = await supabase.from('departments').select('id').eq('department_code', req.department).single();
    if (deptData) deptId = deptData.id;
  }

  let formattedDob = req.dob;
  if (req.dob && req.dob.length === 8 && !req.dob.includes('-')) {
    formattedDob = `${req.dob.substring(4, 8)}-${req.dob.substring(2, 4)}-${req.dob.substring(0, 2)}`;
  }

  const { data, error } = await supabase.from('pending_registrations').insert({
    name: req.name,
    role: req.role,
    username: req.username || req.regNo, // store regNo in username for students
    password: req.password,
    department_id: deptId,
    section: req.section,
    college_class: req.collegeClass,
    dob: formattedDob,
    email: req.email,
    phone: req.phone,
    gender: req.gender,
    residential_status: req.residentialStatus,
    faculty_role: req.facultyRole
  }).select('id').single();

  if (error) throw new Error('Failed to submit registration request: ' + error.message);

  return { ...req, id: data.id };
};

export const fetchPendingRegistrations = async () => {
  if (!isSupabaseConfigured()) return [];
  const { data, error } = await supabase
    .from('pending_registrations')
    .select('*, departments(department_code)')
    .eq('status', 'Pending')
    .order('created_at', { ascending: false });
  if (error) throw new Error('Failed to fetch registrations: ' + error.message);
  
  return data.map(d => ({
    id: d.id,
    name: d.name,
    role: d.role as UserRole,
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
  })) as PendingRequest[];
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
      password: req.password,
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

  const { data, error } = await supabase.from('subjects').insert({
    subject_code: subject.code,
    subject_name: subject.name,
    department_id: deptId,
    semester: parseInt(subject.semester) || 1,
    credits: 3 // Default
  }).select('*, departments(department_code)').single();
  
  if (error) throw new Error('Failed to add subject: ' + error.message);
  return data;
};

export const updateSubjectToDB = async (id: string, subject: Subject) => {
  if (!isSupabaseConfigured()) throw new Error('Supabase not configured');
  
  let deptId = null;
  if (subject.department) {
    const { data: deptData } = await supabase.from('departments').select('id').eq('department_code', subject.department).single();
    if (deptData) deptId = deptData.id;
  }

  const { data, error } = await supabase.from('subjects').update({
    subject_code: subject.code,
    subject_name: subject.name,
    department_id: deptId,
    semester: parseInt(subject.semester) || 1,
  }).eq('subject_id', id).select('*, departments(department_code)').single();
  
  if (error) throw new Error('Failed to update subject: ' + error.message);

  // Update subject_name in student_subjects so that No Dues section reflects the new name
  await supabase.from('student_subjects').update({
    subject_name: subject.name
  }).eq('subject_id', id);

  return data;
};

export const deleteSubjectFromDB = async (id: string) => {
  if (!isSupabaseConfigured()) throw new Error('Supabase not configured');
  const { error } = await supabase.from('subjects').delete().eq('subject_id', id);
  if (error) throw new Error('Failed to delete subject: ' + error.message);
};

export const addFacultySubjectMappingToDB = async (facultyId: string, subjectId: string, department: string, collegeClass: string, section: string) => {
  if (!isSupabaseConfigured()) throw new Error('Supabase not configured');
  
  // 1. Get department ID
  const { data: deptData } = await supabase.from('departments').select('id').eq('department_code', department).single();
  if (!deptData) throw new Error('Department not found');

  // 2. Insert into mappings
  const { data: mappingData, error: mapErr } = await supabase.from('faculty_subject_mappings').insert({
    faculty_id: facultyId,
    subject_id: subjectId,
    department_id: deptData.id,
    year: collegeClass,
    section: section
  }).select('*, departments(department_code)').single();
  
  if (mapErr) throw new Error('Failed to map faculty: ' + mapErr.message);

  // 3. Get subject name
  const { data: subData } = await supabase.from('subjects').select('subject_name').eq('subject_id', subjectId).single();
  const subjectName = subData?.subject_name || 'Unknown Subject';

  // 4. Fetch students in this class
  const { data: students } = await supabase.from('students')
    .select('roll_number')
    .eq('department_id', deptData.id)
    .eq('year', collegeClass)
    .eq('section', section);

  // 5. Batch insert No Dues records
  if (students && students.length > 0) {
    const studentSubjectsToInsert = students.map((s: any) => ({
      student_id: s.roll_number,
      subject_id: subjectId,
      subject_name: subjectName,
      faculty_id: facultyId,
      no_due_status: 'PENDING'
    }));
    
    await supabase.from('student_subjects').upsert(studentSubjectsToInsert, { onConflict: 'student_id,subject_id', ignoreDuplicates: true });
  }

  return mappingData;
};

export const updateFacultySubjectMappingToDB = async (id: string, facultyId: string, subjectId: string, department: string, collegeClass: string, section: string) => {
  if (!isSupabaseConfigured()) throw new Error('Supabase not configured');
  
  const { data: deptData } = await supabase.from('departments').select('id').eq('department_code', department).single();
  if (!deptData) throw new Error('Department not found');

  const { data: mappingData, error: mapErr } = await supabase.from('faculty_subject_mappings').update({
    faculty_id: facultyId,
    subject_id: subjectId,
    department_id: deptData.id,
    year: collegeClass,
    section: section
  }).eq('id', id).select('*, departments(department_code)').single();
  
  if (mapErr) throw new Error('Failed to update mapping: ' + mapErr.message);

  const { data: subData } = await supabase.from('subjects').select('subject_name').eq('subject_id', subjectId).single();
  const subjectName = subData?.subject_name || 'Unknown Subject';

  const { data: students } = await supabase.from('students')
    .select('roll_number')
    .eq('department_id', deptData.id)
    .eq('year', collegeClass)
    .eq('section', section);

  if (students && students.length > 0) {
    const studentSubjectsToInsert = students.map((s: any) => ({
      student_id: s.roll_number,
      subject_id: subjectId,
      subject_name: subjectName,
      faculty_id: facultyId,
      no_due_status: 'PENDING'
    }));
    
    await supabase.from('student_subjects').upsert(studentSubjectsToInsert, { onConflict: 'student_id,subject_id', ignoreDuplicates: true });
  }

  return mappingData;
};

export const deleteFacultySubjectMappingToDB = async (id: string) => {
  if (!isSupabaseConfigured()) throw new Error('Supabase not configured');
  
  const { data: mapping } = await supabase.from('faculty_subject_mappings').select('*').eq('id', id).single();
  
  if (mapping) {
    const { data: students } = await supabase.from('students')
      .select('roll_number')
      .eq('department_id', mapping.department_id)
      .eq('year', mapping.year)
      .eq('section', mapping.section);
      
    if (students && students.length > 0) {
      const rollNumbers = students.map((s: any) => s.roll_number);
      await supabase.from('student_subjects')
        .delete()
        .eq('subject_id', mapping.subject_id)
        .in('student_id', rollNumbers);
    }
  }

  const { error } = await supabase.from('faculty_subject_mappings').delete().eq('id', id);
  if (error) throw new Error('Failed to delete mapping: ' + error.message);
};

export const addClassAdvisorMappingToDB = async (facultyId: string, department: string, collegeClass: string, section: string) => {
  if (!isSupabaseConfigured()) throw new Error('Supabase not configured');
  
  let deptId = null;
  if (department) {
    const { data: deptData } = await supabase.from('departments').select('id').eq('department_code', department).single();
    if (deptData) deptId = deptData.id;
  }

  const { error } = await supabase.from('class_advisors').insert({
    department_id: deptId,
    year: collegeClass,
    section: section,
    faculty_id: facultyId
  });
  if (error) throw new Error('Failed to map faculty: ' + error.message);
};

export const updateFacultyTimetable = async (facultyId: string, entries: any[]) => {
  if (!isSupabaseConfigured()) return;
  
  // 1. Delete existing entries for this faculty
  const { error: deleteError } = await supabase.from('timetables').delete().eq('faculty_id', facultyId);
  if (deleteError) throw new Error('Failed to clear old timetable: ' + deleteError.message);
  
  // 2. Insert new entries
  if (entries.length > 0) {
    const { error: insertError } = await supabase.from('timetables').insert(entries);
    if (insertError) throw new Error('Failed to save new timetable: ' + insertError.message);
  }
};

export const fetchAllTimetables = async () => {
  if (!isSupabaseConfigured()) return [];
  const { data, error } = await supabase.from('timetables').select('*');
  if (error) throw new Error('Failed to fetch timetables: ' + error.message);
  
  return data.map(d => ({
    id: d.id,
    departmentId: d.department_id,
    year: d.year,
    section: d.section,
    dayOfWeek: d.day_of_week,
    timeSlot: d.time_slot,
    subjectId: d.subject_id,
    facultyId: d.faculty_id,
    roomNumber: d.room_number
  }));
};

export const fetchFacultyTimetableFromDB = async (facultyId: string) => {
  if (!isSupabaseConfigured()) return [];
  const { data, error } = await supabase.from('timetables').select('*').eq('faculty_id', facultyId);
  if (error) throw new Error('Failed to fetch timetable: ' + error.message);
  
  return data.map(d => ({
    id: d.id,
    departmentId: d.department_id,
    year: d.year,
    section: d.section,
    dayOfWeek: d.day_of_week,
    timeSlot: d.time_slot,
    subjectId: d.subject_id,
    facultyId: d.faculty_id,
    roomNumber: d.room_number
  }));
};

export const updateSaturdayMapping = async (departmentCode: string, mapping: string) => {
  if (!isSupabaseConfigured()) return;
  const { error } = await supabase.from('departments').update({ saturday_mapping: mapping }).eq('department_code', departmentCode);
  if (error) throw error;
};

export const deleteStudentFromDB = async (userId: string) => {
  if (!isSupabaseConfigured()) throw new Error('Supabase not configured');
  const { error } = await supabase.from('students').delete().eq('user_id', userId);
  if (error) throw new Error('Failed to delete student: ' + error.message);
};

export const deleteFacultyFromDB = async (userId: string) => {
  if (!isSupabaseConfigured()) throw new Error('Supabase not configured');
  const { error } = await supabase.from('faculties').delete().eq('faculty_id', userId);
  if (error) throw new Error('Failed to delete faculty: ' + error.message);
};

export const submitAttendanceToDB = async (records: any[]) => {
  if (!isSupabaseConfigured()) throw new Error('Supabase not configured');
  
  // records should be an array of objects matching the student_attendance table
  const { error } = await supabase
    .from('student_attendance').upsert(records, {
    onConflict: 'student_id,date,period',
    ignoreDuplicates: false
  });
  
  if (error) throw new Error('Failed to submit attendance: ' + error.message);
};

export const fetchStudentAttendanceHistory = async (studentId: string): Promise<any[]> => {
  if (!isSupabaseConfigured()) return [];
  
  const { data, error } = await supabase
    .from('student_attendance')
    .select('*')
    .eq('student_id', studentId)
    .order('date', { ascending: false });
    
  if (error) {
    console.error("Error fetching attendance history:", error);
    return [];
  }
  
  return data.map((record: any) => ({
    id: record.id,
    date: record.date,
    status: record.status,
    period: record.period,
    facultyId: record.faculty_id,
    facultyName: record.faculty_name
  }));
};

export const submitFacultySubmission = async (facultyId: string, submission: any) => {
  if (!isSupabaseConfigured()) throw new Error('Supabase not configured');
  // @ts-ignore
  const { error } = await supabase.from('faculty_submissions').insert([{
    faculty_id: facultyId,
    title: submission.title,
    type: submission.type,
    date: submission.date,
    file_name: submission.fileName,
    link: submission.link,
    description: submission.description
  }]);
  if (error) throw error;
};

export const uploadStudentFileToStorage = async (file: File, studentId: string, bucketName: string = 'Submision'): Promise<string> => {
  if (!isSupabaseConfigured()) throw new Error('Supabase not configured');
  
  const fileExt = file.name.split('.').pop();
  const fileName = `${Date.now()}_${Math.floor(Math.random() * 1000000000)}.${fileExt}`;
  const filePath = `${studentId}/${fileName}`;
  
  // @ts-ignore
  const { data, error } = await supabase.storage.from(bucketName).upload(filePath, file, {
    cacheControl: '3600',
    upsert: false
  });
  
  if (error) throw error;
  
  // @ts-ignore
  const { data: urlData } = supabase.storage.from(bucketName).getPublicUrl(filePath);
  return urlData.publicUrl;
};

export const submitStudentSubmission = async (studentId: string, submission: any) => {
  if (!isSupabaseConfigured()) throw new Error('Supabase not configured');
  // @ts-ignore
  const { error } = await supabase.from('student_submissions').insert([{
    student_id: studentId,
    title: submission.title,
    type: submission.type,
    date: submission.date,
    file_name: submission.fileName,
    link: submission.link,
    description: submission.description
  }]);
  if (error) throw error;
};

export const fetchAllInternalMarks = async (): Promise<any[]> => {
  if (!isSupabaseConfigured()) return [];
  const { data, error } = await supabase
    .from("internal_marks")
    .select("*, subjects(subject_name, subject_code)");
    
  if (error) {
    console.error("Error fetching internal marks:", error);
    return [];
  }
  
  return data.map((d: any) => ({
    id: d.id,
    student_id: d.student_id,
    subject_id: d.subject_id,
    faculty_id: d.faculty_id,
    mark: d.mark,
    max_mark: d.max_mark,
    created_at: d.created_at,
    updated_at: d.updated_at,
    subject: d.subjects ? `${d.subjects.subject_code} - ${d.subjects.subject_name}` : undefined
  }));
};

export const upsertInternalMark = async (
  studentId: string,
  subjectId: string,
  facultyId: string,
  mark: number,
  maxMark: number = 100
) => {
  if (!isSupabaseConfigured()) return;
  
  const { error } = await supabase
    .from("internal_marks")
    .upsert({
      student_id: studentId,
      subject_id: subjectId,
      faculty_id: facultyId,
      mark: mark,
      max_mark: maxMark,
      updated_at: new Date().toISOString()
    }, { onConflict: "student_id,subject_id" });
    
  if (error) throw error;
};


