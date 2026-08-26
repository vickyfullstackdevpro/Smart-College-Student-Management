export enum UserRole {
  PRINCIPAL = 'PRINCIPAL',
  FACULTY = 'FACULTY',
  STUDENT = 'STUDENT',
  WARDEN = 'WARDEN'
}

export enum FacultyRole {
  HOD = 'HOD',
  PROFESSOR = 'Professor',
  ASSOCIATE_PROFESSOR = 'Associate Professor',
  ASSISTANT_PROFESSOR = 'Assistant Professor',
  WARDEN = 'Warden',
  OFFICE = 'Office'
}

export enum Department {
  CSE = 'CSE',
  AIML = 'AI & ML',
  IT = 'Information Technology',
  ECE = 'Electronics & Comm',
  EEE = 'Electrical & Electronics',
  MECH = 'Mechanical',
  CIVIL = 'Civil'
}

export enum Section {
  A = 'A',
  B = 'B',
  C = 'C',
  D = 'D'
}

export enum Gender {
  MALE = 'Male',
  FEMALE = 'Female',
  OTHERS = 'Others'
}

export enum ResidentialStatus {
  DAY_SCHOLAR = 'Day Scholar',
  HOSTELER = 'Hosteler'
}

export enum RequestStatus {
  PENDING = 'Pending',
  APPROVED = 'Approved',
  REJECTED = 'Rejected'
}

export enum RequestType {
  GATE_PASS = 'Gate Pass',
  OUTPASS = 'Outpass',
  LEAVE = 'Leave',
  ON_DUTY = 'On Duty'
}

export enum NoDueStatus {
  PENDING = 'Pending',
  APPROVED = 'Approved',
  DECLINED = 'Declined'
}

export enum PaperType {
  CURRENT = 'Current',
  ARREAR = 'Arrear'
}

export interface StudentSubject {
  id: string;
  studentId: string;
  subjectId: string;
  subjectName: string;
  isArrear: boolean;
  type: PaperType;
  noDueStatus: NoDueStatus;
  subject?: Subject;
}

export interface HallTicketRequest {
  id: string;
  studentId: string;
  studentName: string;
  department: string;
  collegeClass: string;
  section: string;
  status: RequestStatus;
  createdAt: string;
  student?: Student;
}

export interface GatePassRequest {
  id: string;
  studentId?: string; // Made optional for faculty requests
  studentName?: string;
  facultyId?: string; // Added for faculty tracking
  targetRole?: string; // HOD or Principal
  type: RequestType | string; // Allow arbitrary string for faculty requests if needed
  reason: string;
  date: string;
  status: RequestStatus;
  hodApproval: RequestStatus;
  wardenApproval?: RequestStatus; // Only for Outpass
  createdAt: string;
  department?: Department; // Optional for faculty
  collegeClass?: string;
  section?: Section;
}

export interface User {
  id: string;
  userId?: string;
  mustChangePassword?: boolean;
  name: string;
  role: UserRole;
  aiScore?: number;
  academicScore?: number;
}

export interface Principal extends User {
  role: UserRole.PRINCIPAL;
  username: string;
  password?: string;
  bio?: string;
}

export interface Faculty extends User {
  role: UserRole.FACULTY | UserRole.WARDEN;
  facultyId?: string;
  facultyRole: FacultyRole;
  department: Department;
  bio?: string;
  academicDetails?: string;
  email?: string;
  phone?: string;
  qualification?: string;
  specialization?: string;
  experienceYears?: number;
  joiningDate?: string;
  salary?: number;
  address?: string;
  timetable?: Record<string, Record<string, string>>;
}

export interface DepartmentData {
  id: string;
  departmentCode: Department;
  departmentName: string;
  saturdayMapping: string;
}

export interface FeeDetail {
  id: string;
  description: string;
  amount: number;
  status: 'Paid' | 'Pending';
  date?: string;
}

export interface DocumentCopy {
  id: string;
  name: string;
  type: string;
  url: string;
}

export interface ResultCopy {
  id: string;
  semester: string;
  gpa: number;
  subjects: { name: string; grade: string; marks: number }[];
}

export interface InternalMark {
  id?: string;
  student_id: string;
  subject_id: string;
  faculty_id?: string | null;
  mark: number;
  max_mark: number;
  created_at?: string;
  updated_at?: string;
  subject?: string; // We'll attach this on the frontend
}

export interface AttendanceRecord {
  id?: string;
  date: string;
  status: 'Present' | 'Absent';
  period: string;
  facultyId?: string;
  facultyName?: string;
}

export interface ClassAdvisorMapping {
  id?: string;
  department: Department;
  collegeClass: string;
  section: Section;
  facultyId: string;
}

export interface Subject {
  id: string;
  name: string;
  code: string;
  department: Department;
  semester: string;
}

export interface FacultyClassMapping {
  id: string;
  facultyId: string;
  subjectId: string;
  department: Department;
  collegeClass: string;
  section: Section;
}

export interface TimetableDBEntry {
  id?: string;
  departmentId?: string;
  year: string;
  section: string;
  dayOfWeek: string;
  timeSlot: string;
  subjectId: string;
  facultyId: string;
  roomNumber: string;
}

export interface Student extends User {
  role: UserRole.STUDENT;
  department: Department;
  section: Section; 
  collegeClass: string; // e.g. "IV Year"
  studentRegNo?: string;
  regNo?: string; // Login ID
  dob: string; // Password (DDMMYYYY)
  rollNo: string;
  college: string;
  email: string;
  phone: string;
  gender: Gender;
  residentialStatus: ResidentialStatus;
  roomNumber?: string;
  busNumber?: string;
  bloodGroup?: string;
  fatherName?: string;
  motherName?: string;
  guardianContact?: string;
  permanentAddress?: string;
  currentAddress?: string;
  admissionDate?: string;
  attendance: number; // Mock %
  bio?: string;
  fees?: FeeDetail[];
  documents?: DocumentCopy[];
  results?: ResultCopy[];
  internalMarks?: InternalMark[];
  attendanceHistory?: AttendanceRecord[];
}

export interface Alumni extends Student {
  graduationYear: string;
  archivedAt: string;
}

export interface PendingRequest {
  id: string;
  name: string;
  role: UserRole;
  // Common fields
  username?: string; // For faculty
  regNo?: string;    // For student
  password?: string; // Stored temporarily until approval
  // Student specific
  department?: Department;
  section?: Section;
  collegeClass?: string;
  dob?: string;
  email?: string;
  phone?: string;
  gender?: Gender;
  residentialStatus?: ResidentialStatus;
  // Faculty specific
  facultyRole?: FacultyRole;
}

export interface Submission {
  id: string;
  studentId: string;
  title: string;
  type: 'Assignment' | 'Project' | 'Certificate' | 'Link';
  date: string;
  fileName?: string;
  link?: string;
  description?: string;
}

export interface FacultySubmission {
  id: string;
  facultyId: string;
  title: string;
  type: 'Assignment' | 'Project' | 'Certificate' | 'Link';
  date: string;
  fileName?: string;
  link?: string;
  description?: string;
}

export interface Message {
  id: string;
  fromId: string;
  toId: string;
  content: string;
  timestamp: string;
  senderName: string;
}

export interface AIAnalysisResult {
  summary: string;
  strengths: string[];
  weaknesses: string[];
  recommendedPath: string;
}

export interface Transaction {
  id: string;
  studentId: string;
  studentName: string;
  rollNo: string;
  amount: number;
  description: string;
  date: string;
  type: 'Credit' | 'Debit';
}

export interface LiveConfig {
  voiceName?: string;
}
