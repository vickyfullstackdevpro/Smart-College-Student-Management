import { useState, useEffect } from 'react';
import { supabase } from '../supabase';
import { Student, Faculty, Principal, PendingRequest, GatePassRequest, DepartmentData, Submission, Message, StudentSubject, HallTicketRequest, Subject, FacultyClassMapping, ClassAdvisorMapping, Transaction, ResidentialStatus, InternalMark } from '../types';
import { fetchPendingRegistrations, fetchHallTicketRequests, fetchAllInternalMarks } from '../services/supabaseApi';

export const useAppData = () => {
  const [students, setStudents] = useState<Student[]>([]);
  const [facultyList, setFacultyList] = useState<any[]>([]);
  const [principal, setPrincipal] = useState<Principal | null>(null);
  const [pendingRequests, setPendingRequests] = useState<PendingRequest[]>([]);
  const [gatePassRequests, setGatePassRequests] = useState<GatePassRequest[]>([]);
  const [departments, setDepartments] = useState<DepartmentData[]>([]);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [facultySubmissions, setFacultySubmissions] = useState<FacultySubmission[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [studentSubjects, setStudentSubjects] = useState<StudentSubject[]>([]);
  const [hallTicketRequests, setHallTicketRequests] = useState<HallTicketRequest[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [facultyMappings, setFacultyMappings] = useState<FacultyClassMapping[]>([]);
  const [classAdvisors, setClassAdvisors] = useState<ClassAdvisorMapping[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [internalMarks, setInternalMarks] = useState<InternalMark[]>([]);

  useEffect(() => {
    async function loadData() {
      try {
        const [
          { data: st }, { data: fa }, { data: pr }, { data: sub },
          { data: fmap }, { data: cadv }, { data: ssub },
          { data: gpass }, { data: fees }, { data: depts }, { data: imarks }, { data: st_subs }, { data: fac_subs }
        ] = await Promise.all([
          supabase.from('students').select(`*, departments(department_code)`),
          supabase.from('faculties').select(`*, departments!faculties_department_id_fkey(department_code)`),
          supabase.from('faculties').select(`*, departments!faculties_department_id_fkey(department_code)`).eq('role', 'PRINCIPAL'),
          supabase.from('subjects').select(`*, departments(department_code)`),
          supabase.from('faculty_subject_mappings').select(`*, departments(department_code)`),
          supabase.from('class_advisors').select(`*, departments(department_code)`),
          supabase.from('student_subjects').select('*'),
          supabase.from('requests').select('*, students(full_name, year, section, departments(department_code))'),
          supabase.from('fee_details').select('*'),
          supabase.from('departments').select('*'),
          supabase.from('internal_marks').select('*'),
          // @ts-ignore
          supabase.from('student_submissions').select('*'),
          // @ts-ignore
          supabase.from('faculty_submissions').select('*')
        ]);
        
        if (st) setStudents(st.map((s: any) => ({ ...s, id: s.user_id, regNo: s.user_id, rollNo: s.roll_number, name: s.full_name, department: s.departments?.department_code, collegeClass: s.year, section: s.section, residentialStatus: s.accommodation_type === 'hosteler' ? ResidentialStatus.HOSTELER : ResidentialStatus.DAY_SCHOLAR, attendance: s.attendance_percentage || 100, performanceScore: 100, cgpa: s.cgpa, bloodGroup: s.blood_group, fatherName: s.parent_names, guardianContact: s.parent_phone_numbers, permanentAddress: s.address, currentAddress: s.address, roomNumber: s.room_number, busNumber: s.bus_number })));
        if (fa) setFacultyList(fa.map((f: any) => ({ ...f, id: f.faculty_id, username: f.user_id, name: f.full_name, department: f.departments?.department_code, facultyRole: f.designation, role: f.role, academicDetails: f.qualification, email: f.email, phone: f.phone, experienceYears: f.experience_years, joiningDate: f.joining_date })));
        if (pr && pr.length > 0) { const p = pr[0]; setPrincipal({ ...p, id: p.faculty_id, username: p.user_id, name: p.full_name, department: p.departments?.department_code, role: p.role } as any); }
        if (sub) setSubjects(sub.map((s: any) => ({ ...s, id: s.subject_id, name: s.subject_name, code: s.subject_code, department: s.departments?.department_code, semester: s.semester?.toString() })));
        if (fmap) setFacultyMappings(fmap.map((m: any) => ({ ...m, id: m.id, facultyId: m.faculty_id, subjectId: m.subject_id, collegeClass: m.year, department: m.departments?.department_code, section: m.section })));
        if (cadv) setClassAdvisors(cadv.map((c: any) => ({ id: c.id, facultyId: c.faculty_id, department: c.departments?.department_code, collegeClass: c.year, section: c.section })));
        if (imarks) setInternalMarks(imarks);
        if (ssub) setStudentSubjects(ssub.map((s: any) => ({ ...s, id: s.id, studentId: s.student_id, subjectId: s.subject_id, isArrear: s.is_arrear, noDueStatus: s.no_due_status, subjectName: s.subject_name })));
        if (gpass) setGatePassRequests(gpass.map((g: any) => ({ ...g, id: g.request_id, studentId: g.student_roll_number, studentName: g.students?.full_name || 'Unknown', type: g.request_type, hodApproval: g.hod_approval, wardenApproval: g.warden_approval, status: g.status, reason: g.reason, date: g.date, department: g.students?.departments?.department_code, collegeClass: g.students?.year, section: g.students?.section, targetRole: g.target_role, facultyId: g.faculty_id })));
        if (depts) setDepartments(depts.map((d: any) => ({ id: d.id, departmentName: d.department_name, departmentCode: d.department_code, saturdayMapping: d.saturday_mapping })));
        if (st_subs) setSubmissions(st_subs.map((s: any) => ({ id: s.id, studentId: s.student_id, title: s.title, type: s.type, date: s.date, fileName: s.file_name, link: s.link, description: s.description })));
        if (fac_subs) setFacultySubmissions(fac_subs.map((s: any) => ({ id: s.id, facultyId: s.faculty_id, title: s.title, type: s.type, date: s.date, fileName: s.file_name, link: s.link, description: s.description })));
        
        try {
          const pending = await fetchPendingRegistrations();
          setPendingRequests(pending);
          const hallTickets = await fetchHallTicketRequests();
          setHallTicketRequests(hallTickets);
          const imarks = await fetchAllInternalMarks();
          setInternalMarks(imarks);
        } catch(err) { console.error("Secondary fetch error", err); }

      } catch (e) { console.error('Data load error:', e); }
    }
    loadData();
  }, []);

  return {
    internalMarks, setInternalMarks,
    students, setStudents,
    facultyList, setFacultyList,
    principal, setPrincipal,
    pendingRequests, setPendingRequests,
    gatePassRequests, setGatePassRequests,
    departments, setDepartments,
    submissions, setSubmissions,
    facultySubmissions, setFacultySubmissions,
    messages, setMessages,
    studentSubjects, setStudentSubjects,
    hallTicketRequests, setHallTicketRequests,
    subjects, setSubjects,
    facultyMappings, setFacultyMappings,
    classAdvisors, setClassAdvisors,
    transactions, setTransactions
  };
};
