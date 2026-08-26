import React, { useState, useEffect } from 'react';
import { useAppData } from './hooks/useAppData';

// Defensive fix for "fetch" property setter error in some environments
try {
  const originalFetch = window.fetch;
  if (originalFetch) {
    Object.defineProperty(window, 'fetch', {
      value: originalFetch,
      writable: true,
      configurable: true
    });
  }
} catch (e) {
  // Ignore
}
import { User, Faculty, Student, Principal, UserRole, FacultyRole, Department, Section, Submission, Message, PendingRequest, ClassAdvisorMapping, Subject, FacultyClassMapping, NoDueStatus, PaperType, StudentSubject, HallTicketRequest , DepartmentData, TimetableDBEntry, AttendanceRecord, InternalMark } from './types';
import { LogIn, UserPlus, Users, FileText, Activity, Upload, LogOut, CheckCircle, AlertCircle, Plus, MessageSquare, Trash2, Phone, Mail, ArrowLeft, X, Check, XCircle, Folder, Link as LinkIcon, Edit3, User as UserIcon, Settings, BookOpen, MapPin, Eye, EyeOff, Bot, Send, UserCheck, ShieldCheck, FileCheck, Ticket, ChevronLeft, Calendar, Clock, Save, Search, Menu } from 'lucide-react';
import Markdown from 'react-markdown';
import { queryDatabase, analyzeStudentData, analyzeFacultyData } from './services/gemini';
import { motion, AnimatePresence } from 'motion/react';
import { GoogleGenAI } from '@google/genai';
import { PieChart, Pie, Cell, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Legend } from 'recharts';
import { Gender, ResidentialStatus, RequestStatus, RequestType, GatePassRequest, Transaction } from './types';
import { supabase } from './supabase';
import { loginUser, addStudentToDB, addFacultyToDB, updateStudentProfile, updateFacultyProfile, updateRequestStatus, upsertStudentSubjectNoDue, fetchHallTicketRequests, createHallTicketRequest, updateHallTicketRequestStatus, updateFacultyTimetable, updateSaturdayMapping, submitRegistrationRequest, fetchPendingRegistrations, createGatePassRequest, approveRegistration, rejectRegistration, addSubjectToDB, updateSubjectToDB, deleteSubjectFromDB, addFacultySubjectMappingToDB, updateFacultySubjectMappingToDB, deleteFacultySubjectMappingToDB, deleteStudentFromDB, deleteFacultyFromDB, fetchFacultyTimetableFromDB, fetchAllTimetables, submitAttendanceToDB, fetchStudentAttendanceHistory, submitFacultySubmission, upsertInternalMark, fetchAllInternalMarks } from './services/supabaseApi';

// --- COMPONENTS ---

// 1. Delete Confirmation Modal
const DeleteConfirmationModal = ({ isOpen, onClose, onConfirm, title, message }: { isOpen: boolean, onClose: () => void, onConfirm: () => void, title?: string, message?: string }) => {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-xl shadow-2xl p-3 md:p-6 max-w-sm w-full animate-fade-in-up">
        <div className="flex flex-col items-center text-center">
          <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center mb-4 text-red-600">
            <Trash2 size={24} />
          </div>
          <h3 className="text-lg font-bold text-gray-900 mb-2">{title || 'Confirm Delete'}</h3>
          <p className="text-gray-500 text-sm mb-6">
            {message || 'Are you sure you want to delete this record? This action cannot be undone.'}
          </p>
          <div className="flex gap-3 w-full">
            <button onClick={onClose} className="flex-1 px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold rounded-lg transition">
              No, Cancel
            </button>
            <button onClick={onConfirm} className="flex-1 px-4 py-2 bg-red-600 hover:bg-red-700 text-white font-bold rounded-lg transition">
              Yes, Delete
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

// 2. Login / Sign Up Component
const Login = ({ onLogin, facultyList, studentList, principal, onRequestSignup, showSuccess, showError }: { onLogin: (user: User) => void, facultyList: any[], studentList: Student[], principal: Principal, onRequestSignup: (req: PendingRequest) => void, showSuccess: (msg: string) => void, showError: (msg: string) => void }) => {
  const [isSignUp, setIsSignUp] = useState(false);
  const [role, setRole] = useState<UserRole>(UserRole.STUDENT);
  
  // Login State
  const [id, setId] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Sign Up State
  const [newName, setNewName] = useState('');
  const [newRegNo, setNewRegNo] = useState('');
  const [newDob, setNewDob] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newGender, setNewGender] = useState<Gender>(Gender.MALE);
  const [newResStatus, setNewResStatus] = useState<ResidentialStatus>(ResidentialStatus.DAY_SCHOLAR);
  const [newDept, setNewDept] = useState<Department>(Department.CSE);
  const [newYear, setNewYear] = useState<string>('I Year');
  const [newSection, setNewSection] = useState<Section>(Section.A);
  const [newFacultyRole, setNewFacultyRole] = useState<FacultyRole>(FacultyRole.ASSISTANT_PROFESSOR);

  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    setLoading(true);

    try {
      const user = await loginUser(role, id, password);
      onLogin(user);
    } catch (err: any) {
      setError(err.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };


  const handleSignUp = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    // Validation
    if (!newName || !newEmail || !newPhone) {
        setError("All fields are required.");
        return;
    }

    if (role === UserRole.FACULTY) {
        if (!id || !password) { setError("Username and Password are required."); return; }
        if (facultyList.some(f => f.username === id)) {
            setError("Username already exists. Please choose another.");
            return;
        }
    } else {
        if (!newRegNo || !newDob) { setError("Roll number and DOB are required."); return; }
        if (studentList.some(s => s.regNo === newRegNo)) {
            setError("Student with this Register Number already exists.");
            return;
        }
    }

    const req: PendingRequest = {
      id: `req${Date.now()}`,
      name: newName,
      role: role,
      password: role === UserRole.FACULTY ? password : newDob, 
      username: role === UserRole.FACULTY ? id : undefined,
      regNo: role === UserRole.STUDENT ? newRegNo : undefined,
      dob: role === UserRole.STUDENT ? newDob : undefined,
      department: newDept,
      section: role === UserRole.STUDENT ? newSection : undefined,
      email: newEmail,
      phone: newPhone,
      collegeClass: role === UserRole.STUDENT ? newYear : 'I Year',
      gender: newGender,
      residentialStatus: role === UserRole.STUDENT ? newResStatus : undefined,
      facultyRole: role === UserRole.FACULTY ? newFacultyRole : undefined
    };
    onRequestSignup(req);
    setSuccessMsg("Request sent! Please wait for approval.");
    setIsSignUp(false); // Switch back to login
    setNewName(''); setId(''); setPassword(''); setNewRegNo(''); setNewDob(''); setNewEmail(''); setNewPhone('');
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white rounded-3xl shadow-float w-full max-w-md overflow-hidden border border-slate-100"
      >
        <div className="bg-primary-600 p-5 md:p-8 text-center relative overflow-hidden">
          <div className="absolute -right-10 -top-10 w-32 h-32 bg-primary-500 rounded-full blur-3xl opacity-50"></div>
          <div className="absolute -left-10 -bottom-10 w-32 h-32 bg-primary-700 rounded-full blur-3xl opacity-50"></div>
          <h1 className="text-3xl font-bold text-white relative z-10 tracking-tight">Mahendra Analytics</h1>
          <p className="text-primary-100 mt-2 font-medium relative z-10">Student Management Portal</p>
        </div>
        
        <div className="p-5 md:p-8">
          {/* Sign In / Sign Up Toggle */}
          <div className="flex justify-center mb-8 border-b border-slate-200">
             <button onClick={() => { setIsSignUp(false); setError(''); setSuccessMsg(''); }} className={`pb-3 px-6 font-semibold transition-all ${!isSignUp ? 'text-primary-600 border-b-2 border-primary-600' : 'text-slate-400 hover:text-slate-600'}`}>Sign In</button>
             <button onClick={() => { setIsSignUp(true); setError(''); setSuccessMsg(''); setRole(UserRole.STUDENT); }} className={`pb-3 px-6 font-semibold transition-all ${isSignUp ? 'text-primary-600 border-b-2 border-primary-600' : 'text-slate-400 hover:text-slate-600'}`}>Sign Up</button>
          </div>

          {successMsg && <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} className="mb-6 p-4 bg-green-50 text-green-700 text-sm font-medium rounded-xl border border-green-200 flex items-center gap-2"><CheckCircle size={18}/> {successMsg}</motion.div>}
          {error && <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} className="mb-6 p-4 bg-red-50 text-red-700 text-sm font-medium rounded-xl border border-red-200 flex items-center gap-2"><AlertCircle size={18}/> {error}</motion.div>}

          {/* Role Selector */}
          <div className="flex bg-slate-100 rounded-xl p-1.5 mb-8">
            {!isSignUp && (
              <button 
                className={`flex-1 py-2.5 text-sm font-semibold rounded-lg transition-all ${role === UserRole.PRINCIPAL ? 'bg-white shadow-soft text-primary-700' : 'text-slate-500 hover:text-slate-700'}`}
                onClick={() => setRole(UserRole.PRINCIPAL)}
              >
                Principal
              </button>
            )}
            <button 
              className={`flex-1 py-2.5 text-sm font-semibold rounded-lg transition-all ${role === UserRole.FACULTY ? 'bg-white shadow-soft text-primary-700' : 'text-slate-500 hover:text-slate-700'}`}
              onClick={() => setRole(UserRole.FACULTY)}
            >
              Faculty
            </button>
            <button 
              className={`flex-1 py-2.5 text-sm font-semibold rounded-lg transition-all ${role === UserRole.STUDENT ? 'bg-white shadow-soft text-primary-700' : 'text-slate-500 hover:text-slate-700'}`}
              onClick={() => setRole(UserRole.STUDENT)}
            >
              Student
            </button>
          </div>

          {isSignUp ? (
             /* SIGN UP FORM */
             <form onSubmit={handleSignUp} className="space-y-4">
                <div>
                   <label className="text-xs font-bold text-gray-500">Full Name</label>
                   <input required type="text" className="w-full bg-white text-gray-900 border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500" value={newName} onChange={e => setNewName(e.target.value)} />
                </div>
                
                {role === UserRole.FACULTY ? (
                  <>
                    <div>
                       <label className="text-xs font-bold text-gray-500">Username</label>
                       <input required type="text" className="w-full bg-white text-gray-900 border border-gray-300 rounded-lg px-3 py-2" value={id} onChange={e => setId(e.target.value)} />
                    </div>
                    <div>
                       <label className="text-xs font-bold text-gray-500">Password</label>
                       <div className="relative">
                        <input required type={showPassword ? "text" : "password"} className="w-full bg-white text-gray-900 border border-gray-300 rounded-lg px-3 py-2" value={password} onChange={e => setPassword(e.target.value)} />
                        <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                          {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                        </button>
                       </div>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="text-xs font-bold text-gray-500">Department</label>
                        <select className="w-full bg-white text-gray-900 border border-gray-300 rounded-lg px-3 py-2" value={newDept} onChange={e => setNewDept(e.target.value as Department)}>
                           {Object.values(Department).map(d => <option key={d} value={d}>{d}</option>)}
                        </select>
                      </div>
                      <div>
                        <label className="text-xs font-bold text-gray-500">Role</label>
                        <select className="w-full bg-white text-gray-900 border border-gray-300 rounded-lg px-3 py-2" value={newFacultyRole} onChange={e => setNewFacultyRole(e.target.value as FacultyRole)}>
                           {Object.values(FacultyRole).map(r => <option key={r} value={r}>{r}</option>)}
                        </select>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                        <div>
                           <label className="text-xs font-bold text-gray-500">Email</label>
                           <input required type="email" className="w-full bg-white text-gray-900 border border-gray-300 rounded-lg px-3 py-2" value={newEmail} onChange={e => setNewEmail(e.target.value)} />
                        </div>
                        <div>
                           <label className="text-xs font-bold text-gray-500">Phone</label>
                           <input required type="tel" className="w-full bg-white text-gray-900 border border-gray-300 rounded-lg px-3 py-2" value={newPhone} onChange={e => setNewPhone(e.target.value)} />
                        </div>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="text-xs font-bold text-gray-500">Roll number</label>
                        <input required type="text" className="w-full bg-white text-gray-900 border border-gray-300 rounded-lg px-3 py-2" value={newRegNo} onChange={e => setNewRegNo(e.target.value)} />
                      </div>
                      <div>
                        <label className="text-xs font-bold text-gray-500">DOB (DDMMYYYY)</label>
                        <input required type="text" className="w-full bg-white text-gray-900 border border-gray-300 rounded-lg px-3 py-2" value={newDob} onChange={e => setNewDob(e.target.value)} />
                      </div>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      <div>
                        <label className="text-xs font-bold text-gray-500">Department</label>
                        <select className="w-full bg-white text-gray-900 border border-gray-300 rounded-lg px-3 py-2" value={newDept} onChange={e => setNewDept(e.target.value as Department)}>
                           {Object.values(Department).map(d => <option key={d} value={d}>{d}</option>)}
                        </select>
                      </div>
                      <div>
                        <label className="text-xs font-bold text-gray-500">Year</label>
                        <select className="w-full bg-white text-gray-900 border border-gray-300 rounded-lg px-3 py-2" value={newYear} onChange={e => setNewYear(e.target.value)}>
                           {['I Year', 'II Year', 'III Year', 'IV Year'].map(y => <option key={y} value={y}>{y}</option>)}
                        </select>
                      </div>
                      <div>
                        <label className="text-xs font-bold text-gray-500">Section</label>
                        <select className="w-full bg-white text-gray-900 border border-gray-300 rounded-lg px-3 py-2" value={newSection} onChange={e => setNewSection(e.target.value as Section)}>
                           {Object.values(Section).map(s => <option key={s} value={s}>{s}</option>)}
                        </select>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                        <div>
                           <label className="text-xs font-bold text-gray-500">Email</label>
                           <input required type="email" className="w-full bg-white text-gray-900 border border-gray-300 rounded-lg px-3 py-2" value={newEmail} onChange={e => setNewEmail(e.target.value)} />
                        </div>
                        <div>
                           <label className="text-xs font-bold text-gray-500">Phone</label>
                           <input required type="tel" className="w-full bg-white text-gray-900 border border-gray-300 rounded-lg px-3 py-2" value={newPhone} onChange={e => setNewPhone(e.target.value)} />
                        </div>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                        <div>
                           <label className="text-xs font-bold text-gray-500">Gender</label>
                           <select className="w-full bg-white text-gray-900 border border-gray-300 rounded-lg px-3 py-2" value={newGender} onChange={e => setNewGender(e.target.value as Gender)}>
                              <option value={Gender.MALE}>Male</option>
                              <option value={Gender.FEMALE}>Female</option>
                              <option value={Gender.OTHERS}>Others</option>
                           </select>
                        </div>
                        <div>
                           <label className="text-xs font-bold text-gray-500">Residential Status</label>
                           <div className="flex gap-4 p-2 bg-gray-50 rounded-lg border border-gray-200">
                              <label className="flex items-center gap-1 text-xs cursor-pointer">
                                <input type="radio" name="resStatus" value={ResidentialStatus.DAY_SCHOLAR} checked={newResStatus === ResidentialStatus.DAY_SCHOLAR} onChange={() => setNewResStatus(ResidentialStatus.DAY_SCHOLAR)} /> Day Scholar
                              </label>
                              <label className="flex items-center gap-1 text-xs cursor-pointer">
                                <input type="radio" name="resStatus" value={ResidentialStatus.HOSTELER} checked={newResStatus === ResidentialStatus.HOSTELER} onChange={() => setNewResStatus(ResidentialStatus.HOSTELER)} /> Hosteler
                              </label>
                           </div>
                        </div>
                    </div>
                  </>
                )}

                <button type="submit" className="w-full bg-green-600 hover:bg-green-700 text-white font-bold py-3 rounded-lg transition shadow-lg mt-4">
                   Send Request
                </button>
             </form>
          ) : (
             /* SIGN IN FORM */
              <form onSubmit={handleLogin} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase mb-2 tracking-wider">
                    {role === UserRole.PRINCIPAL || role === UserRole.FACULTY ? 'Username' : 'Register Number'}
                  </label>
                  <input 
                    required 
                    type="text" 
                    className="input-field" 
                    value={id} 
                    onChange={e => setId(e.target.value)} 
                    placeholder={role === UserRole.PRINCIPAL || role === UserRole.FACULTY ? 'Enter your username' : 'e.g. REG1001'}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase mb-2 tracking-wider">
                    {role === UserRole.STUDENT ? 'Password (DDMMYYYY)' : 'Password'}
                  </label>
                  <div className="relative">
                    <input 
                      required 
                      type={showPassword ? "text" : "password"} 
                      className="input-field pr-10" 
                      value={password} 
                      onChange={e => setPassword(e.target.value)} 
                      placeholder="Enter your password"
                    />
                    <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors">
                      {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                </div>
                {error && <p className="text-red-500 text-sm">{error}</p>}
                <button 
                  type="submit" 
                  disabled={loading}
                  className="btn-primary w-full mt-6 flex justify-center py-3 text-base"
                >
                  {loading ? 'Logging in...' : 'Login securely'}
                </button>
             </form>
          )}
        </div>
      </motion.div>
    </div>
  );
};

// --- AI Chatbot Component ---
const Chatbot = ({ students, facultyList }: { students: Student[], facultyList: Faculty[] }) => {
  const [messages, setMessages] = useState<{ role: 'user' | 'ai', text: string }[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;

    const userMsg = { role: 'user' as const, text: input };
    setMessages([...messages, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const aiResponse = await queryDatabase(input, students, facultyList);
      setMessages(prev => [...prev, { role: 'ai', text: aiResponse }]);
    } catch (error) {
      setMessages(prev => [...prev, { role: 'ai', text: "Error connecting to AI service." }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white rounded-xl shadow-xl flex flex-col h-[600px] border border-indigo-100 overflow-hidden animate-fade-in">
      <div className="bg-indigo-600 p-4 text-white flex items-center gap-2">
        <MessageSquare size={20} />
        <h3 className="font-bold">Staff AI Assistant</h3>
      </div>
      
      <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-gray-50">
        {messages.length === 0 && (
          <div className="text-center text-gray-400 mt-10">
            <p>Ask me anything about students or faculty.</p>
            <p className="text-xs mt-2">Example: "List students with attendance below 75%"</p>
          </div>
        )}
        {messages.map((m, i) => (
          <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-[80%] p-3 rounded-lg shadow-sm ${m.role === 'user' ? 'bg-indigo-600 text-white rounded-br-none' : 'bg-white text-gray-800 border border-gray-200 rounded-bl-none'}`}>
               <div className="text-sm whitespace-pre-wrap prose prose-sm max-w-none">
                  <Markdown>{m.text}</Markdown>
               </div>
            </div>
          </div>
        ))}
        {loading && (
          <div className="flex justify-start">
            <div className="bg-white p-3 rounded-lg border border-gray-200 animate-pulse flex gap-2 items-center">
              <div className="w-2 h-2 bg-indigo-400 rounded-full animate-bounce"></div>
              <div className="w-2 h-2 bg-indigo-400 rounded-full animate-bounce delay-75"></div>
              <div className="w-2 h-2 bg-indigo-400 rounded-full animate-bounce delay-150"></div>
            </div>
          </div>
        )}
      </div>

      <form onSubmit={handleSend} className="p-4 border-t bg-white flex gap-2">
        <input 
          type="text" 
          className="flex-1 bg-gray-100 border-none rounded-lg px-4 py-2 text-sm focus:ring-2 focus:ring-indigo-500 outline-none" 
          placeholder="Type your query..."
          value={input}
          onChange={e => setInput(e.target.value)}
          disabled={loading}
        />
        <button 
          type="submit" 
          disabled={loading}
          className="bg-indigo-600 text-white p-2 rounded-lg hover:bg-indigo-700 transition disabled:opacity-50"
        >
          <Plus size={20} className="rotate-45" />
        </button>
      </form>
    </div>
  );
};

function useHistoryView<T extends string>(initialView: T, namespace: string): [T, (newView: T) => void] {
  const [view, setViewState] = useState<T>(() => {
    const hash = window.location.hash.replace('#', '');
    if (hash && hash.startsWith(namespace + '-')) {
      return hash.replace(namespace + '-', '') as T;
    }
    return initialView;
  });

  useEffect(() => {
    const currentHash = window.location.hash.replace('#', '');
    if (!currentHash || !currentHash.startsWith(namespace + '-')) {
      window.history.replaceState({ view: initialView, ns: namespace }, '', `#${namespace}-${initialView}`);
    }

    const handlePopState = (event: PopStateEvent) => {
      if ((window as any).__interceptBack) {
          (window as any).__interceptBack = false;
          return;
      }

      if (event.state && event.state.ns === namespace && event.state.view) {
        setViewState(event.state.view);
      } else {
        const hash = window.location.hash.replace('#', '');
        if (hash.startsWith(namespace + '-')) {
          setViewState(hash.replace(namespace + '-', '') as T);
        } else {
          setViewState(initialView);
        }
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [initialView, namespace]);

  const setView = (newView: T) => {
    if (view === newView) return;
    setViewState(newView);
    window.history.pushState({ view: newView, ns: namespace }, '', `#${namespace}-${newView}`);
  };

  return [view, setView];
}

// 3. Faculty Dashboard
const FacultyDashboard = ({ 
    user, students, submissions, facultySubmissions, facultyList, departments, pendingRequests, gatePassRequests, setStudents, setFacultyList, setPendingRequests, setGatePassRequests, messages, setUser,
    studentSubjects, setStudentSubjects, hallTicketRequests, setHallTicketRequests, subjects, setSubjects, facultyMappings, setFacultyMappings,
    classAdvisors, setClassAdvisors, transactions, setTransactions, internalMarks, setInternalMarks, showSuccess, showError
  }: { 
    user: Faculty | Principal, students: Student[], submissions: Submission[], facultySubmissions: FacultySubmission[], facultyList: any[], departments: DepartmentData[], pendingRequests: PendingRequest[], gatePassRequests: GatePassRequest[],
    setStudents: React.Dispatch<React.SetStateAction<Student[]>>, setFacultyList: any, setPendingRequests: any, setGatePassRequests: any, messages: Message[], setUser: any,
    studentSubjects: StudentSubject[], setStudentSubjects: React.Dispatch<React.SetStateAction<StudentSubject[]>>, hallTicketRequests: HallTicketRequest[], setHallTicketRequests: React.Dispatch<React.SetStateAction<HallTicketRequest[]>>,
    subjects: Subject[], setSubjects: React.Dispatch<React.SetStateAction<Subject[]>>, facultyMappings: FacultyClassMapping[], setFacultyMappings: React.Dispatch<React.SetStateAction<FacultyClassMapping[]>>,
    classAdvisors: ClassAdvisorMapping[], setClassAdvisors: React.Dispatch<React.SetStateAction<ClassAdvisorMapping[]>>,
    transactions: Transaction[], setTransactions: React.Dispatch<React.SetStateAction<Transaction[]>>,
    internalMarks: InternalMark[], setInternalMarks: React.Dispatch<React.SetStateAction<InternalMark[]>>,
    showSuccess: (msg: string) => void, showError: (msg: string) => void
  }) => {
  
  const [view, setView] = useHistoryView<'profile' | 'home' | 'manage' | 'attendance' | 'faculty_list' | 'students' | 'subjects' | 'mappings' | 'class_advisors' | 'requests' | 'ai_chat' | 'no_dues' | 'hall_tickets' | 'warden_hostel' | 'office_mgmt' | 'timetable' | 'status' | 'internal_marks'>('home', 'faculty');
  const [isMobileDrawerOpen, setIsMobileDrawerOpen] = useState(false);
  const [requestTab, setRequestTab] = useState<'MY_REQUESTS' | 'STUDENT_REQUESTS' | 'FACULTIES_REQUESTS'>('STUDENT_REQUESTS');

  const [selectedDept, setSelectedDept] = useState<Department | null>(null);
  const [selectedYear, setSelectedYear] = useState<string | null>(null);
  const [selectedSection, setSelectedSection] = useState<Section | null>(null);
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [selectedFaculty, setSelectedFaculty] = useState<Faculty | null>(null);
  const [selectedMapping, setSelectedMapping] = useState<FacultyClassMapping | null>(null);
  const [selectedAdvisorClass, setSelectedAdvisorClass] = useState<ClassAdvisorMapping | null>(null);
  const [aiAnalysis, setAiAnalysis] = useState<any>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [showCallOverlay, setShowCallOverlay] = useState(false);

  useEffect(() => {
     const handlePopState = (e: PopStateEvent) => {
        let intercepted = false;
        if (aiAnalysis) { setAiAnalysis(null); intercepted = true; }
        else if (showCallOverlay) { setShowCallOverlay(false); intercepted = true; }
        else if (selectedFaculty) { setSelectedFaculty(null); intercepted = true; }
        else if (selectedStudent) { setSelectedStudent(null); intercepted = true; }
        else if (selectedSection) { setSelectedSection(null); intercepted = true; }
        else if (selectedYear) { setSelectedYear(null); intercepted = true; }
        else if (selectedDept) { setSelectedDept(null); intercepted = true; }
        else if (selectedMapping) { setSelectedMapping(null); intercepted = true; }
        else if (selectedAdvisorClass) { setSelectedAdvisorClass(null); intercepted = true; }

        if (intercepted) {
            (window as any).__interceptBack = true;
            window.history.pushState({ view, ns: 'faculty' }, '', `#faculty-${view}`);
            e.stopImmediatePropagation();
        }
     };
     window.addEventListener('popstate', handlePopState, true);
     return () => window.removeEventListener('popstate', handlePopState, true);
  }, [view, aiAnalysis, showCallOverlay, selectedFaculty, selectedStudent, selectedSection, selectedYear, selectedDept, selectedMapping, selectedAdvisorClass]);

  // Faculty Actions (Requests / Submissions)
  const [showFabMenu, setShowFabMenu] = useState(false);
  const [showFacultyActionModal, setShowFacultyActionModal] = useState(false);
  const [facultyActionType, setFacultyActionType] = useState<'request' | 'submission'>('request');
  const [facultyRequestTarget, setFacultyRequestTarget] = useState<'HOD' | 'PRINCIPAL'>('HOD');
  const [requestReason, setRequestReason] = useState('');
  const [requestDate, setRequestDate] = useState('');
  const [requestType, setRequestType] = useState<RequestType | string>(RequestType.GATE_PASS);
  const [submissionTitle, setSubmissionTitle] = useState('');
  const [submissionDesc, setSubmissionDesc] = useState('');
  const [submissionType, setSubmissionType] = useState<'Assignment' | 'Project' | 'Certificate' | 'Link'>('Certificate');
  const [submissionLink, setSubmissionLink] = useState('');
  const [submissionFile, setSubmissionFile] = useState<File | null>(null);

  useEffect(() => {
    setAiAnalysis(null);
  }, [view, selectedStudent, selectedFaculty, selectedDept, selectedYear, selectedSection]);
  
  // Delete Modal State
  const [itemToDelete, setItemToDelete] = useState<{id: string, type: 'student' | 'faculty' | 'subject' | 'mapping' | 'class_advisor'} | null>(null);
  const initiateDelete = (id: string, type: 'student' | 'faculty' | 'subject' | 'mapping' | 'class_advisor') => {
    setItemToDelete({ id, type });
  };

  // Forms
  const [newStudent, setNewStudent] = useState<Partial<Student>>({ role: UserRole.STUDENT, department: Department.CSE, section: Section.A, collegeClass: 'I Year' });
  const [newFaculty, setNewFaculty] = useState<{name: string, email: string, username: string, password: string, department: Department, facultyRole: FacultyRole}>({ name: '', email: '', username: '', password: '', department: Department.CSE, facultyRole: FacultyRole.ASSISTANT_PROFESSOR });
  const [newSubject, setNewSubject] = useState<Partial<Subject>>({ name: '', code: '', semester: '1' });
  const [newMapping, setNewMapping] = useState<Partial<FacultyClassMapping>>({ facultyId: '', subjectId: '', collegeClass: 'I Year', section: Section.A });
  const [editingSubject, setEditingSubject] = useState<Subject | null>(null);
  const [editingMapping, setEditingMapping] = useState<FacultyClassMapping | null>(null);

  const [bio, setBio] = useState((user as Faculty).bio || '');
  const [academicDetails, setAcademicDetails] = useState((user as Faculty).academicDetails || '');

  const getCurrentAutoPeriod = () => {
    const now = new Date();
    const timeInMinutes = now.getHours() * 60 + now.getMinutes();
    if (timeInMinutes < 615) return 'Period 1';
    if (timeInMinutes < 680) return 'Period 2';
    if (timeInMinutes < 735) return 'Period 3';
    if (timeInMinutes < 840) return 'Period 4';
    if (timeInMinutes < 890) return 'Period 5';
    if (timeInMinutes < 940) return 'Period 6';
    return 'Period 7';
  };

  const [attendanceData, setAttendanceData] = useState<{[key: string]: 'Present' | 'Absent'}>({});
  const [attendanceDate, setAttendanceDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [attendancePeriod, setAttendancePeriod] = useState<string>(getCurrentAutoPeriod());

  const [officeSearch, setOfficeSearch] = useState('');
  const [facultySearch, setFacultySearch] = useState('');
  const [historySearch, setHistorySearch] = useState('');
  const [editingFees, setEditingFees] = useState<{studentId: string, feeId: string, amount: number, description: string} | null>(null);

  const submitAttendance = async () => {
    if (Object.keys(attendanceData).length === 0) {
      showError("Please mark attendance for at least one student.");
      return;
    }
    
    try {
      const records = Object.entries(attendanceData).map(([studentId, status]) => {
        const studentObj = students.find(s => s.id === studentId);
        return {
          student_id: studentObj?.rollNo || studentId,
          faculty_id: user.id,
          faculty_name: user.name,
          date: attendanceDate,
          period: attendancePeriod,
          status: status
        };
      });
      
      await submitAttendanceToDB(records);
      
      // Update local student attendance percentage dynamically (mocking the trigger update on client for immediate feedback)
      setStudents(prev => prev.map(s => {
        if (attendanceData[s.id] === 'Absent') {
           const currentAttendance = s.attendance ?? 100;
           const newAttendance = Math.max(0, currentAttendance - (2.0 / 7.0));
           return { ...s, attendance: parseFloat(newAttendance.toFixed(2)) };
        }
        return s;
      }));

      showSuccess(`Attendance Submitted Successfully for ${attendancePeriod}!`);
      setAttendanceData({});
    } catch (err: any) {
      showError(err.message || "Failed to submit attendance.");
    }
  };



  const handleSaveProfile = () => {
    if (user.role === UserRole.FACULTY) {
      const updatedUser = { ...user, bio, academicDetails };
      setUser(updatedUser);
      setFacultyList((prev: any[]) => prev.map(f => f.id === user.id ? updatedUser : f));
      showSuccess("Profile Saved Successfully");
    }
  };

  const handleSendFacultyRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!requestReason || !requestDate) return showError("Please fill all fields");
    try {
      const finalTarget = (user && user.role === UserRole.FACULTY && (user as Faculty).facultyRole === FacultyRole.HOD) ? 'PRINCIPAL' : facultyRequestTarget;
      const newReq: GatePassRequest = {
        id: '', // Will be generated by DB or API
        facultyId: user?.id || '',
        studentName: user?.name || '', // Reusing this for UI display
        department: user?.role === UserRole.FACULTY ? (user as Faculty).department : 'Unknown' as any,
        targetRole: finalTarget,
        type: requestType,
        reason: requestReason,
        date: requestDate,
        status: RequestStatus.PENDING,
        hodApproval: RequestStatus.PENDING,
        createdAt: new Date().toISOString()
      };
      const createdReq = await createGatePassRequest(newReq);
      setGatePassRequests(prev => [createdReq, ...prev]);
      showSuccess("Request sent successfully!");
      setShowFacultyActionModal(false);
      setRequestReason('');
      setRequestDate('');
    } catch (err: any) {
      showError(err.message || "Failed to send request");
    }
  };

  const handleSendFacultySubmission = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!submissionTitle) return showError("Please provide a title");
    try {
      let publicUrl = undefined;
      if (submissionFile) {
        const { uploadStudentFileToStorage } = await import('./services/supabaseApi');
        publicUrl = await uploadStudentFileToStorage(submissionFile, user.id, 'Fac_Submision');
      }
      
      const newSub = {
        title: submissionTitle,
        type: submissionType,
        description: submissionDesc,
        fileName: submissionType === 'Link' ? '' : (submissionFile?.name || 'uploaded_file.pdf'),
        link: submissionType === 'Link' ? submissionLink : publicUrl,
        date: new Date().toISOString().split('T')[0]
      };
      await submitFacultySubmission(user.id, newSub);
      showSuccess("Submission successful!");
      setShowFacultyActionModal(false);
      setSubmissionTitle('');
      setSubmissionDesc('');
      setSubmissionLink('');
      setSubmissionFile(null);
      // Wait for app state refresh
      setTimeout(() => window.location.reload(), 1000);
    } catch (err: any) {
      showError(err.message || "Failed to submit");
    }
  };

  const runAnalysis = async (student: Student) => {
    setAnalyzing(true);
    try {
      const studentSubs = submissions.filter(s => s.studentId === student.id || s.studentId === student.rollNo);
      const result = await analyzeStudentData(student, studentSubs);
      setAiAnalysis(result);
    } catch (err) {
      console.error("Analysis failed", err);
    } finally {
      setAnalyzing(false);
    }
  };

  const runFacultyAnalysis = async (faculty: Faculty) => {
    setAnalyzing(true);
    try {
      const result = await analyzeFacultyData(faculty, students);
      setAiAnalysis(result);
    } catch (err) {
      console.error("Faculty analysis failed", err);
    } finally {
      setAnalyzing(false);
    }
  };

  const handleAddStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    const studentId = newStudent.rollNo || newStudent.regNo;
    if (!newStudent.name || !studentId || !newStudent.dob || !newStudent.email || !newStudent.phone) {
        return;
    }
    if (students.some(s => s.rollNo === studentId || s.regNo === studentId)) {
        return;
    }

    try {
      await addStudentToDB({ ...newStudent, studentRegNo: studentId, password: newStudent.dob });
    } catch (err: any) {
      showError(err.message || "Failed to add student to DB");
      return;
    }

      // Default to Day Scholar if not specified
      const resStatus = newStudent.residentialStatus || ResidentialStatus.DAY_SCHOLAR;

      const student: Student = {
        ...newStudent,
        id: studentId, // Use regNo as ID to match user_id from DB
        role: UserRole.STUDENT,
         
        attendance: 100, 
        collegeClass: newStudent.collegeClass || 'I Year',
        rollNo: studentId,
        regNo: studentId,
        college: 'Mahendra Engineering College',
        department: newStudent.department || Department.CSE,
        section: newStudent.section || Section.A,
        residentialStatus: resStatus,
        fees: [
          { id: 'f1', description: 'Tuition Fee', amount: 55000, status: 'Pending' as const },
          ...(resStatus === ResidentialStatus.HOSTELER 
            ? [{ id: 'f2', description: 'Hostel Fee', amount: 45000, status: 'Pending' as const }] 
            : [{ id: 'f3', description: 'Bus Fee', amount: 15000, status: 'Pending' as const }]
          ),
          { id: 'f4', description: 'Training Fee', amount: 5000, status: 'Pending' as const },
          { id: 'f5', description: 'Breakage Fee', amount: 500, status: 'Pending' as const }
        ]
    } as Student;

    setStudents(prev => [...prev, student]);
    setNewStudent({ role: UserRole.STUDENT, department: Department.CSE, section: Section.A, collegeClass: 'I Year' });
    showSuccess("Student Added Successfully");
  };

  const handleAddFaculty = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFaculty.name || !newFaculty.username || !newFaculty.password) {
        return;
    }
    if (facultyList.some(f => f.username === newFaculty.username)) {
        return;
    }

    const isHOD = user.role === UserRole.FACULTY && (user as Faculty).facultyRole === FacultyRole.HOD;
    const dept = isHOD ? (user as Faculty).department : newFaculty.department;

    try {
      await addFacultyToDB({ ...newFaculty, department: dept });
    } catch (err: any) {
      showError(err.message || "Failed to add faculty to DB");
      return;
    }

    const facultyId = newFaculty.username; // Match user_id
    setFacultyList((prev: any[]) => [...prev, { ...newFaculty, department: dept, id: facultyId, role: UserRole.FACULTY, bio: '', academicDetails: '' }]);
    
    // Assign default mappings for new faculty
    const defaultMapping: FacultyClassMapping = {
      id: `m${Date.now()}`,
      facultyId: facultyId,
      subjectId: 'sub1', // Default to first mock subject
      department: dept,
      collegeClass: 'I Year',
      section: Section.A
    };
    setFacultyMappings(prev => [...prev, defaultMapping]);

    setNewFaculty({ name: '', email: '', username: '', password: '', department: Department.CSE, facultyRole: FacultyRole.ASSISTANT_PROFESSOR });
    showSuccess("Faculty Added Successfully");
  };

  const approveRequest = async (req: PendingRequest) => {
    try {
      await approveRegistration(req.id, req);
      
      if (req.role === UserRole.STUDENT) {
          const student: Student = {
              id: req.id,
              name: req.name,
              role: UserRole.STUDENT,
              department: req.department!,
              section: req.section || Section.A,
              collegeClass: req.collegeClass || 'I Year',
              regNo: req.regNo!,
              dob: req.dob || '00000000',
              rollNo: 'TEMP',
              college: 'Mahendra Engineering College',
              email: req.email || '',
              phone: req.phone || '',
              gender: req.gender || Gender.MALE,
              residentialStatus: req.residentialStatus || ResidentialStatus.DAY_SCHOLAR,
              
              attendance: 0,
              fees: [
                { id: 'f1', description: 'Tuition Fee', amount: 55000, status: 'Pending' as const },
                ...(req.residentialStatus === ResidentialStatus.HOSTELER 
                  ? [{ id: 'f2', description: 'Hostel Fee', amount: 45000, status: 'Pending' as const }] 
                  : [{ id: 'f3', description: 'Bus Fee', amount: 15000, status: 'Pending' as const }]
                ),
                { id: 'f4', description: 'Training Fee', amount: 5000, status: 'Pending' as const },
                { id: 'f5', description: 'Breakage Fee', amount: 500, status: 'Pending' as const }
              ]
          };
          setStudents(prev => [...prev, student]);
      } else {
        const faculty = {
            id: req.id,
            name: req.name,
            role: UserRole.FACULTY,
            username: req.username!,
            password: req.password!,
            department: req.department!,
            facultyRole: req.facultyRole!,
            email: req.email || '',
            phone: req.phone || '',
            bio: '',
        };
        setFacultyList((prev: any[]) => [...prev, faculty]);
      }
      setPendingRequests((prev: PendingRequest[]) => prev.filter(r => r.id !== req.id));
      showSuccess("Request Approved and User Created!");
    } catch (err: any) {
      showError(err.message || "Failed to approve request");
    }
  };

  const rejectRequest = async (id: string) => {
    try {
      await rejectRegistration(id);
      setPendingRequests((prev: PendingRequest[]) => prev.filter(r => r.id !== id));
      showSuccess("Request Rejected");
    } catch (err: any) {
      showError(err.message || "Failed to reject request");
    }
  };

  // CRUD for Subjects
  const handleAddSubject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSubject.name || !newSubject.code) return;
    
    if (editingSubject) {
      try {
        const subjectPayload: Subject = {
          id: editingSubject.id,
          name: newSubject.name,
          code: newSubject.code,
          department: (user as Faculty).department,
          semester: newSubject.semester || '1'
        };
        const dbSub = await updateSubjectToDB(editingSubject.id, subjectPayload);
        const mappedSub: Subject = {
          id: dbSub.subject_id,
          name: dbSub.subject_name,
          code: dbSub.subject_code,
          department: dbSub.departments?.department_code as Department,
          semester: dbSub.semester?.toString() || '1'
        };
        setSubjects(prev => prev.map(s => s.id === editingSubject.id ? mappedSub : s));
        
        // Automatically fetch new student subjects (No Dues) so they show up immediately
        const { data: ssub } = await supabase.from('student_subjects').select('*');
        if (ssub) {
          setStudentSubjects(ssub.map((s: any) => ({ ...s, id: s.id, studentId: s.student_id, subjectId: s.subject_id, isArrear: s.is_arrear, noDueStatus: s.no_due_status, subjectName: s.subject_name })));
        }

        setEditingSubject(null);
        showSuccess("Subject Updated Successfully");
      } catch (err: any) {
        showError(err.message || "Failed to update subject");
        return;
      }
    } else {
      const subjectPayload: Subject = {
        id: '', // Will be assigned by DB
        name: newSubject.name,
        code: newSubject.code,
        department: (user as Faculty).department,
        semester: newSubject.semester || '1'
      };
      
      try {
        const dbSub = await addSubjectToDB(subjectPayload);
        const mappedSub: Subject = {
          id: dbSub.subject_id,
          name: dbSub.subject_name,
          code: dbSub.subject_code,
          department: dbSub.departments?.department_code as Department,
          semester: dbSub.semester?.toString() || '1'
        };
        setSubjects(prev => [...prev, mappedSub]);
        showSuccess("Subject Added Successfully");
      } catch (err: any) {
        showError(err.message || "Failed to add subject");
        return;
      }
    }
    setNewSubject({ name: '', code: '', semester: '1' });
  };

  const handleEditSubject = (subject: Subject) => {
    setEditingSubject(subject);
    setNewSubject({ name: subject.name, code: subject.code, semester: subject.semester });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // CRUD for Mappings
  const handleAddMapping = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMapping.facultyId || !newMapping.subjectId) return;
    
    if (editingMapping) {
      try {
        const dbMap = await updateFacultySubjectMappingToDB(
          editingMapping.id,
          newMapping.facultyId,
          newMapping.subjectId,
          (user as Faculty).department,
          newMapping.collegeClass || 'I Year',
          newMapping.section || Section.A
        );
        
        const mappedMap: FacultyClassMapping = {
          id: dbMap.id,
          facultyId: dbMap.faculty_id,
          subjectId: dbMap.subject_id,
          department: dbMap.departments?.department_code as Department,
          collegeClass: dbMap.year,
          section: dbMap.section as Section
        };
        
        setFacultyMappings(prev => prev.map(m => m.id === editingMapping.id ? mappedMap : m));
        setEditingMapping(null);
        showSuccess("Mapping Updated & No Dues Generated Successfully");
        
        // Automatically fetch new student subjects (No Dues) so they show up immediately
        const { data: ssub } = await supabase.from('student_subjects').select('*');
        if (ssub) {
          setStudentSubjects(ssub.map((s: any) => ({ ...s, id: s.id, studentId: s.student_id, subjectId: s.subject_id, isArrear: s.is_arrear, noDueStatus: s.no_due_status, subjectName: s.subject_name })));
        }
      } catch (err: any) {
        showError(err.message || "Failed to update mapping");
        return;
      }
    } else {
      try {
        const dbMap = await addFacultySubjectMappingToDB(
          newMapping.facultyId,
          newMapping.subjectId,
          (user as Faculty).department,
          newMapping.collegeClass || 'I Year',
          newMapping.section || Section.A
        );
        
        const mappedMap: FacultyClassMapping = {
          id: dbMap.id,
          facultyId: dbMap.faculty_id,
          subjectId: dbMap.subject_id,
          department: dbMap.departments?.department_code as Department,
          collegeClass: dbMap.year,
          section: dbMap.section as Section
        };
        setFacultyMappings(prev => [...prev, mappedMap]);
        showSuccess("Mapping Added & No Dues Generated Successfully");
        
        // Automatically fetch new student subjects (No Dues) so they show up immediately
        const { data: ssub } = await supabase.from('student_subjects').select('*');
        if (ssub) {
          setStudentSubjects(ssub.map((s: any) => ({ ...s, id: s.id, studentId: s.student_id, subjectId: s.subject_id, isArrear: s.is_arrear, noDueStatus: s.no_due_status, subjectName: s.subject_name })));
        }
      } catch (err: any) {
        showError(err.message || "Failed to add mapping");
        return;
      }
    }
    setNewMapping({ facultyId: '', subjectId: '', collegeClass: 'I Year', section: Section.A });
  };

  const handleEditMapping = (mapping: FacultyClassMapping) => {
    setEditingMapping(mapping);
    setNewMapping({ facultyId: mapping.facultyId, subjectId: mapping.subjectId, collegeClass: mapping.collegeClass, section: mapping.section });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Confirm Delete
  const confirmDelete = async () => {
    if (!itemToDelete) return;
    const { id, type } = itemToDelete;
    if (type === 'student') {
      try {
        await deleteStudentFromDB(id);
        setStudents(prev => prev.filter(s => s.id !== id));
        if (selectedStudent?.id === id) setSelectedStudent(null);
      } catch (err: any) {
        showError(err.message || "Failed to delete student");
        return;
      }
    } else if (type === 'faculty') {
      try {
        await deleteFacultyFromDB(id);
        setFacultyList((prev: any[]) => prev.filter(f => f.id !== id));
      } catch (err: any) {
        showError(err.message || "Failed to delete faculty");
        return;
      }
    } else if (type === 'subject') {
      try {
        await deleteSubjectFromDB(id);
        setSubjects(prev => prev.filter(s => s.id !== id));
        // Also remove mappings for this subject
        setFacultyMappings(prev => prev.filter(m => m.subjectId !== id));
        showSuccess("Subject Deleted Successfully");
      } catch (err: any) {
        showError(err.message || "Failed to delete subject");
        return;
      }
    } else if (type === 'mapping') {
      try {
        await deleteFacultySubjectMappingToDB(id);
        setFacultyMappings(prev => prev.filter(m => m.id !== id));
        const { data: ssub } = await supabase.from('student_subjects').select('*');
        if (ssub) {
          setStudentSubjects(ssub.map((s: any) => ({ ...s, id: s.id, studentId: s.student_id, subjectId: s.subject_id, isArrear: s.is_arrear, noDueStatus: s.no_due_status, subjectName: s.subject_name })));
        }
        showSuccess("Mapping deleted successfully!");
      } catch (err: any) {
        showError(err.message || "Failed to delete mapping");
      }
    } else if (type === 'class_advisor') {
        try {
          const { error } = await supabase.from('class_advisors').delete().eq('id', id);
          if (error) throw error;
          setClassAdvisors((prev: ClassAdvisorMapping[]) => prev.filter(a => a.id !== id));
        } catch (err: any) {
          showError(err.message || "Failed to delete class advisor");
          return;
        }
    }
    setItemToDelete(null);
    showSuccess(`${type.split('_').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ')} Deleted Successfully`);
  };

  const removeFaculty = (id: string) => {
    initiateDelete(id, 'faculty');
  };

  const renderProfile = () => {
    if (user.role === UserRole.PRINCIPAL) {
      return (
        <div className="bg-white rounded-xl shadow p-5 md:p-8 text-center animate-fade-in">
          <div className="w-16 h-16 md:w-24 md:h-24 bg-indigo-100 rounded-full flex items-center justify-center text-indigo-600 font-bold text-2xl md:text-3xl mx-auto mb-4">
            {user.name.charAt(0)}
          </div>
          <h2 className="text-2xl font-bold text-gray-800">{user.name}</h2>
          <p className="text-gray-500 mb-6">Principal</p>
          <p className="text-gray-600 max-w-2xl mx-auto">
            Welcome to the Principal Dashboard. You have full access to all departments, faculty, and student records.
          </p>
        </div>
      );
    }

    return <FacultyProfile user={user} setUser={setUser} setFacultyList={setFacultyList} 
showSuccess={showSuccess} showError={showError} updateFacultyProfile={updateFacultyProfile} facultySubmissions={facultySubmissions} />;
  };

  const renderAttendanceUI = () => {
    const currentDept = user.role === UserRole.FACULTY ? (user as Faculty).department : selectedDept;
    if (!currentDept || !selectedYear || !selectedSection) {
      return (
        <div className="bg-white rounded-xl shadow p-5 md:p-8 text-center animate-fade-in">
          <Activity size={48} className="mx-auto text-indigo-200 mb-4" />
          <h3 className="text-xl font-bold text-gray-800 mb-2">Select a Class to Take Attendance</h3>
          <p className="text-gray-500 mb-6">Please go to the Students tab and select a specific department, year, and section first.</p>
          <button onClick={() => setView('students')} className="bg-indigo-600 text-white px-6 py-2 rounded font-bold hover:bg-indigo-700 transition">Go to Students</button>
        </div>
      );
    }

    const sectionStudents = students.filter(s => s.department === currentDept && s.collegeClass === selectedYear && s.section === selectedSection);

    return (
      <div className="bg-white rounded-xl shadow p-3 md:p-6 animate-fade-in">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h2 className="text-2xl font-bold text-gray-800">Take Attendance</h2>
            <p className="text-gray-500">{currentDept} - {selectedYear} - Section {selectedSection}</p>
          </div>
          <button onClick={submitAttendance} className="bg-green-600 text-white px-6 py-2 rounded font-bold hover:bg-green-700 transition flex items-center gap-2">
            <Check size={20} /> Submit Attendance
          </button>
        </div>

        <div className="flex gap-4 mb-6 p-4 bg-gray-50 rounded-lg border border-gray-100">
          <div>
            <label className="block text-xs font-bold text-gray-500 mb-1">Date</label>
            <input 
              type="date" 
              className="bg-gray-100 border border-gray-200 rounded px-3 py-1.5 text-sm cursor-not-allowed text-gray-500"
              value={attendanceDate}
              disabled
              title="Date is locked to today"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-gray-500 mb-1">Period / Time Slot</label>
            <select 
              className="bg-gray-100 border border-gray-200 rounded px-3 py-1.5 text-sm cursor-not-allowed text-gray-500"
              value={attendancePeriod}
              disabled
              title="Period is automatically selected based on current time"
            >
              {[1, 2, 3, 4, 5, 6, 7].map(p => (
                <option key={p} value={`Period ${p}`}>Period {p}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-gray-50 border-b">
                <th className="p-4 font-bold text-gray-600">Roll No</th>
                <th className="p-4 font-bold text-gray-600">Name</th>
                <th className="p-4 font-bold text-gray-600 text-center">Status</th>
              </tr>
            </thead>
            <tbody>
              {sectionStudents.map(s => (
                <tr key={s.id} className="border-b hover:bg-gray-50 transition">
                  <td className="p-4 text-gray-700 font-medium">{s.rollNo}</td>
                  <td className="p-4 text-gray-800">{s.name}</td>
                  <td className="p-4">
                    <div className="flex justify-center gap-4">
                      <button 
                        onClick={() => setAttendanceData(prev => ({...prev, [s.id]: 'Present'}))}
                        className={`w-10 h-10 rounded-full font-bold transition flex items-center justify-center ${attendanceData[s.id] === 'Present' ? 'bg-green-600 text-white' : 'bg-gray-100 text-gray-400 hover:bg-green-100 hover:text-green-600'}`}
                      >
                        P
                      </button>
                      <button 
                        onClick={() => setAttendanceData(prev => ({...prev, [s.id]: 'Absent'}))}
                        className={`w-10 h-10 rounded-full font-bold transition flex items-center justify-center ${attendanceData[s.id] === 'Absent' ? 'bg-red-600 text-white' : 'bg-gray-100 text-gray-400 hover:bg-red-100 hover:text-red-600'}`}
                      >
                        A
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  };


  const renderSubjectManagement = () => {
    const isHOD = user.role === UserRole.FACULTY && (user as Faculty).facultyRole === FacultyRole.HOD;
    if (!isHOD) return null;
    const dept = (user as Faculty).department;
    const deptSubjects = subjects.filter(s => s.department === dept);

    return (
      <div className="space-y-8 animate-fade-in">
        <div className="bg-white rounded-xl shadow p-3 md:p-6">
          <h3 className="text-xl font-bold mb-6 flex items-center gap-2 text-indigo-900">
            <BookOpen size={24} /> {editingSubject ? 'Edit Subject' : 'Add New Subject'}
          </h3>
          <form onSubmit={handleAddSubject} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
            <div>
              <label className="block text-xs font-bold text-gray-500 mb-1 uppercase">Subject Name</label>
              <input required placeholder="e.g. Data Structures" className="w-full bg-white text-gray-900 border border-gray-300 p-2 rounded focus:ring-2 focus:ring-indigo-500 outline-none" value={newSubject.name} onChange={e => setNewSubject({...newSubject, name: e.target.value})} />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-500 mb-1 uppercase">Subject Code</label>
              <input required placeholder="e.g. CS8391" className="w-full bg-white text-gray-900 border border-gray-300 p-2 rounded focus:ring-2 focus:ring-indigo-500 outline-none" value={newSubject.code} onChange={e => setNewSubject({...newSubject, code: e.target.value})} />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-500 mb-1 uppercase">Semester</label>
              <select className="w-full bg-white text-gray-900 border border-gray-300 p-2 rounded focus:ring-2 focus:ring-indigo-500 outline-none" value={newSubject.semester} onChange={e => setNewSubject({...newSubject, semester: e.target.value})}>
                {[1,2,3,4,5,6,7,8].map(s => <option key={s} value={s}>Semester {s}</option>)}
              </select>
            </div>
            <div className="flex gap-2">
              <button type="submit" className="flex-1 bg-indigo-600 text-white font-bold rounded py-2 hover:bg-indigo-700 transition shadow-md">
                {editingSubject ? 'Update' : 'Add Subject'}
              </button>
              {editingSubject && (
                <button type="button" onClick={() => { setEditingSubject(null); setNewSubject({name:'', code:'', semester:'1'}); }} className="px-4 py-2 bg-gray-100 text-gray-600 rounded hover:bg-gray-200 transition">Cancel</button>
              )}
            </div>
          </form>
        </div>

        <div className="bg-white rounded-xl shadow overflow-hidden">
          <div className="p-3 md:p-6 border-b bg-gray-50">
            <h3 className="font-bold text-gray-800">Department Subjects ({dept})</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="bg-gray-50 border-b text-xs uppercase text-gray-500">
                  <th className="p-4 font-bold">Code</th>
                  <th className="p-4 font-bold">Subject Name</th>
                  <th className="p-4 font-bold">Semester</th>
                  <th className="p-4 font-bold text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {deptSubjects.length === 0 && (
                  <tr><td colSpan={4} className="p-5 md:p-8 text-center text-gray-400">No subjects defined yet.</td></tr>
                )}
                {deptSubjects.map(s => (
                  <tr key={s.id} className="border-b hover:bg-gray-50 transition">
                    <td className="p-4 font-mono text-sm font-bold text-indigo-600">{s.code}</td>
                    <td className="p-4 text-gray-800 font-medium">{s.name}</td>
                    <td className="p-4 text-gray-600">Semester {s.semester}</td>
                    <td className="p-4 text-right">
                      <div className="flex justify-end gap-2">
                        <button onClick={() => handleEditSubject(s)} className="p-2 text-blue-600 hover:bg-blue-50 rounded transition"><Edit3 size={18}/></button>
                        <button onClick={() => initiateDelete(s.id, 'subject')} className="p-2 text-red-600 hover:bg-red-50 rounded transition"><Trash2 size={18}/></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  };


  const [newAdvisor, setNewAdvisor] = useState({ facultyId: '', collegeClass: 'I Year', section: Section.A });
  const [editingAdvisor, setEditingAdvisor] = useState<any>(null);

  const handleAddAdvisor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAdvisor.facultyId) return showError("Please select a faculty.");
    try {
      if (editingAdvisor) {
        const { data, error } = await supabase.from('class_advisors').update({
          faculty_id: newAdvisor.facultyId,
          year: newAdvisor.collegeClass,
          section: newAdvisor.section
        }).eq('id', editingAdvisor.id).select().single();
        if (error) throw error;
        setClassAdvisors(prev => prev.map(a => a.id === editingAdvisor.id ? { ...a, facultyId: data.faculty_id, collegeClass: data.year, section: data.section as Section } : a));
        showSuccess("Class Advisor updated successfully!");
        setEditingAdvisor(null);
      } else {
        const { data: deptData } = await supabase.from('departments').select('id').eq('department_code', (user as Faculty).department).single();
        const { data, error } = await supabase.from('class_advisors').insert({
          faculty_id: newAdvisor.facultyId,
          department_id: deptData?.id,
          year: newAdvisor.collegeClass,
          section: newAdvisor.section
        }).select().single();
        if (error) throw error;
        setClassAdvisors(prev => [...prev, { id: data.id, facultyId: newAdvisor.facultyId, department: (user as Faculty).department, collegeClass: newAdvisor.collegeClass, section: newAdvisor.section }]);
        showSuccess("Class Advisor assigned successfully!");
      }
      setNewAdvisor({ facultyId: '', collegeClass: 'I Year', section: Section.A });
    } catch (e: any) {
      showError(e.message);
    }
  };

  const handleEditAdvisor = (adv: any) => {
    setEditingAdvisor(adv);
    setNewAdvisor({ facultyId: adv.facultyId, collegeClass: adv.collegeClass, section: adv.section as Section });
  };

  const renderClassAdvisors = () => {
    const isHOD = user.role === UserRole.FACULTY && (user as Faculty).facultyRole === FacultyRole.HOD;
    if (!isHOD) return null;
    const dept = (user as Faculty).department;
    const deptFaculty = facultyList.filter(f => f.department === dept);
    const deptAdvisors = classAdvisors.filter(a => a.department === dept);

    return (
      <div className="space-y-8 animate-fade-in">
        <div className="bg-white rounded-xl shadow p-3 md:p-6">
          <h3 className="text-xl font-bold mb-6 flex items-center gap-2 text-indigo-900">
            <Users size={24} /> {editingAdvisor ? 'Edit Class Advisor' : 'Assign Class Advisor'}
          </h3>
          <form onSubmit={handleAddAdvisor} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
            <div>
              <label className="block text-xs font-bold text-gray-500 mb-1 uppercase">Faculty</label>
              <select required className="w-full bg-white text-gray-900 border border-gray-300 p-2 rounded focus:ring-2 focus:ring-indigo-500 outline-none" value={newAdvisor.facultyId} onChange={e => setNewAdvisor({...newAdvisor, facultyId: e.target.value})}>
                <option value="">Select Faculty</option>
                {deptFaculty.map(f => <option key={f.id} value={f.id}>{f.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-500 mb-1 uppercase">Year</label>
              <select className="w-full bg-white text-gray-900 border border-gray-300 p-2 rounded focus:ring-2 focus:ring-indigo-500 outline-none" value={newAdvisor.collegeClass} onChange={e => setNewAdvisor({...newAdvisor, collegeClass: e.target.value})}>
                {['I Year', 'II Year', 'III Year', 'IV Year'].map(y => <option key={y} value={y}>{y}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-500 mb-1 uppercase">Section</label>
              <select className="w-full bg-white text-gray-900 border border-gray-300 p-2 rounded focus:ring-2 focus:ring-indigo-500 outline-none" value={newAdvisor.section} onChange={e => setNewAdvisor({...newAdvisor, section: e.target.value as Section})}>
                {Object.values(Section).map(s => <option key={s} value={s}>Section {s}</option>)}
              </select>
            </div>
            <div className="flex gap-2">
              <button type="submit" className="flex-1 bg-indigo-600 text-white font-bold rounded py-2 hover:bg-indigo-700 transition shadow-md">
                {editingAdvisor ? 'Update' : 'Assign'}
              </button>
              {editingAdvisor && (
                <button type="button" onClick={() => { setEditingAdvisor(null); setNewAdvisor({facultyId:'', collegeClass:'I Year', section: Section.A}); }} className="px-4 py-2 bg-gray-100 text-gray-600 rounded hover:bg-gray-200 transition">Cancel</button>
              )}
            </div>
          </form>
        </div>

        <div className="bg-white rounded-xl shadow overflow-hidden">
          <div className="p-3 md:p-6 border-b bg-gray-50">
            <h3 className="font-bold text-gray-800">Class Advisors ({dept})</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="bg-gray-50 border-b text-xs uppercase text-gray-500">
                  <th className="p-4 font-bold">Faculty</th>
                  <th className="p-4 font-bold">Class</th>
                  <th className="p-4 font-bold text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {deptAdvisors.length === 0 && (
                  <tr><td colSpan={3} className="p-5 md:p-8 text-center text-gray-400">No class advisors assigned yet.</td></tr>
                )}
                {deptAdvisors.map(a => {
                  const faculty = facultyList.find(f => f.id === a.facultyId);
                  return (
                    <tr key={a.id} className="border-b hover:bg-gray-50 transition">
                      <td className="p-4">
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 bg-indigo-100 rounded-full flex items-center justify-center text-indigo-600 font-bold text-xs">{faculty?.name.charAt(0)}</div>
                          <span className="text-gray-800 font-medium">{faculty?.name}</span>
                        </div>
                      </td>
                      <td className="p-4">
                        <span className="px-2 py-1 bg-blue-100 text-blue-700 rounded text-xs font-bold">{a.collegeClass} - {a.section}</span>
                      </td>
                      <td className="p-4 text-right">
                        <div className="flex justify-end gap-2">
                          <button onClick={() => handleEditAdvisor(a)} className="p-2 text-blue-600 hover:bg-blue-50 rounded transition"><Edit3 size={18}/></button>
                          <button onClick={() => initiateDelete(a.id, 'class_advisor')} className="p-2 text-red-600 hover:bg-red-50 rounded transition"><Trash2 size={18}/></button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  };

  const renderFacultyMapping = () => {
    const isHOD = user.role === UserRole.FACULTY && (user as Faculty).facultyRole === FacultyRole.HOD;
    if (!isHOD) return null;
    const dept = (user as Faculty).department;
    const deptFaculty = facultyList.filter(f => f.department === dept);
    const deptSubjects = subjects.filter(s => s.department === dept);
    const deptMappings = facultyMappings.filter(m => m.department === dept);

    return (
      <div className="space-y-8 animate-fade-in">
        <div className="bg-white rounded-xl shadow p-3 md:p-6">
          <h3 className="text-xl font-bold mb-6 flex items-center gap-2 text-indigo-900">
            <MapPin size={24} /> {editingMapping ? 'Edit Mapping' : 'Map Faculty to Class'}
          </h3>
          <form onSubmit={handleAddMapping} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4 items-end">
            <div>
              <label className="block text-xs font-bold text-gray-500 mb-1 uppercase">Faculty</label>
              <select required className="w-full bg-white text-gray-900 border border-gray-300 p-2 rounded focus:ring-2 focus:ring-indigo-500 outline-none" value={newMapping.facultyId} onChange={e => setNewMapping({...newMapping, facultyId: e.target.value})}>
                <option value="">Select Faculty</option>
                {deptFaculty.map(f => <option key={f.id} value={f.id}>{f.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-500 mb-1 uppercase">Subject</label>
              <select required className="w-full bg-white text-gray-900 border border-gray-300 p-2 rounded focus:ring-2 focus:ring-indigo-500 outline-none" value={newMapping.subjectId} onChange={e => setNewMapping({...newMapping, subjectId: e.target.value})}>
                <option value="">Select Subject</option>
                {deptSubjects.map(s => <option key={s.id} value={s.id}>{s.code} - {s.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-500 mb-1 uppercase">Year</label>
              <select className="w-full bg-white text-gray-900 border border-gray-300 p-2 rounded focus:ring-2 focus:ring-indigo-500 outline-none" value={newMapping.collegeClass} onChange={e => setNewMapping({...newMapping, collegeClass: e.target.value})}>
                {['I Year', 'II Year', 'III Year', 'IV Year'].map(y => <option key={y} value={y}>{y}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-500 mb-1 uppercase">Section</label>
              <select className="w-full bg-white text-gray-900 border border-gray-300 p-2 rounded focus:ring-2 focus:ring-indigo-500 outline-none" value={newMapping.section} onChange={e => setNewMapping({...newMapping, section: e.target.value as Section})}>
                {Object.values(Section).map(s => <option key={s} value={s}>Section {s}</option>)}
              </select>
            </div>
            <div className="flex gap-2">
              <button type="submit" className="flex-1 bg-indigo-600 text-white font-bold rounded py-2 hover:bg-indigo-700 transition shadow-md">
                {editingMapping ? 'Update' : 'Map Class'}
              </button>
              {editingMapping && (
                <button type="button" onClick={() => { setEditingMapping(null); setNewMapping({facultyId:'', subjectId:'', collegeClass:'I Year', section: Section.A}); }} className="px-4 py-2 bg-gray-100 text-gray-600 rounded hover:bg-gray-200 transition">Cancel</button>
              )}
            </div>
          </form>
        </div>

        <div className="bg-white rounded-xl shadow overflow-hidden">
          <div className="p-3 md:p-6 border-b bg-gray-50">
            <h3 className="font-bold text-gray-800">Class Mappings ({dept})</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="bg-gray-50 border-b text-xs uppercase text-gray-500">
                  <th className="p-4 font-bold">Faculty</th>
                  <th className="p-4 font-bold">Subject</th>
                  <th className="p-4 font-bold">Class</th>
                  <th className="p-4 font-bold text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {deptMappings.length === 0 && (
                  <tr><td colSpan={4} className="p-5 md:p-8 text-center text-gray-400">No mappings created yet.</td></tr>
                )}
                {deptMappings.map(m => {
                  const faculty = facultyList.find(f => f.id === m.facultyId);
                  const subject = subjects.find(s => s.id === m.subjectId);
                  return (
                    <tr key={m.id} className="border-b hover:bg-gray-50 transition">
                      <td className="p-4">
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 bg-indigo-100 rounded-full flex items-center justify-center text-indigo-600 font-bold text-xs">{faculty?.name.charAt(0)}</div>
                          <span className="text-gray-800 font-medium">{faculty?.name}</span>
                        </div>
                      </td>
                      <td className="p-4">
                        <p className="text-gray-800 font-medium">{subject?.name}</p>
                        <p className="text-xs text-gray-500 font-mono">{subject?.code}</p>
                      </td>
                      <td className="p-4">
                        <span className="px-2 py-1 bg-blue-100 text-blue-700 rounded text-xs font-bold">{m.collegeClass} - {m.section}</span>
                      </td>
                      <td className="p-4 text-right">
                        <div className="flex justify-end gap-2">
                          <button onClick={() => handleEditMapping(m)} className="p-2 text-blue-600 hover:bg-blue-50 rounded transition"><Edit3 size={18}/></button>
                          <button onClick={() => initiateDelete(m.id, 'mapping')} className="p-2 text-red-600 hover:bg-red-50 rounded transition"><Trash2 size={18}/></button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  };

  const renderRequests = () => {
    const isHOD = user.role === UserRole.FACULTY && (user as Faculty).facultyRole === FacultyRole.HOD;
    const isPrincipal = user.role === UserRole.PRINCIPAL;
    const isClassAdvisor = classAdvisors.some(a => a.facultyId === user.id);
    
    // Determine accessible tabs
    const showMyRequests = isHOD || isClassAdvisor || (user.role === UserRole.FACULTY && !isHOD);
    const showStudentRequests = isHOD || isPrincipal || isClassAdvisor;
    const showFacultiesRequests = isHOD || isPrincipal;
    
    // Safety check for tab
    if (requestTab === 'MY_REQUESTS' && !showMyRequests) setRequestTab('STUDENT_REQUESTS');
    if (requestTab === 'FACULTIES_REQUESTS' && !showFacultiesRequests) setRequestTab('STUDENT_REQUESTS');

    const myRequests = gatePassRequests.filter(r => r.facultyId === user.id);
    
    const studentRequests = gatePassRequests.filter(r => {
      if (!r.studentId) return false;
      
      if (isPrincipal) {
        return r.targetRole === 'PRINCIPAL' && r.hodApproval === RequestStatus.APPROVED;
      }
      
      if (isHOD && (user as Faculty).department === r.department) {
        if (r.targetRole === 'HOD' || r.targetRole === 'PRINCIPAL') return true;
      }
      
      if (isClassAdvisor) {
         const isMyStudent = classAdvisors.some(a => a.facultyId === user.id && a.department === r.department && a.collegeClass === r.collegeClass && a.section === r.section);
         if (r.targetRole === 'CLASS_ADVISOR' && isMyStudent) return true;
      }
      
      return false;
    });
    
    const facultiesRequests = gatePassRequests.filter(r => {
      if (!r.facultyId) return false;
      
      if (isPrincipal) {
        return r.targetRole === 'PRINCIPAL';
      }
      
      if (isHOD) {
        const faculty = facultyList.find(f => f.id === r.facultyId);
        const reqDept = faculty ? faculty.department : r.department;
        return reqDept === (user as Faculty).department && r.targetRole === 'HOD';
      }
      return false;
    });

    const activeList = requestTab === 'MY_REQUESTS' ? myRequests : 
                       requestTab === 'STUDENT_REQUESTS' ? studentRequests : 
                       facultiesRequests;

    const handleApprove = async (req: GatePassRequest) => {
      let hodApp = req.hodApproval;
      let wardenApp = req.wardenApproval;
      
      if (isHOD && req.targetRole === 'PRINCIPAL') {
         // HOD approves forward to principal
         hodApp = RequestStatus.APPROVED;
      } else if (isHOD || isClassAdvisor) {
         hodApp = RequestStatus.APPROVED; // General approval
      }
      
      if (user.role === UserRole.FACULTY && (user as Faculty).facultyRole === FacultyRole.WARDEN) wardenApp = RequestStatus.APPROVED;
      if (isPrincipal) {
        hodApp = RequestStatus.APPROVED;
        wardenApp = RequestStatus.APPROVED;
      }
      
      let overall = RequestStatus.PENDING;
      if (req.targetRole === 'PRINCIPAL' && !isPrincipal && hodApp === RequestStatus.APPROVED) {
         overall = RequestStatus.PENDING; // Needs principal
      } else {
         if (req.type === RequestType.OUTPASS || req.type === RequestType.LEAVE) {
           if (hodApp === RequestStatus.APPROVED && wardenApp === RequestStatus.APPROVED) overall = RequestStatus.APPROVED;
         } else {
           if (hodApp === RequestStatus.APPROVED) overall = RequestStatus.APPROVED;
         }
      }
      
      const updates = { hodApproval: hodApp, wardenApproval: wardenApp, status: overall };
      try {
        await updateRequestStatus(req.id, updates);
        setGatePassRequests((prev: GatePassRequest[]) => prev.map(r => r.id === req.id ? { ...r, ...updates } : r));
        showSuccess("Request Approved");
      } catch(e) { console.error(e); }
    };

    const handleReject = async (req: GatePassRequest) => {
      let hodApp = req.hodApproval;
      let wardenApp = req.wardenApproval;
      
      if (isHOD || isClassAdvisor) hodApp = RequestStatus.REJECTED;
      if (user.role === UserRole.FACULTY && (user as Faculty).facultyRole === FacultyRole.WARDEN) wardenApp = RequestStatus.REJECTED;
      if (isPrincipal) {
        hodApp = RequestStatus.REJECTED;
        wardenApp = RequestStatus.REJECTED;
      }
      
      const updates = { hodApproval: hodApp, wardenApproval: wardenApp, status: RequestStatus.REJECTED };
      try {
        await updateRequestStatus(req.id, updates);
        setGatePassRequests((prev: GatePassRequest[]) => prev.map(r => r.id === req.id ? { ...r, ...updates } : r));
        showSuccess("Request Rejected");
      } catch(e) { console.error(e); }
    };

    return (
      <div className="space-y-6 animate-fade-in">
        <h2 className="text-2xl font-bold text-indigo-900 mt-8">Requests Management</h2>
        
        <div className="flex gap-4 border-b border-gray-200">
          {showMyRequests && (
            <button onClick={() => setRequestTab('MY_REQUESTS')} className={`pb-2 font-bold ${requestTab === 'MY_REQUESTS' ? 'border-b-2 border-indigo-600 text-indigo-600' : 'text-gray-500 hover:text-gray-800'}`}>
              My Requests ({myRequests.length})
            </button>
          )}
          {showStudentRequests && (
            <button onClick={() => setRequestTab('STUDENT_REQUESTS')} className={`pb-2 font-bold ${requestTab === 'STUDENT_REQUESTS' ? 'border-b-2 border-indigo-600 text-indigo-600' : 'text-gray-500 hover:text-gray-800'}`}>
              Student Requests ({studentRequests.length})
            </button>
          )}
          {showFacultiesRequests && (
            <button onClick={() => setRequestTab('FACULTIES_REQUESTS')} className={`pb-2 font-bold ${requestTab === 'FACULTIES_REQUESTS' ? 'border-b-2 border-indigo-600 text-indigo-600' : 'text-gray-500 hover:text-gray-800'}`}>
              Faculty Requests ({facultiesRequests.length})
            </button>
          )}
        </div>

        <div className="bg-white rounded-xl shadow overflow-hidden overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-gray-50 border-b text-xs uppercase text-gray-500">
                <th className="p-4 font-bold">Requester</th>
                <th className="p-4 font-bold">Type</th>
                <th className="p-4 font-bold">Target</th>
                <th className="p-4 font-bold">Reason</th>
                <th className="p-4 font-bold">Date</th>
                <th className="p-4 font-bold">Status</th>
                {requestTab !== 'MY_REQUESTS' && <th className="p-4 font-bold">Actions</th>}
              </tr>
            </thead>
            <tbody>
                {activeList.map(r => {
                  const isStudentReq = !!r.studentId;
                  const reqStudent = isStudentReq ? students.find(s => s.rollNo === r.studentId || s.id === r.studentId) : null;
                  const reqFaculty = !isStudentReq ? facultyList.find(f => f.id === r.facultyId) : null;

                  return (
                  <tr key={r.id} className="border-b hover:bg-gray-50">
                    <td className="p-4">
                      <p 
                        className="font-bold text-gray-800 cursor-pointer hover:text-indigo-600 hover:underline"
                        onClick={() => {
                          if (isStudentReq && reqStudent) {
                            setSelectedStudent(reqStudent);
                            setView('students');
                          } else if (reqFaculty) {
                            setSelectedFaculty(reqFaculty);
                            setView('faculty_list');
                          }
                        }}
                      >
                        {r.studentName}
                      </p>
                      <p className="text-xs text-gray-500">{r.department} - {r.collegeClass || 'Faculty'}</p>
                    </td>
                  <td className="p-4 font-bold text-gray-800">{r.type}</td>
                  <td className="p-4 text-xs font-bold text-indigo-600">{r.targetRole || 'HOD'}</td>
                  <td className="p-4 text-gray-600 max-w-xs truncate">{r.reason}</td>
                  <td className="p-4 text-gray-600">{r.date}</td>
                  <td className="p-4">
                    <span className={`px-2 py-1 rounded text-xs font-bold ${
                      r.status === RequestStatus.APPROVED ? 'bg-green-100 text-green-700' :
                      r.status === RequestStatus.REJECTED ? 'bg-red-100 text-red-700' : 'bg-yellow-100 text-yellow-700'
                    }`}>{r.status}</span>
                  </td>
                  {requestTab !== 'MY_REQUESTS' && (
                    <td className="p-4">
                      {(() => {
                        let canAct = false;
                        if (r.status?.toLowerCase() === 'pending') {
                          if (isPrincipal) canAct = true;
                          else if (isHOD) {
                            if (r.targetRole === 'PRINCIPAL') {
                               if (r.hodApproval?.toLowerCase() === 'pending') canAct = true;
                            } else {
                               if (r.hodApproval?.toLowerCase() === 'pending') canAct = true;
                            }
                          } else if (isClassAdvisor) {
                            if (r.targetRole === 'CLASS_ADVISOR' && r.hodApproval?.toLowerCase() === 'pending') canAct = true;
                          }
                          
                          if (user.role === UserRole.FACULTY && (user as Faculty).facultyRole === FacultyRole.WARDEN && r.wardenApproval?.toLowerCase() === 'pending') canAct = true;
                        }
                        
                        return canAct ? (
                          <div className="flex gap-2">
                            <button onClick={() => handleApprove(r)} className="p-2 bg-green-100 text-green-600 rounded hover:bg-green-200 transition"><Check size={18}/></button>
                            <button onClick={() => handleReject(r)} className="p-2 bg-red-100 text-red-600 rounded hover:bg-red-200 transition"><X size={18}/></button>
                          </div>
                        ) : (
                          <span className="text-xs text-gray-400 italic">
                            {r.status?.toLowerCase() === 'pending' ? "Waiting for other approvals" : "Actioned"}
                          </span>
                        );
                      })()}
                    </td>
                  )}
                </tr>
                )})}
              </tbody>
          </table>
          {activeList.length === 0 && (
            <div className="p-5 md:p-8 text-center text-gray-400">
              No requests in this section.
            </div>
          )}
        </div>
      </div>
    );
  };
  const handleUpdateNoDue = async (studentId: string, subjectId: string, status: NoDueStatus) => {
    const subject = subjects.find(s => s.id === subjectId);
    const subjectName = subject?.name || 'Unknown Subject';

    try {
      await upsertStudentSubjectNoDue(studentId, subjectId, subjectName, status);
      
      setStudentSubjects(prev => {
        const existing = prev.find(ss => ss.studentId === studentId && ss.subjectId === subjectId);
        if (existing) {
          return prev.map(ss => ss.id === existing.id ? { ...ss, noDueStatus: status } : ss);
        } else {
          return [...prev, {
            id: `ss${Date.now()}`,
            studentId,
            subjectId,
            subjectName,
            isArrear: false,
            type: PaperType.CURRENT,
            noDueStatus: status
          }];
        }
      });
      showSuccess(`No Dues status updated to ${status}`);
    } catch (err: any) {
      showError(err.message || 'Failed to update No Dues');
    }
  };

  const renderInternalMarks = () => {
  if (user.role === UserRole.FACULTY) {
    const myMappings = facultyMappings.filter(m => m.facultyId === user.id);
    const myAdvisingClass = classAdvisors.find(a => a.facultyId === user.id);
    
    if (!selectedMapping && !selectedAdvisorClass) {
      return (
        <div className="space-y-6 animate-fade-in-up">
          <h2 className="text-2xl font-bold text-gray-900 border-b pb-4">Internal Marks</h2>
          
          {myAdvisingClass && (
            <div className="mb-8">
              <h3 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2"><Users size={20} className="text-indigo-600"/> My Class (Class Advisor)</h3>
              <div className="bg-white p-3 md:p-6 rounded-xl shadow-sm border border-indigo-100 hover:shadow-md transition cursor-pointer" onClick={() => setSelectedAdvisorClass(myAdvisingClass)}>
                <h3 className="text-lg font-bold text-indigo-900 mb-2">Class Advisor View</h3>
                <p className="text-sm text-gray-500 mb-1">{myAdvisingClass.collegeClass} - Section {myAdvisingClass.section}</p>
                <p className="text-sm text-gray-500">{myAdvisingClass.department}</p>
              </div>
            </div>
          )}

          <div>
            <h3 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2"><BookOpen size={20} className="text-indigo-600"/> Assigned Classes (Subject Faculty)</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 md:p-6">
              {myMappings.map(mapping => {
                const subject = subjects.find(s => s.id === mapping.subjectId);
                return (
                  <div key={mapping.id} onClick={() => setSelectedMapping(mapping)} className="bg-white p-3 md:p-6 rounded-xl shadow-sm border border-gray-100 hover:shadow-md transition cursor-pointer">
                    <h3 className="text-lg font-bold text-indigo-900 mb-2">{subject?.name}</h3>
                    <p className="text-sm text-gray-500 mb-1">{mapping.collegeClass} - Section {mapping.section}</p>
                    <p className="text-sm text-gray-500">{mapping.department}</p>
                  </div>
                );
              })}
              {myMappings.length === 0 && <p className="text-gray-500">No classes assigned.</p>}
            </div>
          </div>
        </div>
      );
    }

    if (selectedAdvisorClass) {
      const classStudents = students.filter(s => s.department === selectedAdvisorClass.department && s.collegeClass === selectedAdvisorClass.collegeClass && s.section === selectedAdvisorClass.section);
      
      // Get all subjects for this class's department/year
      const classSubjects = subjects.filter(s => s.department === selectedAdvisorClass.department && s.semester === (selectedAdvisorClass.collegeClass.includes('I Year') ? '1' : selectedAdvisorClass.collegeClass.includes('II Year') ? '3' : selectedAdvisorClass.collegeClass.includes('III Year') ? '5' : '7')); // Rough approximation, ideally we map correctly or show all internal marks available

      return (
        <div className="space-y-6 animate-fade-in-up">
          <div className="flex items-center gap-4 border-b pb-4">
            <button onClick={() => setSelectedAdvisorClass(null)} className="p-2 hover:bg-gray-100 rounded-full transition"><ChevronLeft size={20} /></button>
            <h2 className="text-2xl font-bold text-gray-900">Internal Marks: My Class ({selectedAdvisorClass.collegeClass} - {selectedAdvisorClass.section})</h2>
          </div>
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-gray-50 border-b">
                <tr>
                  <th className="p-4 font-semibold text-gray-600">Roll number</th>
                  <th className="p-4 font-semibold text-gray-600">Name</th>
                  <th className="p-4 font-semibold text-gray-600">All Marks</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {classStudents.map(student => {
                  const studentMarks = internalMarks.filter(m => m.student_id === student.rollNo);
                  return (
                    <tr key={student.id} className="hover:bg-gray-50 transition">
                      <td className="p-4 text-gray-900 font-medium align-top">{student.rollNo}</td>
                      <td className="p-4 text-gray-600 align-top">{student.name}</td>
                      <td className="p-4">
                        <div className="flex flex-wrap gap-2">
                           {studentMarks.length > 0 ? studentMarks.map(m => (
                             <span key={m.id} className="text-xs bg-indigo-50 text-indigo-700 px-2 py-1 rounded border border-indigo-100">
                               {m.subject}: <strong>{m.mark}/{m.max_mark}</strong>
                             </span>
                           )) : <span className="text-xs text-gray-400">No marks entered yet</span>}
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {classStudents.length === 0 && <tr><td colSpan={3} className="p-4 text-center text-gray-500">No students found in this class.</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      );
    }

    const classStudents = students.filter(s => s.department === selectedMapping.department && s.collegeClass === selectedMapping.collegeClass && s.section === selectedMapping.section);
    const subject = subjects.find(s => s.id === selectedMapping.subjectId);

    const handleUpdateMark = async (studentId: string, markStr: string) => {
      const mark = parseFloat(markStr);
      if (isNaN(mark) || mark < 0 || mark > 100) return;
      try {
        await upsertInternalMark(studentId, selectedMapping.subjectId, user.id, mark);
        const newMarks = await fetchAllInternalMarks();
        setInternalMarks(newMarks);
        showSuccess("Internal mark saved successfully!");
      } catch (err: any) {
        showError(err.message || "Failed to save internal mark");
      }
    };

    return (
      <div className="space-y-6 animate-fade-in-up">
        <div className="flex items-center gap-4 border-b pb-4">
          <button onClick={() => setSelectedMapping(null)} className="p-2 hover:bg-gray-100 rounded-full transition"><ChevronLeft size={20} /></button>
          <h2 className="text-2xl font-bold text-gray-900">Internal Marks: {subject?.name} ({selectedMapping.collegeClass} - {selectedMapping.section})</h2>
        </div>
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-gray-50 border-b">
              <tr>
                <th className="p-4 font-semibold text-gray-600">Roll number</th>
                <th className="p-4 font-semibold text-gray-600">Name</th>
                <th className="p-4 font-semibold text-gray-600">Mark (out of 100)</th>
                <th className="p-4 font-semibold text-gray-600">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {classStudents.map(student => {
                const currentMarkObj = internalMarks.find(m => m.student_id === student.rollNo && m.subject_id === selectedMapping.subjectId);
                const currentMark = currentMarkObj ? currentMarkObj.mark : '';
                return (
                  <tr key={student.id} className="hover:bg-gray-50 transition">
                    <td className="p-4 text-gray-900 font-medium">{student.rollNo}</td>
                    <td className="p-4 text-gray-600">{student.name}</td>
                    <td className="p-4">
                      <input 
                        type="number" 
                        min="0" max="100" 
                        defaultValue={currentMark}
                        onBlur={(e) => {
                          if (e.target.value !== '' && Number(e.target.value) !== currentMark) {
                             handleUpdateMark(student.rollNo, e.target.value);
                          }
                        }}
                        className="w-24 border rounded p-1"
                        placeholder="--"
                      />
                    </td>
                    <td className="p-4">
                      <span className="text-xs text-gray-400 italic">Auto-saves on blur</span>
                    </td>
                  </tr>
                );
              })}
              {classStudents.length === 0 && <tr><td colSpan={4} className="p-4 text-center text-gray-500">No students found in this class.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    );
  }
  return null;
};


  const renderNoDues = () => {
    if (user.role === UserRole.FACULTY) {
      const myMappings = facultyMappings.filter(m => m.facultyId === user.id);
      
      if (!selectedMapping) {
        return (
          <div className="space-y-6 animate-fade-in-up">
            <h2 className="text-2xl font-bold text-gray-900 border-b pb-4">My Assigned Classes (No Dues Clearance)</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 md:p-6">
              {myMappings.map(mapping => {
                const subject = subjects.find(s => s.id === mapping.subjectId);
                return (
                  <div key={mapping.id} onClick={() => setSelectedMapping(mapping)} className="bg-white p-3 md:p-6 rounded-xl shadow-sm border border-gray-100 hover:shadow-md transition cursor-pointer">
                    <h3 className="text-lg font-bold text-indigo-900 mb-2">{subject?.name}</h3>
                    <p className="text-sm text-gray-500 mb-1">{mapping.collegeClass} - Section {mapping.section}</p>
                    <p className="text-sm text-gray-500">{mapping.department}</p>
                  </div>
                );
              })}
              {myMappings.length === 0 && <p className="text-gray-500">No classes assigned.</p>}
            </div>
          </div>
        );
      }

      const classStudents = students.filter(s => s.department === selectedMapping.department && s.collegeClass === selectedMapping.collegeClass && s.section === selectedMapping.section);
      const subject = subjects.find(s => s.id === selectedMapping.subjectId);

      return (
        <div className="space-y-6 animate-fade-in-up">
          <div className="flex items-center gap-4 border-b pb-4">
            <button onClick={() => setSelectedMapping(null)} className="p-2 hover:bg-gray-100 rounded-full transition"><ChevronLeft size={20} /></button>
            <h2 className="text-2xl font-bold text-gray-900">No Dues Clearance: {subject?.name} ({selectedMapping.collegeClass} - {selectedMapping.section})</h2>
          </div>
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-gray-50 border-b">
                <tr>
                  <th className="p-4 font-semibold text-gray-600">Roll number</th>
                  <th className="p-4 font-semibold text-gray-600">Name</th>
                  <th className="p-4 font-semibold text-gray-600">Status</th>
                  <th className="p-4 font-semibold text-gray-600">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {classStudents.map(student => {
                  const studentSubject = studentSubjects.find(ss => ss.studentId === student.rollNo && ss.subjectId === selectedMapping.subjectId);
                  const status = studentSubject?.noDueStatus || NoDueStatus.PENDING;
                  return (
                    <tr key={student.id} className="hover:bg-gray-50 transition">
                      <td className="p-4 text-gray-900 font-medium">{student.rollNo}</td>
                      <td className="p-4 text-gray-600">{student.name}</td>
                      <td className="p-4">
                        <span className={`px-2 py-1 rounded-full text-xs font-bold ${status === NoDueStatus.APPROVED ? 'bg-green-100 text-green-700' : status === NoDueStatus.DECLINED ? 'bg-red-100 text-red-700' : 'bg-yellow-100 text-yellow-700'}`}>
                          {status}
                        </span>
                      </td>
                      <td className="p-4">
                        <div className="flex gap-2">
                          <button onClick={() => handleUpdateNoDue(student.rollNo, selectedMapping.subjectId, NoDueStatus.APPROVED)} className={`px-3 py-1 rounded text-sm font-medium transition ${status === NoDueStatus.APPROVED ? 'bg-green-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-green-100 hover:text-green-700'}`}>Approve</button>
                          <button onClick={() => handleUpdateNoDue(student.rollNo, selectedMapping.subjectId, NoDueStatus.DECLINED)} className={`px-3 py-1 rounded text-sm font-medium transition ${status === NoDueStatus.DECLINED ? 'bg-red-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-red-100 hover:text-red-700'}`}>Decline</button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {classStudents.length === 0 && <tr><td colSpan={4} className="p-4 text-center text-gray-500">No students found in this class.</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      );
    }
    return null;
  };

  const renderHallTickets = () => {
    if (user.role === UserRole.FACULTY && (user as Faculty).facultyRole === FacultyRole.HOD) {
      const deptRequests = hallTicketRequests.filter(r => r.department === user.department);

      const handleApproveHallTicket = async (reqId: string) => {
        try {
          await updateHallTicketRequestStatus(reqId, RequestStatus.APPROVED);
          setHallTicketRequests(prev => prev.map(r => r.id === reqId ? { ...r, status: RequestStatus.APPROVED } : r));
          showSuccess("Hall Ticket Approved & Generated!");
        } catch(e) {
          console.error(e);
        }
      };

      return (
        <div className="space-y-6 animate-fade-in-up">
          <h2 className="text-2xl font-bold text-gray-900 border-b pb-4">Hall Ticket Requests</h2>
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-gray-50 border-b">
                <tr>
                  <th className="p-4 font-semibold text-gray-600">Roll number</th>
                  <th className="p-4 font-semibold text-gray-600">Name</th>
                  <th className="p-4 font-semibold text-gray-600">Status</th>
                  <th className="p-4 font-semibold text-gray-600">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {deptRequests.map(req => {
                  const student = students.find(s => s.rollNo === req.studentId || s.id === req.studentId);
                  return (
                    <tr key={req.id} className="hover:bg-gray-50 transition">
                      <td className="p-4 text-gray-900 font-medium cursor-pointer hover:text-indigo-600 underline decoration-indigo-200" onClick={() => { if(student) { setSelectedStudent(student); setView('students'); } }}>{student?.rollNo || req.studentId}</td>
                      <td className="p-4 text-gray-600 cursor-pointer hover:text-indigo-600" onClick={() => { if(student) { setSelectedStudent(student); setView('students'); } }}>{student?.name || req.studentName}</td>
                      <td className="p-4">
                        <span className={`px-2 py-1 rounded-full text-xs font-bold ${req.status === RequestStatus.APPROVED ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'}`}>
                          {req.status}
                        </span>
                      </td>
                      <td className="p-4">
                        {req.status === RequestStatus.PENDING && (
                          <button onClick={() => handleApproveHallTicket(req.id)} className="px-3 py-1 bg-indigo-600 hover:bg-indigo-700 text-white rounded text-sm font-medium transition">
                            Approve
                          </button>
                        )}
                        {req.status === RequestStatus.APPROVED && (
                          <span className="text-sm text-green-600 font-medium flex items-center gap-1">
                            <FileCheck size={14} /> Generated
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
                {deptRequests.length === 0 && <tr><td colSpan={4} className="p-4 text-center text-gray-500">No hall ticket requests found.</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      );
    }
    return null;
  };

  const renderWardenHostel = () => {
    const hostelStudents = students.filter(s => s.residentialStatus === ResidentialStatus.HOSTELER);
    const years = ['I Year', 'II Year', 'III Year', 'IV Year'];

    return (
      <div className="space-y-8 animate-fade-in">
        <h2 className="text-2xl font-bold text-indigo-900 border-b pb-4">Hostel Students Directory</h2>
        {years.map(year => {
          const yearStudents = hostelStudents.filter(s => s.collegeClass === year);
          if (yearStudents.length === 0) return null;
          return (
            <div key={year} className="space-y-4">
              <h3 className="text-xl font-bold text-gray-700 bg-gray-100 p-2 rounded">{year}</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {yearStudents.map(s => (
                  <div key={s.id} className="bg-white rounded-xl shadow-sm border p-4 hover:shadow-md transition">
                    <div className="flex items-center gap-4 mb-3">
                      <div className="w-12 h-12 bg-indigo-100 rounded-full flex items-center justify-center text-indigo-600 font-bold">
                        {s.name.charAt(0)}
                      </div>
                      <div>
                        <p className="font-bold text-gray-800">{s.name}</p>
                        <p className="text-xs text-gray-500">{s.rollNo} | {s.department}</p>
                      </div>
                    </div>
                    <div className="space-y-1 text-sm text-gray-600">
                      <p><span className="font-medium">Phone:</span> {s.phone}</p>
                      <p><span className="font-medium">Email:</span> {s.email}</p>
                      <p className="mt-2 text-xs italic text-gray-500 line-clamp-2">{s.bio}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  const renderOfficeMgmt = () => {
    const filteredStudents = students.filter(s => 
      s.rollNo.toLowerCase().includes(officeSearch.toLowerCase()) ||
      s.name.toLowerCase().includes(officeSearch.toLowerCase())
    );

    const handleUpdateFee = (studentId: string, feeId: string, newAmount: number, description: string) => {
      const student = students.find(s => s.id === studentId);
      if (!student) return;

      const fee = student.fees?.find(f => f.id === feeId);
      if (!fee) return;

      const oldAmount = fee.amount;
      const diff = newAmount - oldAmount;

      setStudents((prev: Student[]) => prev.map(s => {
        if (s.id === studentId) {
          const updatedStudent: Student = {
            ...s,
            fees: s.fees?.map(f => f.id === feeId ? { ...f, amount: newAmount, status: (newAmount === 0 ? 'Paid' : 'Pending') as 'Paid' | 'Pending' } : f)
          };
          // Update current user if it's the same student
          if (user && user.id === studentId) {
            setUser(updatedStudent);
          }
          return updatedStudent;
        }
        return s;
      }));

      // Add to transaction history
      const newTransaction: Transaction = {
        id: `t${Date.now()}`,
        studentId,
        studentName: student.name,
        rollNo: student.rollNo,
        amount: Math.abs(diff),
        description: `Fee update for ${description}: ${oldAmount} -> ${newAmount}`,
        date: new Date().toISOString(),
        type: diff < 0 ? 'Credit' : 'Debit'
      };
      setTransactions(prev => [newTransaction, ...prev]);
      setEditingFees(null);
      showSuccess("Fee Updated Successfully!");
    };

    const groupedStudents: {[dept: string]: {[year: string]: {[sec: string]: Student[]}}} = {};
    filteredStudents.forEach(s => {
      if (!groupedStudents[s.department]) groupedStudents[s.department] = {};
      if (!groupedStudents[s.department][s.collegeClass]) groupedStudents[s.department][s.collegeClass] = {};
      if (!groupedStudents[s.department][s.collegeClass][s.section]) groupedStudents[s.department][s.collegeClass][s.section] = [];
      groupedStudents[s.department][s.collegeClass][s.section].push(s);
    });

    return (
      <div className="space-y-8 animate-fade-in">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b pb-4">
          <h2 className="text-2xl font-bold text-indigo-900">Office Management</h2>
          <div className="relative w-full md:w-64">
            <input 
              type="text" 
              placeholder="Search Roll No / Name..." 
              className="w-full bg-white text-gray-900 border border-gray-300 p-2 pl-8 rounded-lg focus:ring-2 focus:ring-indigo-500"
              value={officeSearch}
              onChange={e => setOfficeSearch(e.target.value)}
            />
            <Bot size={18} className="absolute left-2 top-2.5 text-gray-400" />
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 md:p-8">
          <div className="lg:col-span-2 space-y-6">
            <h3 className="text-xl font-bold text-gray-800">Student Fee Records</h3>
            {officeSearch.trim() !== '' ? (
              <div className="space-y-3">
                {filteredStudents.map(s => (
                  <div key={s.id} className="bg-white p-4 rounded-xl shadow-sm border border-gray-100">
                    <div className="flex justify-between items-start mb-4">
                      <div>
                        <p className="font-bold text-gray-800">{s.name}</p>
                        <p className="text-xs text-gray-500">{s.rollNo} | {s.department} | {s.collegeClass} | Sec {s.section}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-xs text-gray-400 uppercase font-bold">Total Pending</p>
                        <p className="text-lg font-bold text-red-600">
                          ₹{s.fees?.filter(f => f.status === 'Pending').reduce((acc, curr) => acc + curr.amount, 0) || 0}
                        </p>
                      </div>
                    </div>
                    <div className="space-y-2">
                      {s.fees?.map(f => (
                        <div key={f.id} className="flex justify-between items-center text-sm p-2 bg-gray-50 rounded">
                          <span className="text-gray-700">{f.description}</span>
                          <div className="flex items-center gap-3">
                            <span className={`font-bold ${f.status === 'Paid' ? 'text-green-600' : 'text-red-600'}`}>
                              ₹{f.amount}
                            </span>
                            <button 
                              onClick={() => setEditingFees({ studentId: s.id, feeId: f.id, amount: f.amount, description: f.description })}
                              className="p-1 text-indigo-600 hover:bg-indigo-50 rounded"
                            >
                              <Edit3 size={14} />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
                {filteredStudents.length === 0 && (
                  <div className="p-5 md:p-8 text-center text-gray-400 italic">
                    No students found matching "{officeSearch}".
                  </div>
                )}
              </div>
            ) : (
              Object.entries(groupedStudents).map(([dept, years]) => (
                <div key={dept} className="space-y-4">
                  <h4 className="text-lg font-bold text-indigo-700 bg-indigo-50 p-2 rounded">{dept} Department</h4>
                  {Object.entries(years).map(([year, sections]) => (
                    <div key={year} className="ml-4 space-y-3">
                      <h5 className="font-bold text-gray-600 border-l-4 border-indigo-300 pl-2">{year}</h5>
                      {Object.entries(sections).map(([sec, studentList]) => (
                        <div key={sec} className="ml-4 space-y-2">
                          <p className="text-sm font-medium text-gray-500">Section {sec}</p>
                          <div className="grid grid-cols-1 gap-3">
                            {studentList.map(s => (
                              <div key={s.id} className="bg-white p-4 rounded-xl shadow-sm border border-gray-100">
                                <div className="flex justify-between items-start mb-4">
                                  <div>
                                    <p className="font-bold text-gray-800">{s.name}</p>
                                    <p className="text-xs text-gray-500">{s.rollNo}</p>
                                  </div>
                                  <div className="text-right">
                                    <p className="text-xs text-gray-400 uppercase font-bold">Total Pending</p>
                                    <p className="text-lg font-bold text-red-600">
                                      ₹{s.fees?.filter(f => f.status === 'Pending').reduce((acc, curr) => acc + curr.amount, 0) || 0}
                                    </p>
                                  </div>
                                </div>
                                <div className="space-y-2">
                                  {s.fees?.map(f => (
                                    <div key={f.id} className="flex justify-between items-center text-sm p-2 bg-gray-50 rounded">
                                      <span className="text-gray-700">{f.description}</span>
                                      <div className="flex items-center gap-3">
                                        <span className={`font-bold ${f.status === 'Paid' ? 'text-green-600' : 'text-red-600'}`}>
                                          ₹{f.amount}
                                        </span>
                                        <button 
                                          onClick={() => setEditingFees({ studentId: s.id, feeId: f.id, amount: f.amount, description: f.description })}
                                          className="p-1 text-indigo-600 hover:bg-indigo-50 rounded"
                                        >
                                          <Edit3 size={14} />
                                        </button>
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  ))}
                </div>
              ))
            )}
          </div>

          <div className="space-y-6">
            <div className="flex justify-between items-center">
              <h3 className="text-xl font-bold text-gray-800">Transaction History</h3>
              <div className="relative w-40">
                <input 
                  type="text" 
                  placeholder="Search History..." 
                  className="w-full bg-white text-gray-900 border border-gray-300 p-1 pl-6 text-xs rounded focus:ring-2 focus:ring-indigo-500"
                  value={historySearch}
                  onChange={e => setHistorySearch(e.target.value)}
                />
                <Activity size={12} className="absolute left-2 top-2 text-gray-400" />
              </div>
            </div>
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
              <div className="max-h-[600px] overflow-y-auto">
                {transactions
                  .filter(t => 
                    t.studentName.toLowerCase().includes(historySearch.toLowerCase()) ||
                    t.rollNo.toLowerCase().includes(historySearch.toLowerCase()) ||
                    t.description.toLowerCase().includes(historySearch.toLowerCase())
                  )
                  .map(t => (
                  <div key={t.id} className="p-4 border-b last:border-0 hover:bg-gray-50 transition">
                    <div className="flex justify-between items-start mb-1">
                      <p className="font-bold text-sm text-gray-800">{t.studentName}</p>
                      <p className={`text-xs font-bold ${t.type === 'Credit' ? 'text-green-600' : 'text-red-600'}`}>
                        {t.type === 'Credit' ? '-' : '+'} ₹{t.amount}
                      </p>
                    </div>
                    <p className="text-xs text-gray-500 mb-2">{t.rollNo} | {new Date(t.date).toLocaleDateString()}</p>
                    <p className="text-xs text-gray-600 italic">{t.description}</p>
                  </div>
                ))}
                {transactions.length === 0 && (
                  <div className="p-5 md:p-8 text-center text-gray-400 italic">
                    No transactions recorded yet.
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Fee Edit Modal */}
        {editingFees && (
          <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-xl shadow-2xl p-3 md:p-6 max-w-sm w-full">
              <h3 className="text-lg font-bold text-gray-900 mb-4">Edit Fee: {editingFees.description}</h3>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Amount (₹)</label>
                  <input 
                    type="number" 
                    className="w-full bg-white text-gray-900 border border-gray-300 p-2 rounded focus:ring-2 focus:ring-indigo-500"
                    value={editingFees.amount}
                    onChange={e => setEditingFees({ ...editingFees, amount: parseInt(e.target.value) || 0 })}
                  />
                </div>
                <div className="flex gap-3">
                  <button 
                    onClick={() => setEditingFees(null)}
                    className="flex-1 px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold rounded-lg transition"
                  >
                    Cancel
                  </button>
                  <button 
                    onClick={() => handleUpdateFee(editingFees.studentId, editingFees.feeId, editingFees.amount, editingFees.description)}
                    className="flex-1 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-lg transition"
                  >
                    Save
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  };

  const renderContent = () => {
    if (view === 'ai_chat') return <Chatbot students={students} facultyList={facultyList} />;
    if (view === 'requests') return renderRequests();
    if (view === 'attendance') return renderAttendanceUI();
    if (view === 'profile') return renderProfile();
    if (view === 'manage') return renderManage();
    if (view === 'students') return renderHome();
    if (view === 'subjects') return renderSubjectManagement();
    if (view === 'mappings') return renderFacultyMapping();
    if (view === 'class_advisors') return renderClassAdvisors();
    if (view === 'internal_marks') return renderInternalMarks();
    if (view === 'no_dues') return renderNoDues();
    if (view === 'hall_tickets') return renderHallTickets();
    if (view === 'warden_hostel') return renderWardenHostel();
    if (view === 'office_mgmt') return renderOfficeMgmt();
    if (view === 'timetable') return <TimetableEditor user={user} departments={departments} subjects={subjects} showSuccess={showSuccess} showError={showError} />;
    if (view === 'status') return <StatusViewer user={user} facultyList={facultyList} departments={departments} />;
    
    if (view === 'faculty_list' && (user.role === UserRole.PRINCIPAL || (user as Faculty).facultyRole === FacultyRole.HOD)) {
      if (selectedFaculty) {
        return (
          <div className="animate-fade-in">
            <button onClick={() => { setSelectedFaculty(null); setAiAnalysis(null); }} className="mb-4 flex items-center gap-2 text-gray-600 hover:text-gray-900">
              <ArrowLeft size={20} /> Back to Faculty Directory
            </button>
            <div className="bg-white rounded-xl shadow-lg p-5 md:p-8">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-8 gap-4">
                <div className="flex items-center gap-3 md:p-6 w-full sm:w-auto">
                  <div className="w-16 h-16 md:w-24 md:h-24 bg-indigo-100 rounded-full flex items-center justify-center text-indigo-600 font-bold text-2xl md:text-3xl">
                    {selectedFaculty.name.charAt(0)}
                  </div>
                  <div>
                    <h2 className="text-2xl md:text-3xl font-bold text-gray-800">{selectedFaculty.name}</h2>
                    <p className="text-indigo-600 font-medium text-lg">
                      {selectedFaculty.facultyRole} 
                      {selectedFaculty.facultyRole !== FacultyRole.WARDEN && selectedFaculty.facultyRole !== FacultyRole.OFFICE ? ` - ${selectedFaculty.department}` : ''}
                    </p>
                  </div>
                </div>
                <button 
                  onClick={() => runFacultyAnalysis(selectedFaculty)}
                  disabled={analyzing}
                  className="flex items-center gap-2 px-4 py-2 bg-purple-100 text-purple-700 rounded-lg hover:bg-purple-200 transition font-bold disabled:opacity-50"
                >
                  <Bot size={20} />
                  {analyzing ? 'Analyzing...' : 'AI Summarize'}
                </button>
              </div>

              {aiAnalysis && (
                <div className="mb-8 space-y-4 bg-gray-50 p-3 md:p-6 rounded-xl border border-purple-100 animate-fade-in-up">
                  <div className="flex items-center gap-2 text-purple-700 font-bold mb-2">
                    <Bot size={20} /> AI Faculty Analysis
                  </div>
                  <p className="text-sm text-gray-700 leading-relaxed italic">"{aiAnalysis.summary}"</p>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm mt-4">
                    <div className="bg-green-50 p-3 rounded-lg border border-green-100">
                      <p className="font-bold text-green-700 mb-2">Strengths</p>
                      <ul className="space-y-1 text-gray-600 list-none">
                        {aiAnalysis.strengths.map((s:string, i:number) => <li key={i} className="flex items-start gap-2">
                          <CheckCircle size={14} className="text-green-500 mt-0.5" /> {s}
                        </li>)}
                      </ul>
                    </div>
                    <div className="bg-orange-50 p-3 rounded-lg border border-orange-100">
                      <p className="font-bold text-orange-700 mb-2">Areas for Growth</p>
                      <ul className="space-y-1 text-gray-600 list-none">
                        {aiAnalysis.weaknesses.map((s:string, i:number) => <li key={i} className="flex items-start gap-2">
                          <AlertCircle size={14} className="text-orange-500 mt-0.5" /> {s}
                        </li>)}
                      </ul>
                    </div>
                  </div>
                  <div className="bg-indigo-50 p-3 rounded-lg border border-indigo-100 mt-4 text-xs font-medium text-indigo-700">
                    <span className="font-bold">Next Steps:</span> {aiAnalysis.recommendedPath}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5 md:p-8">
                <div className="space-y-4">
                  <h3 className="text-lg font-bold text-gray-800 border-b pb-2">Contact Information</h3>
                  <div className="flex items-center gap-3 text-gray-700">
                    <Mail size={18} className="text-indigo-500"/> {(selectedFaculty as any).email || `${(selectedFaculty as any).username || selectedFaculty.id}@mit.edu`}
                  </div>
                  <div className="flex items-center gap-3 text-gray-700">
                    <Phone size={18} className="text-indigo-500"/> {(selectedFaculty as any).phone || '+91 98765 43210'}
                  </div>
                </div>
                <div className="space-y-4">
                  <h3 className="text-lg font-bold text-gray-800 border-b pb-2">Professional Details</h3>
                  <p className="text-gray-600"><span className="font-bold">Bio:</span> {selectedFaculty.bio || 'No bio available.'}</p>
                  <p className="text-gray-600"><span className="font-bold">Academic Details:</span> {selectedFaculty.academicDetails || 'No academic details available.'}</p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5 md:p-8 mt-8">
                <div>
                  <h3 className="text-lg font-bold text-gray-800 mb-4 border-b pb-2">AI Score</h3>
                  <div className="flex items-center gap-4">
                    <div className="w-full bg-gray-200 rounded-full h-4">
                      <div className="bg-purple-500 h-4 rounded-full" style={{ width: `${selectedFaculty.aiScore ?? 100}%` }}></div>
                    </div>
                    <span className="font-bold text-purple-600">{selectedFaculty.aiScore ?? 100}/100</span>
                  </div>
                </div>
                <div>
                  <h3 className="text-lg font-bold text-gray-800 mb-4 border-b pb-2">Academic Score</h3>
                  <div className="flex items-center gap-4">
                    <div className="w-full bg-gray-200 rounded-full h-4">
                      <div className="bg-orange-500 h-4 rounded-full" style={{ width: `${selectedFaculty.academicScore ?? 100}%` }}></div>
                    </div>
                    <span className="font-bold text-orange-600">{selectedFaculty.academicScore ?? 100}/100</span>
                  </div>
                </div>
              </div>
              
              <div className="mt-8 border-t pt-6">
                 <h3 className="font-bold text-gray-700 mb-3"><FileText size={18} className="inline mr-2" />Faculty Submissions</h3>
                 <div className="space-y-3 max-h-80 overflow-y-auto pr-2">
                    {facultySubmissions.filter(s => s.facultyId === selectedFaculty.id || s.facultyId === selectedFaculty.username).length > 0 ? (
                      facultySubmissions.filter(s => s.facultyId === selectedFaculty.id || s.facultyId === selectedFaculty.username).map(s => (
                        <div key={s.id} className="p-4 bg-gray-50 rounded-xl border border-gray-200 flex items-start gap-4 hover:shadow-md transition">
                           <div className="mt-1 bg-white p-2 rounded-lg shadow-sm border border-gray-100">
                             {s.type === 'Link' ? <LinkIcon size={20} className="text-blue-500"/> : <FileText size={20} className="text-indigo-500"/>}
                           </div>
                           <div className="flex-1 overflow-hidden">
                             <p className="font-bold text-gray-800 truncate">{s.title}</p>
                             <p className="text-xs font-semibold text-indigo-600 mb-1">{s.type} • {new Date(s.date).toLocaleDateString()}</p>
                             {s.description && <p className="text-sm text-gray-600 line-clamp-2 mt-1">{s.description}</p>}
                           </div>
                           {s.link && (
                             <a href={s.link} target="_blank" rel="noopener noreferrer" className="px-4 py-2 bg-indigo-100 text-indigo-700 rounded-lg text-sm font-bold hover:bg-indigo-200 transition shrink-0">
                               View
                             </a>
                           )}
                        </div>
                      ))
                    ) : (
                      <p className="text-gray-500 text-sm italic">No submissions uploaded yet.</p>
                    )}
                 </div>
              </div>

            </div>
          </div>
        );
      }

      // Refactored Faculty Directory: grouped by department with search
      const filteredFaculties = facultyList.filter(f => 
        (f.name?.toLowerCase().includes(facultySearch.toLowerCase()) || 
         f.department?.toLowerCase().includes(facultySearch.toLowerCase()) ||
         f.facultyRole?.toLowerCase().includes(facultySearch.toLowerCase()))
      );

      // Group faculties by department
      const groupedFaculties = filteredFaculties.reduce((acc: any, faculty) => {
        const dept = faculty.department;
        if (!acc[dept]) acc[dept] = [];
        acc[dept].push(faculty);
        return acc;
      }, {});

      // Get logged-in user's department to show it first
      const myDept = (user as any).department;
      
      const sortedDepartments = Object.keys(groupedFaculties).sort((a, b) => {
        if (a === myDept) return -1;
        if (b === myDept) return 1;
        return a.localeCompare(b);
      });

      return (
        <div className="bg-white rounded-xl shadow p-3 md:p-6 animate-fade-in">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-bold text-indigo-900">Faculty Directory</h2>
            <input 
              type="text" 
              placeholder="Search faculty..." 
              value={facultySearch} 
              onChange={e => setFacultySearch(e.target.value)} 
              className="border border-gray-300 rounded-lg px-4 py-2 w-64 focus:ring-2 focus:ring-indigo-500 outline-none"
            />
          </div>
          
          <div className="space-y-8">
            {sortedDepartments.length === 0 && <p className="text-gray-500 text-center py-8">No faculties found.</p>}
            {sortedDepartments.map(dept => (
              <section key={dept}>
                <h3 className="text-lg font-bold text-gray-700 mb-4 flex items-center gap-2">
                  <div className={`w-2 h-6 rounded-full ${dept === myDept ? 'bg-indigo-600' : 'bg-blue-400'}`}></div>
                  {dept} Department {dept === myDept && <span className="text-xs bg-indigo-100 text-indigo-700 px-2 py-1 rounded ml-2">My Department</span>}
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 md:p-6">
                  {groupedFaculties[dept].map((f: any) => (
                    <div key={f.id} onClick={() => { setSelectedFaculty(f); setAiAnalysis(null); }} className="p-3 md:p-6 bg-gray-50 rounded-xl border hover:shadow-lg transition cursor-pointer group flex flex-col h-full">
                      <div className="flex items-center gap-4 mb-4">
                        <div className="w-12 h-12 bg-indigo-100 rounded-full flex items-center justify-center text-indigo-600 font-bold group-hover:bg-indigo-600 group-hover:text-white transition">
                          {f.name.charAt(0)}
                        </div>
                        <div>
                          <h3 className="font-bold text-gray-800">{f.name}</h3>
                          <p className="text-xs text-indigo-600 font-medium">{f.facultyRole}</p>
                        </div>
                      </div>
                      <div className="space-y-2 text-sm text-gray-600 flex-grow">
                        <p className="italic line-clamp-3 text-xs">"{f.bio || 'No bio available.'}"</p>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            ))}
          </div>
        </div>
      );
    }
    
    // HOME VIEW (Bio & Stats)
    if (view === 'home' && !selectedDept && !selectedYear && !selectedSection && !selectedStudent) {
      const facultyUser = user as Faculty;
      return (
        <div className="space-y-6 animate-fade-in">
          <div className="bg-white rounded-xl shadow p-5 md:p-8">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-8 gap-4">
              <div className="flex items-center gap-3 md:p-6 w-full sm:w-auto">
                <div className="w-16 h-16 md:w-24 md:h-24 bg-indigo-100 rounded-full flex items-center justify-center text-indigo-600 font-bold text-2xl md:text-3xl">
                  {facultyUser.name.charAt(0)}
                </div>
                <div>
                  <h2 className="text-2xl md:text-3xl font-bold text-gray-800">{facultyUser.name}</h2>
                  <p className="text-indigo-600 font-medium">
                    {facultyUser.facultyRole} 
                    {facultyUser.facultyRole !== FacultyRole.WARDEN && facultyUser.facultyRole !== FacultyRole.OFFICE ? ` - ${facultyUser.department}` : ''}
                  </p>
                </div>
              </div>
              <button 
                onClick={() => runFacultyAnalysis(facultyUser)}
                disabled={analyzing}
                className="flex items-center gap-2 px-4 py-2 bg-purple-100 text-purple-700 rounded-lg hover:bg-purple-200 transition font-bold disabled:opacity-50"
              >
                <Bot size={20} />
                {analyzing ? 'Analyzing...' : 'AI Summary'}
              </button>
            </div>

            {aiAnalysis && (
              <div className="mb-8 space-y-4 bg-gray-50 p-3 md:p-6 rounded-xl border border-purple-100 animate-fade-in-up">
                <div className="flex items-center gap-2 text-purple-700 font-bold mb-2">
                  <Bot size={20} /> Professional AI Analysis
                </div>
                <p className="text-sm text-gray-700 leading-relaxed italic">"{aiAnalysis.summary}"</p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm mt-4">
                  <div className="bg-green-50 p-3 rounded-lg border border-green-100">
                    <p className="font-bold text-green-700 mb-2">Strengths</p>
                    <ul className="space-y-1 text-gray-600 list-none">
                      {aiAnalysis.strengths.map((s:string, i:number) => <li key={i} className="flex items-start gap-2">
                        <CheckCircle size={14} className="text-green-500 mt-0.5" /> {s}
                      </li>)}
                    </ul>
                  </div>
                  <div className="bg-orange-50 p-3 rounded-lg border border-orange-100">
                    <p className="font-bold text-orange-700 mb-2">Development Areas</p>
                    <ul className="space-y-1 text-gray-600 list-none">
                      {aiAnalysis.weaknesses.map((s:string, i:number) => <li key={i} className="flex items-start gap-2">
                        <AlertCircle size={14} className="text-orange-500 mt-0.5" /> {s}
                      </li>)}
                    </ul>
                  </div>
                </div>
                <div className="bg-indigo-50 p-3 rounded-lg border border-indigo-100 mt-4 text-xs font-medium text-indigo-700">
                  <span className="font-bold">Next Milestone:</span> {aiAnalysis.recommendedPath}
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 md:p-8">
              <div>
                <h3 className="text-lg font-bold text-gray-800 mb-4 border-b pb-2">Bio</h3>
                <p className="text-gray-600 whitespace-pre-wrap">{bio || 'No bio provided.'}</p>
              </div>
              <div>
                <h3 className="text-lg font-bold text-gray-800 mb-4 border-b pb-2">Academic Details</h3>
                <p className="text-gray-600 whitespace-pre-wrap">{academicDetails || 'No academic details provided.'}</p>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 md:p-8 mt-8">
              <div>
                <h3 className="text-lg font-bold text-gray-800 mb-4 border-b pb-2">AI Score</h3>
                <div className="flex items-center gap-4">
                  <div className="w-full bg-gray-200 rounded-full h-4">
                    <div className="bg-purple-500 h-4 rounded-full" style={{ width: `${facultyUser.aiScore ?? 100}%` }}></div>
                  </div>
                  <span className="font-bold text-purple-600">{facultyUser.aiScore ?? 100}/100</span>
                </div>
              </div>
              <div>
                <h3 className="text-lg font-bold text-gray-800 mb-4 border-b pb-2">Academic Score</h3>
                <div className="flex items-center gap-4">
                  <div className="w-full bg-gray-200 rounded-full h-4">
                    <div className="bg-orange-500 h-4 rounded-full" style={{ width: `${facultyUser.academicScore ?? 100}%` }}></div>
                  </div>
                  <span className="font-bold text-orange-600">{facultyUser.academicScore ?? 100}/100</span>
                </div>
              </div>
                </div>

          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 md:p-6">
            <div 
              className="bg-white p-3 md:p-6 rounded-xl shadow border-l-4 border-blue-500 cursor-pointer hover:shadow-lg transition"
              onClick={() => setView('students')}
            >
              <h4 className="text-gray-500 text-sm font-bold uppercase">Total Students</h4>
              <p className="text-3xl font-bold text-gray-800">{user.role === UserRole.PRINCIPAL ? students.length : students.filter(s => s.department === facultyUser.department).length}</p>
            </div>
            <div 
              className="bg-white p-3 md:p-6 rounded-xl shadow border-l-4 border-green-500 cursor-pointer hover:shadow-lg transition"
              onClick={() => setView('requests')}
            >
              <h4 className="text-gray-500 text-sm font-bold uppercase">Pending Requests</h4>
              <p className="text-3xl font-bold text-gray-800">{user.role === UserRole.PRINCIPAL ? pendingRequests.length : pendingRequests.filter(r => r.department === facultyUser.department).length}</p>
            </div>
            <div className="bg-white p-3 md:p-6 rounded-xl shadow border-l-4 border-purple-500">
              <h4 className="text-gray-500 text-sm font-bold uppercase">Department</h4>
              <p className="text-xl font-bold text-gray-800">{user.role === UserRole.PRINCIPAL ? 'ALL DEPARTMENTS' : facultyUser.department}</p>
            </div>
          </div>
          
          <div className="bg-white rounded-xl shadow p-5 md:p-8">
             <h3 className="font-bold text-gray-700 mb-3 border-b pb-2"><FileText size={18} className="inline mr-2" />My Submissions History</h3>
             <div className="space-y-3 max-h-60 overflow-y-auto pr-2">
                {facultySubmissions.filter(s => s.facultyId === user.id || s.facultyId === user.username).length > 0 ? (
                  facultySubmissions.filter(s => s.facultyId === user.id || s.facultyId === user.username).map(s => (
                    <div key={s.id} className="p-4 bg-gray-50 rounded-xl border border-gray-200 flex items-start gap-4 hover:shadow-md transition">
                       <div className="mt-1 bg-white p-2 rounded-lg shadow-sm border border-gray-100">
                         {s.type === 'Link' ? <LinkIcon size={20} className="text-blue-500"/> : <FileText size={20} className="text-indigo-500"/>}
                       </div>
                       <div className="flex-1 overflow-hidden">
                         <p className="font-bold text-gray-800 truncate">{s.title}</p>
                         <p className="text-xs font-semibold text-indigo-600 mb-1">{s.type} • {new Date(s.date).toLocaleDateString()}</p>
                         {s.description && <p className="text-sm text-gray-600 line-clamp-2 mt-1">{s.description}</p>}
                       </div>
                       {s.link && (
                         <a href={s.link} target="_blank" rel="noopener noreferrer" className="px-4 py-2 bg-indigo-100 text-indigo-700 rounded-lg text-sm font-bold hover:bg-indigo-200 transition shrink-0">
                           View
                         </a>
                       )}
                    </div>
                  ))
                ) : (
                  <p className="text-gray-500 text-sm italic">No submissions uploaded yet.</p>
                )}
             </div>
          </div>

        </div>
      );
    }

    return renderHome();
  };

  const renderHome = () => {
    if (selectedStudent) {
      // LEVEL 4: FULL STUDENT DETAIL VIEW
      return (
        <div className="animate-fade-in">
          <button onClick={() => setSelectedStudent(null)} className="mb-4 flex items-center gap-2 text-gray-600 hover:text-gray-900">
            <ArrowLeft size={20} /> Back to Section {selectedSection} List
          </button>
          
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 md:p-6">
            <div className="lg:col-span-2 space-y-6">
               {/* Header Card */}
               <div className="bg-white rounded-xl shadow-lg p-3 md:p-6 relative overflow-hidden">
                  <div className="absolute top-0 right-0 p-4 opacity-10"><Users size={120} /></div>
                  <div className="relative z-10 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                     <div>
                       <h2 className="text-2xl md:text-3xl font-bold text-gray-800">{selectedStudent.name}</h2>
                       <p className="text-gray-500 text-sm md:text-lg">{selectedStudent.department} • Section {selectedStudent.section} • {selectedStudent.collegeClass}</p>
                     </div>
                     <div className="flex gap-3">
                       {(user.role === UserRole.PRINCIPAL || (user.role === UserRole.FACULTY && (user as Faculty).facultyRole === FacultyRole.HOD)) && (
                         <button onClick={() => initiateDelete(selectedStudent.id, 'student')} className="bg-red-100 text-red-600 px-4 py-2 rounded-lg flex items-center gap-2 hover:bg-red-200">
                           <Trash2 size={18} /> Remove
                         </button>
                       )}
                     </div>
                  </div>
                  
                  <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="flex items-center gap-3 text-gray-700 bg-gray-50 p-3 rounded">
                      <Mail size={18} className="text-indigo-500"/> {selectedStudent.email}
                    </div>
                    <div className="flex items-center gap-3 text-gray-700 bg-gray-50 p-3 rounded">
                      <Phone size={18} className="text-indigo-500"/> {selectedStudent.phone}
                    </div>
                    <div className="flex items-center gap-3 text-gray-700 bg-gray-50 p-3 rounded">
                      <span className="font-bold text-gray-500">Roll number:</span> {selectedStudent.rollNo}
                    </div>
                    <div className="flex items-center gap-3 text-gray-700 bg-gray-50 p-3 rounded">
                      <span className="font-bold text-gray-500">DOB:</span> {selectedStudent.dob ? selectedStudent.dob.replace(/(\d{2})(\d{2})(\d{4})/, '$1/$2/$3') : 'N/A'}
                    </div>
                    <div className="flex items-center gap-3 text-gray-700 bg-gray-50 p-3 rounded">
                      <span className="font-bold text-gray-500">Residential Status:</span> {selectedStudent.residentialStatus}
                    </div>
                    <div className="flex items-center gap-3 text-gray-700 bg-gray-50 p-3 rounded">
                      <span className="font-bold text-gray-500">Blood Group:</span> {selectedStudent.bloodGroup || 'N/A'}
                    </div>
                    <div className="flex items-center gap-3 text-gray-700 bg-gray-50 p-3 rounded">
                      <span className="font-bold text-gray-500">Father Name:</span> {selectedStudent.fatherName || 'N/A'}
                    </div>
                    <div className="flex items-center gap-3 text-gray-700 bg-gray-50 p-3 rounded">
                      <span className="font-bold text-gray-500">Guardian Contact:</span> {selectedStudent.guardianContact || 'N/A'}
                    </div>
                    <div className="flex items-center gap-3 text-gray-700 bg-gray-50 p-3 rounded md:col-span-2">
                      <span className="font-bold text-gray-500">Address:</span> {selectedStudent.currentAddress || 'N/A'}
                    </div>
                    {selectedStudent.residentialStatus === ResidentialStatus.HOSTELER && (
                      <div className="flex items-center gap-3 text-gray-700 bg-gray-50 p-3 rounded">
                        <span className="font-bold text-gray-500">Room Number:</span> {selectedStudent.roomNumber || 'N/A'}
                      </div>
                    )}
                    {selectedStudent.residentialStatus === ResidentialStatus.DAY_SCHOLAR && (
                      <div className="flex items-center gap-3 text-gray-700 bg-gray-50 p-3 rounded">
                        <span className="font-bold text-gray-500">Bus Number:</span> {selectedStudent.busNumber || 'N/A'}
                      </div>
                    )}
                  </div>
               </div>

               {/* Stats & AI */}
               <div className="bg-white rounded-xl shadow-lg p-3 md:p-6">
                  <div className="flex justify-between items-center mb-6">
                    <h3 className="text-xl font-bold">AI Performance Monitor</h3>
                    <button onClick={() => runAnalysis(selectedStudent)} disabled={analyzing} className="text-sm bg-indigo-100 text-indigo-700 px-3 py-1 rounded-full hover:bg-indigo-200">
                      {analyzing ? 'Analyzing...' : 'Refresh Analysis'}
                    </button>
                  </div>
                   <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                       <div className="text-center p-4 bg-green-50 rounded-xl">
                        <div className="text-3xl font-bold text-green-600">{selectedStudent.attendance ?? 100}%</div>
                        <div className="text-xs text-green-400 uppercase font-bold">Attendance</div>
                     </div>
                     <div className="text-center p-4 bg-purple-50 rounded-xl">
                        <div className="text-3xl font-bold text-purple-600">{selectedStudent.aiScore ?? 100}%</div>
                        <div className="text-xs text-purple-400 uppercase font-bold">AI Score</div>
                     </div>
                     <div className="text-center p-4 bg-orange-50 rounded-xl">
                        <div className="text-3xl font-bold text-orange-600">{selectedStudent.academicScore ?? 100}%</div>
                        <div className="text-xs text-orange-400 uppercase font-bold">Academic Score</div>
                     </div>
                  </div>
                  {aiAnalysis && (
                    <div className="space-y-4 bg-gray-50 p-4 rounded-lg">
                      <p className="text-sm text-gray-700 leading-relaxed"><span className="font-bold text-indigo-600">AI Summary:</span> {aiAnalysis.summary}</p>
                      <div className="grid grid-cols-2 gap-4 text-sm">
                        <div>
                          <p className="font-bold text-green-700 mb-1">Strengths</p>
                          <ul className="list-disc pl-4 text-gray-600">{aiAnalysis.strengths.map((s:string, i:number) => <li key={i}>{s}</li>)}</ul>
                        </div>
                        <div>
                          <p className="font-bold text-red-700 mb-1">Weaknesses</p>
                          <ul className="list-disc pl-4 text-gray-600">{aiAnalysis.weaknesses.map((s:string, i:number) => <li key={i}>{s}</li>)}</ul>
                        </div>
                      </div>
                    </div>
                  )}
               </div>
            </div>

            {/* Sidebar: Messages & Files */}
            <div className="space-y-6">
              <div className="bg-white rounded-xl shadow p-4">
                 <h3 className="font-bold text-gray-700 mb-3">Messages</h3>
                 <div className="h-40 overflow-y-auto space-y-2 border-t pt-2">
                    {messages.filter(m => m.fromId === selectedStudent.id || m.toId === selectedStudent.id).length === 0 && <p className="text-gray-400 text-xs">No messages yet.</p>}
                    {messages.filter(m => m.fromId === selectedStudent.id || m.toId === selectedStudent.id).map(m => (
                      <div key={m.id} className={`text-xs p-2 rounded ${m.fromId === user.id ? 'bg-indigo-100 ml-4' : 'bg-gray-100 mr-4'}`}>
                         <p className="font-bold">{m.senderName}</p>
                         <p>{m.content}</p>
                      </div>
                    ))}
                 </div>
              </div>

              <div className="bg-white rounded-xl shadow p-4">
                 <h3 className="font-bold text-gray-700 mb-3">Submissions</h3>
                 <div className="space-y-2 max-h-80 overflow-y-auto">
                    {submissions.filter(s => s.studentId === selectedStudent.id || s.studentId === selectedStudent.rollNo).map(s => (
                      <div key={s.id} className="p-3 bg-gray-50 rounded border flex items-start gap-3">
                         <div className="mt-1">
                           {s.type === 'Link' ? <LinkIcon size={16} className="text-blue-500"/> : <FileText size={16} className="text-gray-400"/>}
                         </div>
                         <div className="flex-1 overflow-hidden">
                           <p className="font-medium text-sm truncate">{s.title}</p>
                           <p className="text-xs text-gray-500">{s.type} • {s.date}</p>
                           {s.link && (
                               <a href={s.link} target="_blank" rel="noopener noreferrer" className="text-xs text-blue-600 underline truncate block mt-1 hover:text-blue-800">
                                   View File / Link
                               </a>
                           )}
                           {s.description && <p className="text-xs text-gray-600 mt-1 italic line-clamp-2">"{s.description}"</p>}
                         </div>
                      </div>
                    ))}
                 </div>
              </div>
            </div>
          </div>
        </div>
      );
    }

    const currentDept = user.role === UserRole.FACULTY ? (user as Faculty).department : selectedDept;

    if (currentDept && selectedYear && selectedSection) {
        // LEVEL 4: STUDENTS LIST (Filtered by Dept, Year & Section)
        const sectionStudents = students.filter(s => s.department === currentDept && s.collegeClass === selectedYear && s.section === selectedSection);
        return (
            <div className="animate-fade-in">
               <button onClick={() => setSelectedSection(null)} className="mb-4 flex items-center gap-2 text-gray-600 hover:text-gray-900">
                  <ArrowLeft size={20} /> Back to Sections
               </button>
               <h2 className="text-2xl font-bold mb-6 text-indigo-900">{currentDept} - {selectedYear} - Section {selectedSection}</h2>
               <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {sectionStudents.map(s => (
                     <div key={s.id} onClick={() => setSelectedStudent(s)} className="bg-white p-3 md:p-6 rounded-xl shadow-md hover:shadow-xl transition cursor-pointer border border-transparent hover:border-indigo-500 group relative">
                        {(user.role === UserRole.PRINCIPAL || (user.role === UserRole.FACULTY && (user as Faculty).facultyRole === FacultyRole.HOD)) && (
                          <button 
                              onClick={(e) => { e.stopPropagation(); initiateDelete(s.id, 'student'); }} 
                              className="absolute top-2 right-2 p-2 text-gray-400 hover:text-red-500 opacity-0 group-hover:opacity-100 transition z-10 bg-white rounded-full shadow-sm"
                          >
                              <Trash2 size={16} />
                          </button>
                        )}
                        <div className="flex items-center gap-4">
                           <div className="w-12 h-12 bg-indigo-100 rounded-full flex items-center justify-center text-indigo-600 font-bold group-hover:bg-indigo-600 group-hover:text-white transition">
                              {s.name.charAt(0)}
                           </div>
                           <div>
                             <h3 className="font-bold text-gray-800">{s.name}</h3>
                             <p className="text-sm text-gray-500">Reg: {s.regNo}</p>
                           </div>
                        </div>
                     </div>
                  ))}
                  {sectionStudents.length === 0 && (
                     <div className="col-span-full text-center py-12 text-gray-400 bg-white rounded-xl border border-dashed">No students found in Section {selectedSection}.</div>
                  )}
               </div>
            </div>
        )
    }

    if (currentDept && selectedYear) {
      // LEVEL 3: SECTIONS GRID
      return (
        <div className="animate-fade-in">
          <button onClick={() => setSelectedYear(null)} className="mb-4 flex items-center gap-2 text-gray-600 hover:text-gray-900">
            <ArrowLeft size={20} /> Back to Years
          </button>
          <h2 className="text-2xl font-bold mb-6 text-indigo-900">{currentDept} - {selectedYear} Sections</h2>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 md:p-6">
            {Object.values(Section).map(section => {
               // Count students in this section
               const count = students.filter(s => s.department === currentDept && s.collegeClass === selectedYear && s.section === section).length;
               return (
                  <div key={section} onClick={() => setSelectedSection(section)} className="bg-white rounded-xl shadow-md p-3 md:p-6 cursor-pointer hover:shadow-lg transition border hover:border-indigo-400 flex flex-col items-center justify-center h-40">
                     <Folder size={40} className="text-indigo-200 mb-2"/>
                     <h3 className="font-bold text-xl text-gray-800">Section {section}</h3>
                     <p className="text-gray-500 text-sm mt-1">{count} Students</p>
                  </div>
               )
            })}
          </div>
        </div>
      );
    }

    if (currentDept) {
      // LEVEL 2: YEARS GRID
      const years = ['I Year', 'II Year', 'III Year', 'IV Year'];
      return (
        <div className="animate-fade-in">
          {user.role === UserRole.PRINCIPAL && (
            <button onClick={() => { setSelectedDept(null); setSelectedYear(null); setSelectedSection(null); }} className="mb-4 flex items-center gap-2 text-gray-600 hover:text-gray-900">
              <ArrowLeft size={20} /> Back to Departments
            </button>
          )}
          <h2 className="text-2xl font-bold mb-6 text-indigo-900">{currentDept} Years</h2>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 md:p-6">
            {years.map(year => {
               // Count students in this year
               const count = students.filter(s => s.department === currentDept && s.collegeClass === year).length;
               return (
                  <div key={year} onClick={() => { setSelectedYear(year); setSelectedSection(null); }} className="bg-white rounded-xl shadow-md p-3 md:p-6 cursor-pointer hover:shadow-lg transition border hover:border-indigo-400 flex flex-col items-center justify-center h-40">
                     <Folder size={40} className="text-indigo-200 mb-2"/>
                     <h3 className="font-bold text-xl text-gray-800">{year}</h3>
                     <p className="text-gray-500 text-sm mt-1">{count} Students</p>
                  </div>
               )
            })}
          </div>
        </div>
      );
    }

    // LEVEL 1: DEPARTMENT CATEGORIES (DEFAULT FOR PRINCIPAL)
    return (
      <div className="animate-fade-in space-y-8">
         {/* Faculty Bio Card */}
         <div className="bg-white rounded-xl shadow-lg p-6 border-l-4 border-indigo-600 flex flex-col md:flex-row items-center gap-3 md:p-6">
            <div className="w-20 h-20 bg-indigo-100 rounded-full flex items-center justify-center text-indigo-600 font-bold text-2xl shadow-inner">
              {user.name.charAt(0)}
            </div>
            <div className="flex-1 text-center md:text-left">
               <h2 className="text-2xl font-bold text-gray-800">{user.name}</h2>
               <p className="text-indigo-600 font-medium mb-2">
                 {user.role === UserRole.PRINCIPAL ? 'Principal' : (user as Faculty).facultyRole} 
                 {user.role === UserRole.PRINCIPAL ? ' • All Departments' : 
                  ((user as Faculty).facultyRole === FacultyRole.WARDEN || (user as Faculty).facultyRole === FacultyRole.OFFICE) ? '' : 
                  ` • ${(user as Faculty).department}`}
               </p>
               <div className="p-3 bg-gray-50 rounded-lg text-sm text-gray-600 italic border border-gray-100">
                  "{user.bio || 'Welcome to your dashboard. Manage your department and students effectively.'}"
               </div>
            </div>
         </div>

         <h2 className="text-2xl font-bold mb-6 text-gray-800">Departments</h2>
         <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 md:p-6">
            {departments.map(dept => (
              <div key={dept.departmentCode} onClick={() => { setSelectedDept(dept.departmentCode); setSelectedYear(null); setSelectedSection(null); }} className="bg-white rounded-xl shadow-md p-5 md:p-8 cursor-pointer hover:-translate-y-1 transition hover:shadow-xl border-t-4 border-indigo-500">
                 <h3 className="text-xl font-bold text-gray-800 mb-2">{dept.departmentName} ({dept.departmentCode})</h3>
                 <p className="text-gray-500 text-sm">{students.filter(s => s.department === dept.departmentCode).length} Students Total</p>
                 <div className="mt-4 flex justify-end">
                    <span className="text-indigo-600 text-sm font-medium">View Years &rarr;</span>
                 </div>
              </div>
            ))}
         </div>
      </div>
    );
  };

  const renderManage = () => {
    const isPrincipal = user.role === UserRole.PRINCIPAL;
    const isFaculty = user.role === UserRole.FACULTY;
    const isHOD = isFaculty && (user as Faculty).facultyRole === FacultyRole.HOD;
    const canManageFaculty = isPrincipal || isHOD;
    
    const visibleRequests = pendingRequests.filter(req => {
        if (isPrincipal) return true;
        if (isHOD) return req.department === (user as Faculty).department;
        if (isFaculty) return req.role === UserRole.STUDENT && req.department === (user as Faculty).department;
        return false;
    });

    const visibleFaculty = facultyList.filter(f => {
        if (isPrincipal) return true;
        if (isHOD) return f.department === (user as Faculty).department;
        return false;
    });

    return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 md:p-8 animate-fade-in">
      
      {/* PENDING APPROVALS */}
      <div className="lg:col-span-2 bg-yellow-50 rounded-xl shadow p-3 md:p-6 border border-yellow-200">
         <h3 className="text-lg font-bold mb-4 flex items-center gap-2 text-yellow-800"><AlertCircle size={20}/> Pending Sign-Up Requests</h3>
         {visibleRequests.length === 0 && <p className="text-gray-500 text-sm">No pending requests.</p>}
         <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
             {visibleRequests.map(req => (
                 <div key={req.id} className="bg-white p-4 rounded-lg shadow-sm flex justify-between items-center">
                    <div>
                        <p className="font-bold text-gray-800">{req.name} <span className="text-xs bg-gray-200 px-2 rounded">{req.role}</span></p>
                        <p className="text-xs text-gray-500">{req.role === UserRole.STUDENT ? `${req.regNo} - ${req.department} (Sec ${req.section})` : `${req.username} - ${req.facultyRole} (${req.department})`}</p>
                    </div>
                    <div className="flex gap-2">
                        <button onClick={() => approveRequest(req)} className="p-2 bg-green-100 text-green-600 rounded hover:bg-green-200"><Check size={18}/></button>
                        <button onClick={() => rejectRequest(req.id)} className="p-2 bg-red-100 text-red-600 rounded hover:bg-red-200"><X size={18}/></button>
                    </div>
                 </div>
             ))}
         </div>
      </div>

      {/* Manage Students */}
      <div className="bg-white rounded-xl shadow p-3 md:p-6">
         <h3 className="text-lg font-bold mb-4 flex items-center gap-2 text-indigo-900"><UserPlus size={20}/> Add Student</h3>
         <form onSubmit={handleAddStudent} className="space-y-4">
            <input required placeholder="Full Name" className="w-full bg-white text-gray-900 border border-gray-300 p-2 rounded" value={newStudent.name || ''} onChange={e => setNewStudent({...newStudent, name: e.target.value})} />
            <input required placeholder="Roll number (Login ID)" className="w-full bg-white text-gray-900 border border-gray-300 p-2 rounded" value={newStudent.rollNo || ''} onChange={e => setNewStudent({...newStudent, rollNo: e.target.value})} />
            <div className="grid grid-cols-1 gap-2">
               <input required placeholder="DOB (DDMMYYYY) - Password" className="w-full bg-white text-gray-900 border border-gray-300 p-2 rounded" value={newStudent.dob || ''} onChange={e => setNewStudent({...newStudent, dob: e.target.value})} />
            </div>
            <div className="grid grid-cols-2 gap-2">
               <input required placeholder="Email" className="bg-white text-gray-900 border border-gray-300 p-2 rounded" value={newStudent.email || ''} onChange={e => setNewStudent({...newStudent, email: e.target.value})} />
               <input required placeholder="Phone" className="bg-white text-gray-900 border border-gray-300 p-2 rounded" value={newStudent.phone || ''} onChange={e => setNewStudent({...newStudent, phone: e.target.value})} />
            </div>
            <div className="p-2 bg-gray-50 rounded-lg border border-gray-200">
                <label className="text-xs font-bold text-gray-500 block mb-1">Residential Status</label>
                <div className="flex gap-4">
                    <label className="flex items-center gap-1 text-sm cursor-pointer text-gray-700">
                        <input type="radio" checked={newStudent.residentialStatus !== ResidentialStatus.HOSTELER} onChange={() => setNewStudent({...newStudent, residentialStatus: ResidentialStatus.DAY_SCHOLAR})} /> Day Scholar
                    </label>
                    <label className="flex items-center gap-1 text-sm cursor-pointer text-gray-700">
                        <input type="radio" checked={newStudent.residentialStatus === ResidentialStatus.HOSTELER} onChange={() => setNewStudent({...newStudent, residentialStatus: ResidentialStatus.HOSTELER})} /> Hosteler
                    </label>
                </div>
            </div>
            <div className="grid grid-cols-3 gap-2">
                <select className="w-full bg-white text-gray-900 border border-gray-300 p-2 rounded" value={newStudent.department || ''} onChange={e => setNewStudent({...newStudent, department: e.target.value as Department})}>
                    {Object.values(Department).map(d => <option key={d} value={d}>{d}</option>)}
                </select>
                <select className="w-full bg-white text-gray-900 border border-gray-300 p-2 rounded" value={newStudent.collegeClass || ''} onChange={e => setNewStudent({...newStudent, collegeClass: e.target.value})}>
                    {['I Year', 'II Year', 'III Year', 'IV Year'].map(y => <option key={y} value={y}>{y}</option>)}
                </select>
                <select className="w-full bg-white text-gray-900 border border-gray-300 p-2 rounded" value={newStudent.section || ''} onChange={e => setNewStudent({...newStudent, section: e.target.value as Section})}>
                    {Object.values(Section).map(s => <option key={s} value={s}>Sec {s}</option>)}
                </select>
            </div>
            <button className="w-full bg-indigo-600 text-white font-bold rounded py-2 hover:bg-indigo-700">Add Student</button>
         </form>
      </div>

      {/* Manage Faculty */}
      {canManageFaculty && (
      <div className="bg-white rounded-xl shadow p-3 md:p-6">
         <h3 className="text-lg font-bold mb-4 flex items-center gap-2 text-indigo-900"><UserPlus size={20}/> Add Faculty</h3>
         <form onSubmit={handleAddFaculty} className="mb-6 bg-white p-3 md:p-6 rounded-lg border shadow-sm">
            <h4 className="font-bold text-gray-700 mb-4">Add New Faculty</h4>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
                <input required placeholder="Faculty Name" className="w-full bg-white text-gray-900 border border-gray-300 p-2 rounded" value={newFaculty.name} onChange={e => setNewFaculty({...newFaculty, name: e.target.value})} />
                <input required placeholder="Email" type="email" className="w-full bg-white text-gray-900 border border-gray-300 p-2 rounded" value={newFaculty.email} onChange={e => setNewFaculty({...newFaculty, email: e.target.value})} />
                <select className="w-full bg-white text-gray-900 border border-gray-300 p-2 rounded" value={newFaculty.department} onChange={e => setNewFaculty({...newFaculty, department: e.target.value as Department})}>
                    {Object.values(Department).map(d => <option key={d} value={d}>{d}</option>)}
                </select>
                <select className="w-full bg-white text-gray-900 border border-gray-300 p-2 rounded" value={newFaculty.facultyRole} onChange={e => setNewFaculty({...newFaculty, facultyRole: e.target.value as FacultyRole})}>
                    {Object.values(FacultyRole).map(r => <option key={r} value={r}>{r}</option>)}
                </select>
            </div>
            <button className="w-full bg-indigo-600 text-white font-bold rounded py-2 hover:bg-indigo-700">Create Faculty</button>
         </form>

         <div className="mt-8">
            <h4 className="font-bold text-gray-700 mb-2">Existing Faculty</h4>
            <div className="space-y-2 max-h-40 overflow-y-auto">
               {visibleFaculty.map(f => (
                 <div key={f.id} className="flex justify-between items-center p-2 bg-gray-50 rounded border">
                    <span className="text-sm font-medium">{f.name} ({f.username}) - {f.department}</span>
                    {f.id !== user.id && (
                       <button onClick={() => removeFaculty(f.id)} className="text-red-500 hover:bg-red-50 p-1 rounded"><Trash2 size={16}/></button>
                    )}
                 </div>
              ))}
            </div>
         </div>
      </div>
      )}

      {/* DELETE MODAL */}
      <DeleteConfirmationModal 
        isOpen={!!itemToDelete} 
        onClose={() => setItemToDelete(null)} 
        onConfirm={confirmDelete}
        title={`Delete ${itemToDelete?.type ? itemToDelete.type.charAt(0).toUpperCase() + itemToDelete.type.slice(1) : ''}`}
        message={`Are you sure you want to remove this ${itemToDelete?.type}? This action cannot be undone.`}
      />
    </div>
  )};

  return (
    <div className="p-3 md:p-6 max-w-7xl mx-auto pb-24">
      {/* DELETE MODAL */}
      <DeleteConfirmationModal 
        isOpen={!!itemToDelete} 
        onClose={() => setItemToDelete(null)} 
        onConfirm={confirmDelete}
        title={`Delete ${itemToDelete?.type ? itemToDelete.type.charAt(0).toUpperCase() + itemToDelete.type.slice(1) : ''}`}
        message={`Are you sure you want to remove this ${itemToDelete?.type}? This action cannot be undone.`}
      />
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-8 gap-4">
        <div className="flex justify-between items-center w-full sm:w-auto">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold text-gray-800">Faculty Dashboard</h1>
            <p className="text-gray-500 text-sm md:text-base">Welcome back, {user.name}</p>
          </div>
          <button className="md:hidden p-2 text-gray-600 hover:text-gray-900 bg-white rounded-lg shadow-sm border border-gray-200" onClick={() => setIsMobileDrawerOpen(true)}>
            <Menu size={24} />
          </button>
        </div>
        <div className="flex flex-wrap bg-white rounded-lg p-1 shadow-sm border gap-1 w-full sm:w-auto hidden md:flex">
           <button 
             onClick={() => setView('profile')} 
             className={`px-4 py-2 rounded-md text-sm font-medium transition flex-1 sm:flex-none ${view === 'profile' ? 'bg-indigo-100 text-indigo-700' : 'text-gray-500 hover:text-gray-900'}`}
           >
             <UserIcon size={16} className="inline mr-2"/> Profile
           </button>
           {user.role === UserRole.FACULTY && (user as Faculty).facultyRole === FacultyRole.WARDEN && (
              <button 
                onClick={() => setView('warden_hostel')} 
                className={`px-4 py-2 rounded-md text-sm font-medium transition flex-1 sm:flex-none ${view === 'warden_hostel' ? 'bg-indigo-100 text-indigo-700' : 'text-gray-500 hover:text-gray-900'}`}
              >
                <Users size={16} className="inline mr-2"/> Hostel Students
              </button>
            )}
            {user.role === UserRole.FACULTY && (user as Faculty).facultyRole === FacultyRole.OFFICE && (
              <button 
                onClick={() => setView('office_mgmt')} 
                className={`px-4 py-2 rounded-md text-sm font-medium transition flex-1 sm:flex-none ${view === 'office_mgmt' ? 'bg-indigo-100 text-indigo-700' : 'text-gray-500 hover:text-gray-900'}`}
              >
                <Settings size={16} className="inline mr-2"/> Office Mgmt
              </button>
            )}
           <button 
             onClick={() => setView('home')} 
             className={`px-4 py-2 rounded-md text-sm font-medium transition flex-1 sm:flex-none ${view === 'home' ? 'bg-indigo-100 text-indigo-700' : 'text-gray-500 hover:text-gray-900'}`}
           >
             <Activity size={16} className="inline mr-2"/> Home
           </button>
           {(user.role === UserRole.PRINCIPAL || (user.role === UserRole.FACULTY && (user as Faculty).facultyRole === FacultyRole.HOD)) && (
              <button 
                onClick={() => { setView('faculty_list'); setSelectedFaculty(null); setAiAnalysis(null); }} 
                className={`px-4 py-2 rounded-md text-sm font-medium transition flex-1 sm:flex-none ${view === 'faculty_list' ? 'bg-indigo-100 text-indigo-700' : 'text-gray-500 hover:text-gray-900'}`}
              >
                <FileText size={16} className="inline mr-2"/> Faculty Directory
              </button>
            )}
           {(user.role === UserRole.PRINCIPAL || (user.role === UserRole.FACULTY && (user as Faculty).facultyRole !== FacultyRole.WARDEN && (user as Faculty).facultyRole !== FacultyRole.OFFICE)) && (
             <button 
               onClick={() => { setView('students'); setSelectedDept(null); setSelectedYear(null); setSelectedSection(null); setSelectedStudent(null); }} 
               className={`px-4 py-2 rounded-md text-sm font-medium transition flex-1 sm:flex-none ${view === 'students' ? 'bg-indigo-100 text-indigo-700' : 'text-gray-500 hover:text-gray-900'}`}
             >
               <Users size={16} className="inline mr-2"/> Students
             </button>
           )}
           {user.role === UserRole.FACULTY && (user as Faculty).facultyRole !== FacultyRole.WARDEN && (user as Faculty).facultyRole !== FacultyRole.OFFICE && (
             <button 
               onClick={() => { setView('no_dues'); setSelectedMapping(null); }} 
               className={`px-4 py-2 rounded-md text-sm font-medium transition flex-1 sm:flex-none ${view === 'no_dues' ? 'bg-indigo-100 text-indigo-700' : 'text-gray-500 hover:text-gray-900'}`}
             >
               <FileCheck size={16} className="inline mr-2"/> No Dues
             </button>
           )}
           {user.role === UserRole.FACULTY && (user as Faculty).facultyRole === FacultyRole.HOD && (
             <button 
               onClick={() => setView('hall_tickets')} 
               className={`px-4 py-2 rounded-md text-sm font-medium transition flex-1 sm:flex-none ${view === 'hall_tickets' ? 'bg-indigo-100 text-indigo-700' : 'text-gray-500 hover:text-gray-900'}`}
             >
               <Ticket size={16} className="inline mr-2"/> Hall Tickets
             </button>
           )}
           {user.role === UserRole.FACULTY && (user as Faculty).facultyRole !== FacultyRole.WARDEN && (user as Faculty).facultyRole !== FacultyRole.OFFICE && (
             <button 
               onClick={() => setView('attendance')} 
               className={`px-4 py-2 rounded-md text-sm font-medium transition flex-1 sm:flex-none ${view === 'attendance' ? 'bg-indigo-100 text-indigo-700' : 'text-gray-500 hover:text-gray-900'}`}
             >
               <CheckCircle size={16} className="inline mr-2"/> Attendance
             </button>
           )}
           {user.role === UserRole.FACULTY && (user as Faculty).facultyRole !== FacultyRole.WARDEN && (user as Faculty).facultyRole !== FacultyRole.OFFICE && (
              <button 
                onClick={() => setView('internal_marks')} 
                className={`px-4 py-2 rounded-md text-sm font-medium transition flex-1 sm:flex-none ${view === 'internal_marks' ? 'bg-indigo-100 text-indigo-700' : 'text-gray-500 hover:text-gray-900'}`}
              >
                <BookOpen size={16} className="inline mr-2"/> Internal Marks
              </button>
            )}
             <button 
               onClick={() => setView('requests')} 
               className={`px-4 py-2 rounded-md text-sm font-medium transition flex-1 sm:flex-none ${view === 'requests' ? 'bg-indigo-100 text-indigo-700' : 'text-gray-500 hover:text-gray-900'}`}
             >
               <FileText size={16} className="inline mr-2"/> Requests
             </button>

           {user.role === UserRole.FACULTY && (user as Faculty).facultyRole === FacultyRole.HOD && (
             <>
               <button 
                 onClick={() => setView('subjects')} 
                 className={`px-4 py-2 rounded-md text-sm font-medium transition flex-1 sm:flex-none ${view === 'subjects' ? 'bg-indigo-100 text-indigo-700' : 'text-gray-500 hover:text-gray-900'}`}
               >
                 <BookOpen size={16} className="inline mr-2"/> Subjects
               </button>
               <button 
                 onClick={() => setView('mappings')} 
                 className={`px-4 py-2 rounded-md text-sm font-medium transition flex-1 sm:flex-none ${view === 'mappings' ? 'bg-indigo-100 text-indigo-700' : 'text-gray-500 hover:text-gray-900'}`}
               >
                 <MapPin size={16} className="inline mr-2"/> Mappings
               </button>
               <button 
                 onClick={() => setView('class_advisors')} 
                 className={`px-4 py-2 rounded-md text-sm font-medium transition flex-1 sm:flex-none ${view === 'class_advisors' ? 'bg-indigo-100 text-indigo-700' : 'text-gray-500 hover:text-gray-900'}`}
               >
                 <Users size={16} className="inline mr-2"/> Advisors
               </button>
             </>
           )}
           {(user.role === UserRole.PRINCIPAL || (user.role === UserRole.FACULTY && (user as Faculty).facultyRole === FacultyRole.HOD)) && (
             <button 
               onClick={() => setView('manage')} 
               className={`px-4 py-2 rounded-md text-sm font-medium transition flex-1 sm:flex-none ${view === 'manage' ? 'bg-indigo-100 text-indigo-700' : 'text-gray-500 hover:text-gray-900'}`}
             >
               <Users size={16} className="inline mr-2"/> Manage
             </button>
           )}
           {user.role !== UserRole.PRINCIPAL && (
             <button 
               onClick={() => setView('timetable')} 
               className={`px-4 py-2 rounded-md text-sm font-medium transition flex-1 sm:flex-none ${view === 'timetable' ? 'bg-indigo-100 text-indigo-700' : 'text-gray-500 hover:text-gray-900'}`}
             >
               <Calendar size={16} className="inline mr-2"/> Time Table
             </button>
           )}
             <button 
               onClick={() => setView('status')} 
               className={`px-4 py-2 rounded-md text-sm font-medium transition flex-1 sm:flex-none ${view === 'status' ? 'bg-indigo-100 text-indigo-700' : 'text-gray-500 hover:text-gray-900'}`}
             >
               <Eye size={16} className="inline mr-2"/> Status
             </button>
             <button 
             onClick={() => setView('ai_chat')} 
             className={`px-4 py-2 rounded-md text-sm font-medium transition flex-1 sm:flex-none ${view === 'ai_chat' ? 'bg-indigo-100 text-indigo-700' : 'text-gray-500 hover:text-gray-900'}`}
           >
             <MessageSquare size={16} className="inline mr-2"/> AI Chat
           </button>
        </div>
      </div>

      {renderContent()}

      {user.role === UserRole.FACULTY && (
        <>
          {/* FAB for Faculty */}
          <div className="fixed bottom-8 right-8 flex flex-col items-end z-40">
            {showFabMenu && (
               <div className="flex flex-col gap-3 mb-4 items-end animate-fade-in-up">
                 <button onClick={() => { setFacultyActionType('request'); setShowFacultyActionModal(true); setShowFabMenu(false); }} className="flex items-center gap-2 bg-white text-gray-700 px-4 py-2 rounded-lg shadow-lg hover:bg-gray-50">
                    Request <FileText size={18} className="text-purple-500"/>
                 </button>
                 <button onClick={() => { setFacultyActionType('submission'); setShowFacultyActionModal(true); setShowFabMenu(false); }} className="flex items-center gap-2 bg-white text-gray-700 px-4 py-2 rounded-lg shadow-lg hover:bg-gray-50">
                    Submission <Upload size={18} className="text-blue-500"/>
                 </button>
               </div>
            )}
            <button onClick={() => setShowFabMenu(!showFabMenu)} className="w-14 h-14 bg-indigo-600 text-white rounded-full flex items-center justify-center shadow-2xl hover:bg-indigo-700 hover:scale-105 transition-all focus:outline-none">
              <Plus size={28} className={`transition-transform ${showFabMenu ? 'rotate-45' : ''}`} />
            </button>
          </div>

          {/* Faculty Action Modal */}
          {showFacultyActionModal && (
            <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
               <div className="bg-white rounded-xl p-3 md:p-6 w-full max-w-md max-h-[90vh] overflow-y-auto">
                  <div className="flex justify-between mb-4"><h3 className="font-bold text-lg">New {facultyActionType === 'request' ? 'Request' : 'Submission'}</h3><button onClick={() => setShowFacultyActionModal(false)}><X/></button></div>
                  
                  {facultyActionType === 'request' ? (
                    <form onSubmit={handleSendFacultyRequest} className="space-y-4">
                      <div>
                        <label className="text-xs font-bold text-gray-500">Request Target</label>
                        <select className="w-full bg-white text-gray-900 border border-gray-300 p-2 rounded" value={facultyRequestTarget} onChange={e => setFacultyRequestTarget(e.target.value as any)}>
                          {(user as Faculty).facultyRole !== FacultyRole.HOD && <option value="HOD">HOD</option>}
                          <option value="PRINCIPAL">Principal</option>
                        </select>
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="text-xs font-bold text-gray-500">Type</label>
                          <select className="w-full bg-white text-gray-900 border border-gray-300 p-2 rounded" value={requestType} onChange={e => setRequestType(e.target.value as any)}>
                            <option value={RequestType.GATE_PASS}>Gate Pass</option>
                            <option value={RequestType.OUTPASS}>Outpass</option>
                            <option value={RequestType.LEAVE}>Leave</option>
                          </select>
                        </div>
                        <div>
                          <label className="text-xs font-bold text-gray-500">Date</label>
                          <input required type="date" className="w-full bg-white text-gray-900 border border-gray-300 p-2 rounded" value={requestDate} onChange={e => setRequestDate(e.target.value)} />
                        </div>
                      </div>
                      <div>
                        <label className="text-xs font-bold text-gray-500">Reason</label>
                        <textarea required className="w-full bg-white text-gray-900 border border-gray-300 p-2 rounded h-24" placeholder="Explain your reason..." value={requestReason} onChange={e => setRequestReason(e.target.value)} />
                      </div>
                      <button type="submit" className="w-full bg-indigo-600 text-white font-bold rounded py-3 hover:bg-indigo-700 transition shadow-lg">Submit Request</button>
                    </form>
                  ) : (
                    <form onSubmit={handleSendFacultySubmission} className="space-y-4">
                       <input required className="w-full bg-white text-gray-900 border border-gray-300 p-2 rounded" placeholder="Title" value={submissionTitle} onChange={e => setSubmissionTitle(e.target.value)}/>
                       
                       <div className="space-y-1">
                          <label className="text-xs font-bold text-gray-500">Submission Type</label>
                          <select className="w-full bg-white text-gray-900 border border-gray-300 p-2 rounded" value={submissionType} onChange={e => setSubmissionType(e.target.value as any)}>
                              <option value="Certificate">Certificate</option>
                              <option value="Project">Project</option>
                              <option value="Assignment">Assignment</option>
                              <option value="Link">Link / URL</option>
                          </select>
                       </div>

                       {submissionType === 'Link' ? (
                          <div className="animate-fade-in space-y-4">
                              <input required type="url" className="w-full bg-white text-gray-900 border border-gray-300 p-2 rounded" placeholder="https://..." value={submissionLink} onChange={e => setSubmissionLink(e.target.value)}/>
                              <textarea className="w-full bg-white text-gray-900 border border-gray-300 p-2 rounded h-20" placeholder="Description of your submission..." value={submissionDesc} onChange={e => setSubmissionDesc(e.target.value)} />
                          </div>
                       ) : (
                          <div className="animate-fade-in space-y-4">
                              <input type="file" onChange={e => setSubmissionFile(e.target.files?.[0] || null)} className="w-full text-sm text-gray-600 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100"/>
                              <textarea className="w-full bg-white text-gray-900 border border-gray-300 p-2 rounded h-20" placeholder="Optional Description..." value={submissionDesc} onChange={e => setSubmissionDesc(e.target.value)} />
                          </div>
                       )}

                       <button type="submit" className="w-full bg-indigo-600 text-white font-bold rounded py-3 hover:bg-indigo-700 transition shadow-lg">Submit</button>
                    </form>
                  )}
               </div>
            </div>
          )}
        </>
      )}

      {/* Mobile Drawer (Hamburger Menu) - ROOT LEVEL */}
      {isMobileDrawerOpen && (
        <div className="md:hidden">
          <div className="fixed inset-0 bg-black/50 z-[9998] transition-opacity duration-300" onClick={() => setIsMobileDrawerOpen(false)} />
          <div className="fixed top-0 left-0 w-64 h-full bg-white z-[9999] shadow-2xl flex flex-col animate-slide-in-right">
            <div className="p-4 border-b flex justify-between items-center bg-indigo-50">
               <span className="font-bold text-xl text-indigo-900">Menu</span>
               <button onClick={() => setIsMobileDrawerOpen(false)} className="p-2 text-gray-600 hover:text-gray-900"><X size={20}/></button>
            </div>
            <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-2 pb-24">
               <button onClick={() => { setView('profile'); setIsMobileDrawerOpen(false); }} className={`flex items-center p-3 rounded-lg text-sm font-medium transition ${view === 'profile' ? 'bg-indigo-100 text-indigo-700' : 'text-gray-600 hover:bg-gray-50'}`}><UserIcon size={18} className="mr-3"/> Profile</button>
               {user.role === UserRole.FACULTY && (user as Faculty).facultyRole === FacultyRole.WARDEN && (
                 <button onClick={() => { setView('warden_hostel'); setIsMobileDrawerOpen(false); }} className={`flex items-center p-3 rounded-lg text-sm font-medium transition ${view === 'warden_hostel' ? 'bg-indigo-100 text-indigo-700' : 'text-gray-600 hover:bg-gray-50'}`}><Users size={18} className="mr-3"/> Hostel Students</button>
               )}
               {user.role === UserRole.FACULTY && (user as Faculty).facultyRole === FacultyRole.OFFICE && (
                 <button onClick={() => { setView('office_mgmt'); setIsMobileDrawerOpen(false); }} className={`flex items-center p-3 rounded-lg text-sm font-medium transition ${view === 'office_mgmt' ? 'bg-indigo-100 text-indigo-700' : 'text-gray-600 hover:bg-gray-50'}`}><Settings size={18} className="mr-3"/> Office Mgmt</button>
               )}
               <button onClick={() => { setView('home'); setIsMobileDrawerOpen(false); }} className={`flex items-center p-3 rounded-lg text-sm font-medium transition ${view === 'home' ? 'bg-indigo-100 text-indigo-700' : 'text-gray-600 hover:bg-gray-50'}`}><Activity size={18} className="mr-3"/> Dashboard</button>
               {(user.role === UserRole.PRINCIPAL || (user.role === UserRole.FACULTY && (user as Faculty).facultyRole === FacultyRole.HOD)) && (
                 <button onClick={() => { setView('faculty_list'); setSelectedFaculty(null); setAiAnalysis(null); setIsMobileDrawerOpen(false); }} className={`flex items-center p-3 rounded-lg text-sm font-medium transition ${view === 'faculty_list' ? 'bg-indigo-100 text-indigo-700' : 'text-gray-600 hover:bg-gray-50'}`}><FileText size={18} className="mr-3"/> Faculty Directory</button>
               )}
               {(user.role === UserRole.PRINCIPAL || (user.role === UserRole.FACULTY && (user as Faculty).facultyRole !== FacultyRole.WARDEN && (user as Faculty).facultyRole !== FacultyRole.OFFICE)) && (
                 <button onClick={() => { setView('students'); setSelectedDept(null); setSelectedYear(null); setSelectedSection(null); setSelectedStudent(null); setIsMobileDrawerOpen(false); }} className={`flex items-center p-3 rounded-lg text-sm font-medium transition ${view === 'students' ? 'bg-indigo-100 text-indigo-700' : 'text-gray-600 hover:bg-gray-50'}`}><Users size={18} className="mr-3"/> Students</button>
               )}
               {user.role === UserRole.FACULTY && (user as Faculty).facultyRole !== FacultyRole.WARDEN && (user as Faculty).facultyRole !== FacultyRole.OFFICE && (
                 <button onClick={() => { setView('no_dues'); setSelectedMapping(null); setIsMobileDrawerOpen(false); }} className={`flex items-center p-3 rounded-lg text-sm font-medium transition ${view === 'no_dues' ? 'bg-indigo-100 text-indigo-700' : 'text-gray-600 hover:bg-gray-50'}`}><FileCheck size={18} className="mr-3"/> No Dues</button>
               )}
               {user.role === UserRole.FACULTY && (user as Faculty).facultyRole === FacultyRole.HOD && (
                 <button onClick={() => { setView('hall_tickets'); setIsMobileDrawerOpen(false); }} className={`flex items-center p-3 rounded-lg text-sm font-medium transition ${view === 'hall_tickets' ? 'bg-indigo-100 text-indigo-700' : 'text-gray-600 hover:bg-gray-50'}`}><Ticket size={18} className="mr-3"/> Hall Tickets</button>
               )}
               {user.role === UserRole.FACULTY && (user as Faculty).facultyRole !== FacultyRole.WARDEN && (user as Faculty).facultyRole !== FacultyRole.OFFICE && (
                 <button onClick={() => { setView('attendance'); setIsMobileDrawerOpen(false); }} className={`flex items-center p-3 rounded-lg text-sm font-medium transition ${view === 'attendance' ? 'bg-indigo-100 text-indigo-700' : 'text-gray-600 hover:bg-gray-50'}`}><CheckCircle size={18} className="mr-3"/> Attendance</button>
               )}
               {user.role === UserRole.FACULTY && (user as Faculty).facultyRole !== FacultyRole.WARDEN && (user as Faculty).facultyRole !== FacultyRole.OFFICE && (
                 <button onClick={() => { setView('internal_marks'); setIsMobileDrawerOpen(false); }} className={`flex items-center p-3 rounded-lg text-sm font-medium transition ${view === 'internal_marks' ? 'bg-indigo-100 text-indigo-700' : 'text-gray-600 hover:bg-gray-50'}`}><BookOpen size={18} className="mr-3"/> Internal Marks</button>
               )}
               <button onClick={() => { setView('requests'); setIsMobileDrawerOpen(false); }} className={`flex items-center p-3 rounded-lg text-sm font-medium transition ${view === 'requests' ? 'bg-indigo-100 text-indigo-700' : 'text-gray-600 hover:bg-gray-50'}`}><FileText size={18} className="mr-3"/> Requests</button>
               {user.role === UserRole.FACULTY && (user as Faculty).facultyRole === FacultyRole.HOD && (
                 <>
                   <button onClick={() => { setView('subjects'); setIsMobileDrawerOpen(false); }} className={`flex items-center p-3 rounded-lg text-sm font-medium transition ${view === 'subjects' ? 'bg-indigo-100 text-indigo-700' : 'text-gray-600 hover:bg-gray-50'}`}><BookOpen size={18} className="mr-3"/> Subjects</button>
                   <button onClick={() => { setView('mappings'); setIsMobileDrawerOpen(false); }} className={`flex items-center p-3 rounded-lg text-sm font-medium transition ${view === 'mappings' ? 'bg-indigo-100 text-indigo-700' : 'text-gray-600 hover:bg-gray-50'}`}><MapPin size={18} className="mr-3"/> Mappings</button>
                   <button onClick={() => { setView('class_advisors'); setIsMobileDrawerOpen(false); }} className={`flex items-center p-3 rounded-lg text-sm font-medium transition ${view === 'class_advisors' ? 'bg-indigo-100 text-indigo-700' : 'text-gray-600 hover:bg-gray-50'}`}><Users size={18} className="mr-3"/> Advisors</button>
                 </>
               )}
               {(user.role === UserRole.PRINCIPAL || (user.role === UserRole.FACULTY && (user as Faculty).facultyRole === FacultyRole.HOD)) && (
                 <button onClick={() => { setView('manage'); setIsMobileDrawerOpen(false); }} className={`flex items-center p-3 rounded-lg text-sm font-medium transition ${view === 'manage' ? 'bg-indigo-100 text-indigo-700' : 'text-gray-600 hover:bg-gray-50'}`}><Users size={18} className="mr-3"/> Manage</button>
               )}
               {user.role !== UserRole.PRINCIPAL && (
                 <button onClick={() => { setView('timetable'); setIsMobileDrawerOpen(false); }} className={`flex items-center p-3 rounded-lg text-sm font-medium transition ${view === 'timetable' ? 'bg-indigo-100 text-indigo-700' : 'text-gray-600 hover:bg-gray-50'}`}><Calendar size={18} className="mr-3"/> Time Table</button>
               )}
               <button onClick={() => { setView('status'); setIsMobileDrawerOpen(false); }} className={`flex items-center p-3 rounded-lg text-sm font-medium transition ${view === 'status' ? 'bg-indigo-100 text-indigo-700' : 'text-gray-600 hover:bg-gray-50'}`}><Eye size={18} className="mr-3"/> Status</button>
               <button onClick={() => { setView('ai_chat'); setIsMobileDrawerOpen(false); }} className={`flex items-center p-3 rounded-lg text-sm font-medium transition ${view === 'ai_chat' ? 'bg-indigo-100 text-indigo-700' : 'text-gray-600 hover:bg-gray-50'}`}><MessageSquare size={18} className="mr-3"/> AI Chat</button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

const FacultyProfile = ({ user, setUser, setFacultyList, showSuccess, showError, updateFacultyProfile, facultySubmissions }: any) => {
  const [editMode, setEditMode] = useState(false);
  const [formData, setFormData] = useState({
    phone: user.phone || '',
    email: user.email || '',
    experienceYears: user.experienceYears || 0
  });

  const handleSave = async () => {
    try {
      await updateFacultyProfile(user.facultyId, formData);
      const updatedUser = { ...user, ...formData };
      setUser(updatedUser);
      setFacultyList((prev: any) => prev.map((f: any) => f.id === user.id ? updatedUser : f));
      setEditMode(false);
      showSuccess('Profile updated successfully!');
    } catch (err: any) {
      showError(err.message || 'Failed to update profile');
    }
  };

  return (
    <div className="bg-white rounded-xl shadow-lg p-5 md:p-8 animate-fade-in">
      <div className="flex justify-between items-center mb-6 border-b pb-4">
        <h2 className="text-2xl font-bold text-indigo-900">My Profile</h2>
        <button 
          onClick={() => editMode ? handleSave() : setEditMode(true)} 
          className="bg-indigo-600 text-white px-4 py-2 rounded font-bold hover:bg-indigo-700 transition shadow-sm">
          {editMode ? 'Save Changes' : 'Edit Profile'}
        </button>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 md:p-6">
        <div className="space-y-4 bg-gray-50 p-4 rounded-xl border border-gray-100">
          <h3 className="font-bold text-gray-700 mb-2 border-b pb-1">Academic Information (Read Only)</h3>
          <p><span className="font-medium text-gray-500">Name:</span> {user.name}</p>
          <p><span className="font-medium text-gray-500">Username:</span> {user.username}</p>
          <p><span className="font-medium text-gray-500">Department:</span> {user.department}</p>
          <p><span className="font-medium text-gray-500">Designation:</span> {user.facultyRole || user.role}</p>
          <p><span className="font-medium text-gray-500">Qualification:</span> {user.academicDetails}</p>
          <p><span className="font-medium text-gray-500">Joining Date:</span> {user.joiningDate}</p>
        </div>
        
        <div className="space-y-4">
          <h3 className="font-bold text-gray-700 mb-2 border-b pb-1">Editable Details</h3>
          <div>
            <label className="block text-sm font-medium text-gray-500 mb-1">Email</label>
            <input type="email" disabled={!editMode} value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})} className="w-full border p-2 rounded bg-gray-50 disabled:bg-gray-100 focus:ring-2 focus:ring-indigo-500" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-500 mb-1">Phone</label>
            <input type="text" disabled={!editMode} value={formData.phone} onChange={e => setFormData({...formData, phone: e.target.value})} className="w-full border p-2 rounded bg-gray-50 disabled:bg-gray-100 focus:ring-2 focus:ring-indigo-500" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-500 mb-1">Experience (Years)</label>
            <input type="number" disabled={!editMode} value={formData.experienceYears} onChange={e => setFormData({...formData, experienceYears: parseInt(e.target.value) || 0})} className="w-full border p-2 rounded bg-gray-50 disabled:bg-gray-100 focus:ring-2 focus:ring-indigo-500" />
          </div>
        </div>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 md:p-8 mt-8 border-t pt-6">
        <div>
          <h3 className="text-lg font-bold text-gray-800 mb-4 pb-2">AI Score</h3>
          <div className="flex items-center gap-4">
            <div className="w-full bg-gray-200 rounded-full h-4">
              <div className="bg-purple-500 h-4 rounded-full" style={{ width: `${user.aiScore ?? 100}%` }}></div>
            </div>
            <span className="font-bold text-purple-600">{user.aiScore ?? 100}/100</span>
          </div>
        </div>
        <div>
          <h3 className="text-lg font-bold text-gray-800 mb-4 pb-2">Academic Score</h3>
          <div className="flex items-center gap-4">
            <div className="w-full bg-gray-200 rounded-full h-4">
              <div className="bg-orange-500 h-4 rounded-full" style={{ width: `${user.academicScore ?? 100}%` }}></div>
            </div>
            <span className="font-bold text-orange-600">{user.academicScore ?? 100}/100</span>
          </div>
        </div>
      </div>

      <div className="mt-8">
         <h3 className="font-bold text-gray-700 mb-3 border-b pb-2"><FileText size={18} className="inline mr-2" />My Submissions History</h3>
         <div className="space-y-3 max-h-60 overflow-y-auto pr-2">
            {facultySubmissions.filter((s:any) => s.facultyId === user.id || s.facultyId === user.username).length > 0 ? (
              facultySubmissions.filter((s:any) => s.facultyId === user.id || s.facultyId === user.username).map((s:any) => (
                <div key={s.id} className="p-4 bg-gray-50 rounded-xl border border-gray-200 flex items-start gap-4 hover:shadow-md transition">
                   <div className="mt-1 bg-white p-2 rounded-lg shadow-sm border border-gray-100">
                     {s.type === 'Link' ? <LinkIcon size={20} className="text-blue-500"/> : <FileText size={20} className="text-indigo-500"/>}
                   </div>
                   <div className="flex-1 overflow-hidden">
                     <p className="font-bold text-gray-800 truncate">{s.title}</p>
                     <p className="text-xs font-semibold text-indigo-600 mb-1">{s.type} • {new Date(s.date).toLocaleDateString()}</p>
                     {s.description && <p className="text-sm text-gray-600 line-clamp-2 mt-1">{s.description}</p>}
                   </div>
                   {s.link && (
                     <a href={s.link} target="_blank" rel="noopener noreferrer" className="px-4 py-2 bg-indigo-100 text-indigo-700 rounded-lg text-sm font-bold hover:bg-indigo-200 transition shrink-0">
                       View
                     </a>
                   )}
                </div>
              ))
            ) : (
              <p className="text-gray-500 text-sm italic">No submissions uploaded yet.</p>
            )}
         </div>
      </div>
    </div>
  );
};

const StudentProfile = ({ user, setUser, setStudents, showSuccess, showError, updateStudentProfile, ResidentialStatus }: any) => {
  const [editMode, setEditMode] = useState(false);
  const [formData, setFormData] = useState({
    phone: user.phone || '',
    email: user.email || '',
    bloodGroup: user.bloodGroup || '',
    residentialStatus: user.residentialStatus || '',
    roomNumber: user.roomNumber || '',
    busNumber: user.busNumber || '',
    currentAddress: user.currentAddress || '',
    fatherName: user.fatherName || '',
    guardianContact: user.guardianContact || ''
  });

  const handleSave = async () => {
    try {
      await updateStudentProfile(user.rollNo, formData);
      const updatedUser = { ...user, ...formData };
      setUser(updatedUser);
      setStudents((prev: any) => prev.map((s: any) => s.id === user.id ? updatedUser : s));
      setEditMode(false);
      showSuccess('Profile updated successfully!');
    } catch (err: any) {
      showError(err.message || 'Failed to update profile');
    }
  };

  return (
    <div className="bg-white rounded-xl shadow-lg p-5 md:p-8 animate-fade-in">
      <div className="flex justify-between items-center mb-6 border-b pb-4">
        <h2 className="text-2xl font-bold text-indigo-900">My Profile</h2>
        <button 
          onClick={() => editMode ? handleSave() : setEditMode(true)} 
          className="bg-indigo-600 text-white px-4 py-2 rounded font-bold hover:bg-indigo-700 transition shadow-sm">
          {editMode ? 'Save Changes' : 'Edit Profile'}
        </button>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 md:p-6">
        <div className="space-y-4 bg-gray-50 p-4 rounded-xl border border-gray-100">
          <h3 className="font-bold text-gray-700 mb-2 border-b pb-1">Academic Information (Read Only)</h3>
          <p><span className="font-medium text-gray-500">Roll No:</span> {user.rollNo}</p>
          <p><span className="font-medium text-gray-500">Department:</span> {user.department}</p>
          <p><span className="font-medium text-gray-500">Class:</span> {user.collegeClass} (Sec {user.section})</p>
        </div>
        
        <div className="space-y-4">
          <h3 className="font-bold text-gray-700 mb-2 border-b pb-1">Contact Details</h3>
          <div>
            <label className="block text-sm font-medium text-gray-500 mb-1">Email</label>
            <input type="email" disabled={!editMode} value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})} className="w-full border p-2 rounded bg-gray-50 disabled:bg-gray-100 focus:ring-2 focus:ring-indigo-500" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-500 mb-1">Phone</label>
            <input type="text" disabled={!editMode} value={formData.phone} onChange={e => setFormData({...formData, phone: e.target.value})} className="w-full border p-2 rounded bg-gray-50 disabled:bg-gray-100 focus:ring-2 focus:ring-indigo-500" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-500 mb-1">Blood Group</label>
            <input type="text" disabled={!editMode} value={formData.bloodGroup} onChange={e => setFormData({...formData, bloodGroup: e.target.value})} className="w-full border p-2 rounded bg-gray-50 disabled:bg-gray-100 focus:ring-2 focus:ring-indigo-500" />
          </div>
        </div>
        
        <div className="space-y-4">
          <h3 className="font-bold text-gray-700 mb-2 border-b pb-1">Accommodation Details</h3>
          <div>
            <label className="block text-sm font-medium text-gray-500 mb-1">Type</label>
            <select disabled={!editMode} value={formData.residentialStatus} onChange={e => setFormData({...formData, residentialStatus: e.target.value})} className="w-full border p-2 rounded bg-gray-50 disabled:bg-gray-100 focus:ring-2 focus:ring-indigo-500">
              <option value="DAY_SCHOLAR">Day Scholar</option>
              <option value="HOSTELER">Hosteler</option>
            </select>
          </div>
          {formData.residentialStatus === 'HOSTELER' ? (
            <div>
              <label className="block text-sm font-medium text-gray-500 mb-1">Room Number</label>
              <input type="text" disabled={!editMode} value={formData.roomNumber} onChange={e => setFormData({...formData, roomNumber: e.target.value})} className="w-full border p-2 rounded bg-gray-50 disabled:bg-gray-100 focus:ring-2 focus:ring-indigo-500" />
            </div>
          ) : (
            <div>
              <label className="block text-sm font-medium text-gray-500 mb-1">Bus Number</label>
              <input type="text" disabled={!editMode} value={formData.busNumber} onChange={e => setFormData({...formData, busNumber: e.target.value})} className="w-full border p-2 rounded bg-gray-50 disabled:bg-gray-100 focus:ring-2 focus:ring-indigo-500" />
            </div>
          )}
        </div>
        
        <div className="space-y-4">
          <h3 className="font-bold text-gray-700 mb-2 border-b pb-1">Parent/Guardian Information</h3>
          <div>
            <label className="block text-sm font-medium text-gray-500 mb-1">Father/Guardian Name</label>
            <input type="text" disabled={!editMode} value={formData.fatherName} onChange={e => setFormData({...formData, fatherName: e.target.value})} className="w-full border p-2 rounded bg-gray-50 disabled:bg-gray-100 focus:ring-2 focus:ring-indigo-500" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-500 mb-1">Guardian Contact</label>
            <input type="text" disabled={!editMode} value={formData.guardianContact} onChange={e => setFormData({...formData, guardianContact: e.target.value})} className="w-full border p-2 rounded bg-gray-50 disabled:bg-gray-100 focus:ring-2 focus:ring-indigo-500" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-500 mb-1">Address</label>
            <textarea disabled={!editMode} value={formData.currentAddress} onChange={e => setFormData({...formData, currentAddress: e.target.value})} className="w-full border p-2 rounded bg-gray-50 disabled:bg-gray-100 focus:ring-2 focus:ring-indigo-500" rows={2} />
          </div>
        </div>
      </div>
    </div>
  );
};

// 4. Student Dashboard
const StudentDashboard = ({ 
    user, submissions, facultyList, departments, gatePassRequests, onUpload, onSendMessage, onSendGatePassRequest,
    studentSubjects, hallTicketRequests, setHallTicketRequests, internalMarks, subjects, showSuccess, showError,
    setUser, setStudents, myAttendanceHistory
  }: { 
    user: Student, submissions: Submission[], facultyList: Faculty[], departments: DepartmentData[], gatePassRequests: GatePassRequest[],
    onUpload: (sub: Submission, file?: File) => Promise<void>, onSendMessage: (toId: string, content: string) => void,
    onSendGatePassRequest: (req: GatePassRequest) => void,
    studentSubjects: StudentSubject[], hallTicketRequests: HallTicketRequest[], setHallTicketRequests: React.Dispatch<React.SetStateAction<HallTicketRequest[]>>,
      internalMarks: InternalMark[], subjects: Subject[],
      showSuccess: (msg: string) => void, showError: (msg: string) => void,
    setUser: any, setStudents: any, myAttendanceHistory: AttendanceRecord[]
  }) => {
  
  const [view, setView] = useHistoryView<'home' | 'requests' | 'no_dues' | 'status' | 'profile'>('home', 'student');
  const [isMobileDrawerOpen, setIsMobileDrawerOpen] = useState(false);
  // FAB State
  const [showFabMenu, setShowFabMenu] = useState(false);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [showMessageModal, setShowMessageModal] = useState(false);
  const [showRequestModal, setShowRequestModal] = useState(false);

  useEffect(() => {
     const handlePopState = (e: PopStateEvent) => {
        let intercepted = false;
        if (showUploadModal) { setShowUploadModal(false); intercepted = true; }
        else if (showMessageModal) { setShowMessageModal(false); intercepted = true; }
        else if (showRequestModal) { setShowRequestModal(false); intercepted = true; }
        else if (showFabMenu) { setShowFabMenu(false); intercepted = true; }

        if (intercepted) {
            (window as any).__interceptBack = true;
            window.history.pushState({ view, ns: 'student' }, '', `#student-${view}`);
            e.stopImmediatePropagation();
        }
     };
     window.addEventListener('popstate', handlePopState, true);
     return () => window.removeEventListener('popstate', handlePopState, true);
  }, [view, showUploadModal, showMessageModal, showRequestModal, showFabMenu]);

  const [requestType, setRequestType] = useState<RequestType>(RequestType.GATE_PASS);
  const [requestReason, setRequestReason] = useState('');
  const [requestDate, setRequestDate] = useState('');
  const [studentRequestTarget, setStudentRequestTarget] = useState<'HOD' | 'CLASS_ADVISOR' | 'PRINCIPAL'>('HOD');
  
  const handleSendRequest = (e: React.FormEvent) => {
    e.preventDefault();
    const req: GatePassRequest = {
      id: `req${Date.now()}`,
      studentId: user.rollNo,
      studentName: user.name,
      targetRole: studentRequestTarget,
      type: requestType,
      reason: requestReason,
      date: requestDate,
      status: RequestStatus.PENDING,
      hodApproval: RequestStatus.PENDING,
      wardenApproval: user.residentialStatus === ResidentialStatus.HOSTELER && (requestType === RequestType.OUTPASS || requestType === RequestType.LEAVE) ? RequestStatus.PENDING : RequestStatus.APPROVED,
      createdAt: new Date().toISOString(),
      department: user.department,
      collegeClass: user.collegeClass,
      section: user.section
    };
    onSendGatePassRequest(req);
    setShowRequestModal(false);
    setRequestReason('');
    setRequestDate('');
  };
  
  // Form State
  const [uploadTitle, setUploadTitle] = useState('');
  const [uploadType, setUploadType] = useState<Submission['type']>('Assignment');
  const [uploadLink, setUploadLink] = useState('');
  const [uploadDescription, setUploadDescription] = useState('');
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  
  const [msgContent, setMsgContent] = useState('');
  const [msgRecipient, setMsgRecipient] = useState(facultyList[0]?.id || '');

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    await onUpload({
      id: `sub${Date.now()}`, 
      studentId: user.id, 
      title: uploadTitle, 
      type: uploadType,
      date: new Date().toISOString().split('T')[0], 
      fileName: uploadType === 'Link' ? '' : (uploadFile?.name || 'uploaded_file.pdf'),
      link: uploadType === 'Link' ? uploadLink : undefined,
      description: uploadDescription
    }, uploadFile || undefined);
    setUploadTitle(''); setUploadLink(''); setUploadDescription(''); setUploadFile(null);
    setShowUploadModal(false);
  };

  const handleSendMsg = (e: React.FormEvent) => {
    e.preventDefault();
    if(msgRecipient && msgContent) {
      onSendMessage(msgRecipient, msgContent);
      setMsgContent(''); setShowMessageModal(false);
    }
  };

  const renderRequests = () => {
    const myRequests = gatePassRequests.filter(r => r.studentId === user.rollNo);
    return (
      <div className="space-y-6 animate-fade-in">
        <div className="flex justify-between items-center">
          <h2 className="text-2xl font-bold text-indigo-900">My Requests</h2>
          <button onClick={() => setShowRequestModal(true)} className="bg-indigo-600 text-white px-4 py-2 rounded-lg font-bold flex items-center gap-2 hover:bg-indigo-700 transition shadow-md">
            <Plus size={18} /> New Request
          </button>
        </div>

        <div className="bg-white rounded-xl shadow overflow-hidden overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-gray-50 border-b text-xs uppercase text-gray-500">
                <th className="p-4 font-bold">Type</th>
                <th className="p-4 font-bold">Reason</th>
                <th className="p-4 font-bold">Date</th>
                <th className="p-4 font-bold">HOD Status</th>
                {user.residentialStatus === ResidentialStatus.HOSTELER && <th className="p-4 font-bold">Warden Status</th>}
                <th className="p-4 font-bold">Overall Status</th>
              </tr>
            </thead>
            <tbody>
              {myRequests.length === 0 && (
                <tr><td colSpan={6} className="p-5 md:p-8 text-center text-gray-400">No requests found.</td></tr>
              )}
              {myRequests.map(r => (
                <tr key={r.id} className="border-b hover:bg-gray-50 transition">
                  <td className="p-4 font-bold text-gray-800">{r.type}</td>
                  <td className="p-4 text-gray-600 max-w-xs truncate">{r.reason}</td>
                  <td className="p-4 text-gray-600">{r.date}</td>
                  <td className="p-4">
                    <span className={`px-2 py-1 rounded text-xs font-bold ${
                      r.hodApproval === RequestStatus.APPROVED ? 'bg-green-100 text-green-700' :
                      r.hodApproval === RequestStatus.REJECTED ? 'bg-red-100 text-red-700' : 'bg-yellow-100 text-yellow-700'
                    }`}>{r.hodApproval}</span>
                  </td>
                  {user.residentialStatus === ResidentialStatus.HOSTELER && (
                    <td className="p-4">
                      {(r.type === RequestType.OUTPASS || r.type === RequestType.LEAVE) ? (
                        <span className={`px-2 py-1 rounded text-xs font-bold ${
                          r.wardenApproval === RequestStatus.APPROVED ? 'bg-green-100 text-green-700' :
                          r.wardenApproval === RequestStatus.REJECTED ? 'bg-red-100 text-red-700' : 'bg-yellow-100 text-yellow-700'
                        }`}>{r.wardenApproval}</span>
                      ) : <span className="text-gray-300">-</span>}
                    </td>
                  )}
                  <td className="p-4">
                    <span className={`px-3 py-1 rounded-full text-xs font-bold ${
                      r.status === RequestStatus.APPROVED ? 'bg-green-600 text-white' :
                      r.status === RequestStatus.REJECTED ? 'bg-red-600 text-white' : 'bg-yellow-500 text-white'
                    }`}>{r.status}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  const renderNoDues = () => {
    const mySubjects = studentSubjects.filter(ss => ss.studentId === user.rollNo);
    const allCleared = mySubjects.length > 0 && mySubjects.every(ss => ss.noDueStatus === NoDueStatus.APPROVED);
    const myHallTicketRequest = hallTicketRequests.find(req => req.studentId === user.rollNo);

    const handleRequestHallTicket = async () => {
      if (!allCleared) {
        alert("You must clear all dues before requesting a hall ticket.");
        return;
      }
      const newReq: HallTicketRequest = {
        id: `htreq${Date.now()}`,
        studentId: user.rollNo,
        studentName: user.name,
        department: user.department,
        collegeClass: user.collegeClass,
        section: user.section,
        status: RequestStatus.PENDING,
        createdAt: new Date().toISOString()
      };
      
      try {
        const createdReq = await createHallTicketRequest(newReq);
        setHallTicketRequests([...hallTicketRequests, createdReq as HallTicketRequest]);
        showSuccess("Hall ticket requested successfully!");
      } catch (err: any) {
        showError(err.message || "Failed to request Hall Ticket");
      }
    };

    return (
      <div className="space-y-6 animate-fade-in">
        <div className="flex justify-between items-center">
          <h2 className="text-2xl font-bold text-indigo-900">No Dues Clearance</h2>
          {myHallTicketRequest ? (
            <div className="flex items-center gap-4">
              <div className={`px-4 py-2 rounded-lg font-bold shadow-sm ${
                myHallTicketRequest.status === RequestStatus.APPROVED ? 'bg-green-100 text-green-700' :
                myHallTicketRequest.status === RequestStatus.REJECTED ? 'bg-red-100 text-red-700' : 'bg-yellow-100 text-yellow-700'
              }`}>
                Hall Ticket Status: {myHallTicketRequest.status}
              </div>
              {myHallTicketRequest.status === RequestStatus.APPROVED && (
                <button 
                  onClick={() => alert(`Downloading Hall Ticket for ${user.name}...\nSubjects:\n${mySubjects.map(s => `- ${s.subjectName} (${s.isArrear ? 'Arrear' : 'Current'})`).join('\n')}`)}
                  className="bg-indigo-600 text-white px-4 py-2 rounded-lg font-bold flex items-center gap-2 hover:bg-indigo-700 transition shadow-md"
                >
                  <FileText size={18} /> Download Hall Ticket
                </button>
              )}
            </div>
          ) : (
            <button 
              onClick={handleRequestHallTicket}
              disabled={!allCleared}
              className={`px-4 py-2 rounded-lg font-bold flex items-center gap-2 transition shadow-md ${
                allCleared ? 'bg-indigo-600 text-white hover:bg-indigo-700' : 'bg-gray-300 text-gray-500 cursor-not-allowed'
              }`}
            >
              <Ticket size={18} /> Request Hall Ticket
            </button>
          )}
        </div>

        <div className="bg-white rounded-xl shadow overflow-hidden overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-gray-50 border-b text-xs uppercase text-gray-500">
                <th className="p-4 font-bold">Subject Name</th>
                <th className="p-4 font-bold">Type</th>
                <th className="p-4 font-bold">Status</th>
              </tr>
            </thead>
            <tbody>
              {mySubjects.length === 0 && (
                <tr><td colSpan={3} className="p-5 md:p-8 text-center text-gray-400">No subjects found.</td></tr>
              )}
              {mySubjects.map(ss => (
                <tr key={ss.id} className="border-b hover:bg-gray-50 transition">
                  <td className="p-4 font-bold text-gray-800">{ss.subjectName}</td>
                  <td className="p-4 text-gray-600">{ss.isArrear ? 'Arrear' : 'Current'}</td>
                  <td className="p-4">
                    <span className={`px-3 py-1 rounded-full text-xs font-bold ${
                      ss.noDueStatus === NoDueStatus.APPROVED ? 'bg-green-100 text-green-700' :
                      ss.noDueStatus === NoDueStatus.DECLINED ? 'bg-red-100 text-red-700' : 'bg-yellow-100 text-yellow-700'
                    }`}>
                      {ss.noDueStatus}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  const mySubmissions = submissions.filter(s => s.studentId === user.id);
  const data = [
    { name: 'Assignments', value: mySubmissions.filter(s => s.type === 'Assignment').length },
    { name: 'Projects', value: mySubmissions.filter(s => s.type === 'Project').length },
    { name: 'Certificates', value: mySubmissions.filter(s => s.type === 'Certificate').length },
    { name: 'Links', value: mySubmissions.filter(s => s.type === 'Link').length },
  ];
  const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042'];

  const pendingFeesTotal = user.fees?.filter(f => f.status === 'Pending').reduce((sum, f) => sum + f.amount, 0) || 0;

  return (
    <div className="p-3 md:p-6 max-w-7xl mx-auto pb-24">
       <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
        <div className="flex justify-between items-center w-full md:w-auto">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold text-gray-800">Student Portal</h1>
            <p className="text-gray-500 text-sm md:text-base">Roll number: {user.rollNo} | Dept: {user.department} (Sec {user.section})</p>
          </div>
          <button className="md:hidden p-2 text-gray-600 hover:text-gray-900 bg-white rounded-lg shadow-sm border border-gray-200" onClick={() => setIsMobileDrawerOpen(true)}>
            <Menu size={24} />
          </button>
        </div>
        <div className="flex flex-wrap bg-white rounded-lg p-1 shadow-sm border gap-1 hidden md:flex">
          <button onClick={() => setView('home')} className={`px-4 py-2 rounded-md text-sm font-bold transition ${view === 'home' ? 'bg-indigo-600 text-white shadow-md' : 'text-gray-500 hover:text-gray-900'}`}>Dashboard</button>
          <button onClick={() => setView('profile')} className={`px-4 py-2 rounded-md text-sm font-bold transition ${view === 'profile' ? 'bg-indigo-600 text-white shadow-md' : 'text-gray-500 hover:text-gray-900'}`}>Profile</button>
          <button onClick={() => setView('requests')} className={`px-4 py-2 rounded-md text-sm font-bold transition ${view === 'requests' ? 'bg-indigo-600 text-white shadow-md' : 'text-gray-500 hover:text-gray-900'}`}>Requests</button>
          <button onClick={() => setView('no_dues')} className={`px-4 py-2 rounded-md text-sm font-bold transition ${view === 'no_dues' ? 'bg-indigo-600 text-white shadow-md' : 'text-gray-500 hover:text-gray-900'}`}>No Dues</button>
          <button onClick={() => setView('status')} className={`px-4 py-2 rounded-md text-sm font-bold transition ${view === 'status' ? 'bg-indigo-600 text-white shadow-md' : 'text-gray-500 hover:text-gray-900'}`}>Status</button>
        </div>
        <div className="flex items-center gap-4">
           {pendingFeesTotal > 0 ? (
             <div className="bg-red-100 text-red-700 px-4 py-2 rounded-lg flex items-center gap-2 font-bold shadow-sm">
               <AlertCircle size={20} /> Pending Fees: ₹{pendingFeesTotal.toLocaleString()}
             </div>
           ) : (
             <div className="bg-green-100 text-green-700 px-4 py-2 rounded-lg flex items-center gap-2 font-bold shadow-sm">
               <CheckCircle size={20} /> All Fees Paid
             </div>
           )}
        </div>
      </div>

      {view === 'home' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 md:p-6">
          {/* Profile Card */}
        <div className="bg-white rounded-xl shadow-xl p-3 md:p-6 border-t-4 border-indigo-600">
          <div className="flex flex-col items-center pb-6 border-b">
            <div className="w-16 h-16 md:w-24 md:h-24 bg-indigo-100 rounded-full flex items-center justify-center text-indigo-600 font-bold text-2xl md:text-3xl mb-4 shadow-inner">
              {user.name.charAt(0)}
            </div>
            <h2 className="text-2xl md:text-3xl font-bold text-gray-800">{user.name}</h2>
            <p className="text-indigo-600 font-medium">{user.department} • {user.collegeClass}</p>
            <div className="mt-2 flex gap-2">
              <span className="text-xs bg-indigo-50 text-indigo-700 px-2 py-1 rounded-full font-bold">Section {user.section}</span>
              <span className="text-xs bg-green-50 text-green-700 px-2 py-1 rounded-full font-bold">Active</span>
            </div>
          </div>
          <div className="mt-6 space-y-4">
             <div className="p-4 bg-gray-50 rounded-xl text-sm text-gray-600 border border-gray-100">
                <p className="font-bold text-xs uppercase text-gray-400 mb-2 flex items-center gap-2"><UserIcon size={14}/> About Me</p>
                <p className="italic">"{user.bio || 'I am a dedicated student pursuing my degree with passion.'}"</p>
             </div>
             <div className="space-y-2">
               <div className="flex items-center gap-3 p-3 bg-indigo-50/50 rounded-lg text-sm text-gray-700">
                 <Mail size={16} className="text-indigo-500"/> {user.email}
               </div>
               <div className="flex items-center gap-3 p-3 bg-indigo-50/50 rounded-lg text-sm text-gray-700">
                 <Phone size={16} className="text-indigo-500"/> {user.phone}
               </div>
             </div>
             <div className="pt-4 border-t space-y-3">
               <div className="flex justify-between items-center">
                 <span className="text-gray-500 text-sm font-medium">Attendance</span>
                 <div className="flex items-center gap-2">
                   <div className="w-24 bg-gray-200 rounded-full h-2">
                     <div className="bg-green-500 h-2 rounded-full" style={{ width: `${user.attendance ?? 100}%` }}></div>
                   </div>
                   <span className="font-bold text-green-600 text-sm">{user.attendance ?? 100}%</span>
                 </div>
               </div>
               
               <div className="flex justify-between items-center">
                 <span className="text-gray-500 text-sm font-medium">AI Score</span>
                 <div className="flex items-center gap-2">
                   <div className="w-24 bg-gray-200 rounded-full h-2">
                     <div className="bg-purple-500 h-2 rounded-full" style={{ width: `${user.aiScore ?? 100}%` }}></div>
                   </div>
                   <span className="font-bold text-purple-600 text-sm">{user.aiScore ?? 100}/100</span>
                 </div>
               </div>
               <div className="flex justify-between items-center">
                 <span className="text-gray-500 text-sm font-medium">Academic Score</span>
                 <div className="flex items-center gap-2">
                   <div className="w-24 bg-gray-200 rounded-full h-2">
                     <div className="bg-orange-500 h-2 rounded-full" style={{ width: `${user.academicScore ?? 100}%` }}></div>
                   </div>
                   <span className="font-bold text-orange-600 text-sm">{user.academicScore ?? 100}/100</span>
                 </div>
               </div>
             </div>
          </div>
        </div>

        {/* Dashboard Content */}
        <div className="lg:col-span-2 space-y-6">
            {/* Academic & Internal Marks */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 md:p-6">
               <div className="bg-white rounded-xl shadow-lg p-3 md:p-6 border-l-4 border-indigo-500">
                  <h3 className="font-bold text-lg mb-4 flex items-center gap-2 text-indigo-900"><Activity size={18}/> Internal Assessment</h3>
                  <div className="space-y-4">
                     {(internalMarks.filter(m => m.student_id === user.rollNo).map(m => { const sub = subjects.find(s => s.id === m.subject_id); return { ...m, subjectName: sub?.name || m.subject_id }; }).sort((a,b) => (a as any).subjectName.localeCompare((b as any).subjectName)) || []).map((m, i) => (
                       <div key={i} className="space-y-1">
                          <div className="flex justify-between text-sm">
                            <span className="font-medium text-gray-700">{(m as any).subjectName}</span>
                            <span className="font-bold text-indigo-600">{m.mark}/{m.max_mark}</span>
                          </div>
                          <div className="w-full bg-gray-100 rounded-full h-2.5">
                             <div className="bg-indigo-600 h-2.5 rounded-full transition-all duration-500" style={{ width: `${(m.mark/m.max_mark)*100}%` }}></div>
                          </div>
                       </div>
                     ))}
                  </div>
               </div>
               <div className="bg-white rounded-xl shadow-lg p-3 md:p-6 border-l-4 border-green-500">
                  <h3 className="font-bold text-lg mb-4 flex items-center gap-2 text-green-900"><CheckCircle size={18}/> Fees & Payments</h3>
                  <div className="space-y-3">
                     {user.fees?.map((f, i) => (
                       <div key={i} className="flex justify-between items-center p-3 bg-gray-50 rounded-lg border border-gray-100">
                          <div>
                            <p className="font-bold text-sm text-gray-800">{f.description}</p>
                            <p className="text-[10px] text-gray-400">{f.date || 'Due Soon'}</p>
                          </div>
                          <div className="text-right">
                            <p className="font-bold text-indigo-600 text-sm">₹{f.amount.toLocaleString()}</p>
                            <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${f.status === 'Paid' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                               {f.status}
                            </span>
                          </div>
                       </div>
                     ))}
                  </div>
               </div>
            </div>

            {/* Results & Documents */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 md:p-6">
               <div className="bg-white rounded-xl shadow-lg p-3 md:p-6 border-l-4 border-blue-500">
                  <h3 className="font-bold text-lg mb-4 flex items-center gap-2 text-blue-900"><FileText size={18}/> Semester Performance</h3>
                  <div className="space-y-4">
                     {user.results?.map((r, i) => (
                       <div key={i} className="p-4 bg-gray-50 rounded-xl border border-gray-200 hover:border-blue-300 transition">
                          <div className="flex justify-between items-center mb-3">
                             <span className="font-bold text-gray-800">{r.semester}</span>
                             <span className="text-sm bg-blue-600 text-white px-3 py-1 rounded-full font-bold shadow-sm">GPA: {r.gpa}</span>
                          </div>
                          <div className="grid grid-cols-2 gap-2">
                             {r.subjects.map((s, si) => (
                               <div key={si} className="flex justify-between text-[11px] bg-white p-2 rounded border border-gray-100">
                                 <span className="text-gray-500 truncate mr-1">{s.name}</span>
                                 <span className="font-bold text-blue-700">{s.grade}</span>
                               </div>
                             ))}
                          </div>
                          <button className="w-full mt-3 text-xs text-blue-600 font-bold flex items-center justify-center gap-1 hover:underline">
                            <Upload size={12}/> Download Result Copy
                          </button>
                       </div>
                     ))}
                  </div>
               </div>
               <div className="bg-white rounded-xl shadow-lg p-3 md:p-6 border-l-4 border-orange-500">
                  <h3 className="font-bold text-lg mb-4 flex items-center gap-2 text-orange-900"><Folder size={18}/> Original Documents (Scanned)</h3>
                  <div className="grid grid-cols-2 gap-3">
                     {user.documents?.map((d, i) => (
                       <div key={i} className="group p-4 bg-gray-50 rounded-xl border border-gray-200 flex flex-col items-center justify-center text-center hover:bg-white hover:border-orange-300 transition cursor-pointer">
                          <div className="w-12 h-12 bg-orange-100 rounded-lg flex items-center justify-center text-orange-600 mb-2 group-hover:scale-110 transition">
                            <FileText size={24} />
                          </div>
                          <span className="text-xs font-bold text-gray-700 line-clamp-1">{d.name}</span>
                          <span className="text-[10px] text-gray-400 mt-1">{d.type} File</span>
                          <button className="mt-2 text-[10px] bg-orange-600 text-white px-3 py-1 rounded-full font-bold opacity-0 group-hover:opacity-100 transition">View Copy</button>
                       </div>
                     ))}
                  </div>
               </div>
            </div>

            <div className="bg-white rounded-xl shadow p-3 md:p-6">
              <h3 className="font-bold text-lg mb-4 flex justify-between items-center">
                <div className="flex items-center gap-2"><CheckCircle size={18}/> Attendance History</div>
                <span className="text-xs font-bold text-green-600 bg-green-100 px-3 py-1 rounded-full">Overall: {user.attendance ?? 100}%</span>
              </h3>
              <div className="overflow-x-auto max-h-60 overflow-y-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead className="sticky top-0 bg-white">
                    <tr className="bg-gray-50 border-b">
                      <th className="p-3 font-bold text-gray-600">Date</th>
                      <th className="p-3 font-bold text-gray-600">Period</th>
                      <th className="p-3 font-bold text-gray-600">Status</th>
                      <th className="p-3 font-bold text-gray-600">Faculty</th>
                    </tr>
                  </thead>
                  <tbody>
                    {myAttendanceHistory.length === 0 && (
                      <tr><td colSpan={4} className="p-4 text-center text-gray-400">No attendance records found.</td></tr>
                    )}
                    {myAttendanceHistory.map((rec: AttendanceRecord, i: number) => (
                      <tr key={i} className="border-b hover:bg-gray-50 transition">
                        <td className="p-3 text-gray-700 font-medium">{rec.date}</td>
                        <td className="p-3 text-gray-600">{rec.period}</td>
                        <td className="p-3">
                          <span className={`px-2 py-1 rounded text-xs font-bold ${rec.status === 'Present' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                            {rec.status}
                          </span>
                        </td>
                        <td className="p-3 text-gray-600">{rec.facultyName || 'Unknown'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="bg-white rounded-xl shadow p-3 md:p-6">
              <h3 className="font-bold text-lg mb-4 flex items-center gap-2"><FileText size={18}/> Submission History</h3>
              <div className="flex flex-col md:flex-row">
                 <div className="flex-1 space-y-3 max-h-60 overflow-y-auto pr-2">
                    {mySubmissions.length === 0 && <p className="text-gray-400 text-sm">No submissions yet. Use the + button.</p>}
                    {mySubmissions.map(s => (
                      <div key={s.id} className="flex justify-between items-start p-3 bg-gray-50 rounded border border-gray-100 mb-2">
                         <div className="flex-1 overflow-hidden">
                           <p className="font-medium text-gray-800 truncate">{s.title}</p>
                           <p className="text-xs text-gray-500">{s.type} • {s.date}</p>
                           {s.description && <p className="text-xs text-gray-600 mt-1 italic">"{s.description}"</p>}
                           {s.link && <a href={s.link} target="_blank" className="text-xs text-blue-500 underline block truncate mt-1">{s.link}</a>}
                         </div>
                         <span className="text-xs bg-green-100 text-green-800 px-2 py-1 rounded whitespace-nowrap ml-2">Submitted</span>
                      </div>
                    ))}
                 </div>
                 <div className="w-full md:w-48 h-48">
                    <ResponsiveContainer width="100%" height="100%" minWidth={1} minHeight={1}>
                       <PieChart>
                         <Pie data={data} innerRadius={40} outerRadius={60} paddingAngle={5} dataKey="value">
                           {data.map((entry, index) => <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />)}
                         </Pie>
                         <Tooltip />
                       </PieChart>
                    </ResponsiveContainer>
                    <p className="text-center text-xs text-gray-400">Activity</p>
                 </div>
              </div>
            </div>
        </div>
      </div>
      )}
      {view === 'profile' && <StudentProfile user={user} setUser={setUser} setStudents={setStudents} showSuccess={showSuccess} showError={showError} updateStudentProfile={updateStudentProfile} ResidentialStatus={ResidentialStatus} />}
      {view === 'requests' && renderRequests()}
      {view === 'no_dues' && renderNoDues()}

      {/* FAB (Floating Action Button) */}
      <div className="fixed bottom-8 right-8 flex flex-col items-end z-40">
        {showFabMenu && (
          <div className="mb-4 space-y-2 flex flex-col items-end animate-fade-in-up">
             <button onClick={() => { setShowRequestModal(true); setShowFabMenu(false); }} className="flex items-center gap-2 bg-white text-gray-700 px-4 py-2 rounded-lg shadow-lg hover:bg-gray-50">
                Request <FileText size={18} className="text-purple-500"/>
             </button>
             <button onClick={() => { setShowMessageModal(true); setShowFabMenu(false); }} className="flex items-center gap-2 bg-white text-gray-700 px-4 py-2 rounded-lg shadow-lg hover:bg-gray-50">
                Message Faculty <MessageSquare size={18} className="text-blue-500"/>
             </button>
             <button onClick={() => { setShowUploadModal(true); setShowFabMenu(false); }} className="flex items-center gap-2 bg-white text-gray-700 px-4 py-2 rounded-lg shadow-lg hover:bg-gray-50">
                Upload Submission <Upload size={18} className="text-green-500"/>
             </button>
          </div>
        )}
        <button onClick={() => setShowFabMenu(!showFabMenu)} className={`w-14 h-14 rounded-full shadow-xl flex items-center justify-center text-white transition-transform ${showFabMenu ? 'bg-gray-700 rotate-45' : 'bg-indigo-600 hover:bg-indigo-700'}`}>
          <Plus size={28} />
        </button>
      </div>

      {/* Request Modal */}
      {showRequestModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl p-3 md:p-6 w-full max-w-md">
            <div className="flex justify-between mb-4">
              <h3 className="font-bold text-lg">New Request</h3>
              <button onClick={() => setShowRequestModal(false)}><X/></button>
            </div>
            <form onSubmit={handleSendRequest} className="space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-bold text-gray-500">Request Target</label>
                <select className="w-full bg-white text-gray-900 border border-gray-300 p-2 rounded focus:ring-2 focus:ring-indigo-500 outline-none" value={studentRequestTarget} onChange={e => setStudentRequestTarget(e.target.value as any)}>
                  <option value="CLASS_ADVISOR">Class Advisor</option>
                  <option value="HOD">HOD</option>
                  <option value="PRINCIPAL">Principal</option>
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-bold text-gray-500">Request Type</label>
                <div className="flex flex-wrap gap-4">
                  <label className="flex items-center gap-1 text-sm text-gray-700">
                    <input type="radio" name="reqType" value={RequestType.GATE_PASS} checked={requestType === RequestType.GATE_PASS} onChange={() => setRequestType(RequestType.GATE_PASS)} /> Gate Pass
                  </label>
                  {user.residentialStatus === ResidentialStatus.HOSTELER && (
                    <label className="flex items-center gap-1 text-sm text-gray-700">
                      <input type="radio" name="reqType" value={RequestType.OUTPASS} checked={requestType === RequestType.OUTPASS} onChange={() => setRequestType(RequestType.OUTPASS)} /> Outpass
                    </label>
                  )}
                  <label className="flex items-center gap-1 text-sm text-gray-700">
                    <input type="radio" name="reqType" value={RequestType.LEAVE} checked={requestType === RequestType.LEAVE} onChange={() => setRequestType(RequestType.LEAVE)} /> Leave
                  </label>
                  <label className="flex items-center gap-1 text-sm text-gray-700">
                    <input type="radio" name="reqType" value={RequestType.ON_DUTY} checked={requestType === RequestType.ON_DUTY} onChange={() => setRequestType(RequestType.ON_DUTY)} /> On Duty
                  </label>
                </div>
              </div>
              <div>
                <label className="text-xs font-bold text-gray-500">Date</label>
                <input required type="date" className="w-full bg-white text-gray-900 border border-gray-300 p-2 rounded" value={requestDate} onChange={e => setRequestDate(e.target.value)} />
              </div>
              <div>
                <label className="text-xs font-bold text-gray-500">Reason</label>
                <textarea required className="w-full bg-white text-gray-900 border border-gray-300 p-2 rounded h-24" placeholder="Explain why you need this pass..." value={requestReason} onChange={e => setRequestReason(e.target.value)} />
              </div>
              <button type="submit" className="w-full bg-indigo-600 text-white font-bold rounded py-3 hover:bg-indigo-700 transition shadow-lg">
                Submit Request
              </button>
            </form>
          </div>
        </div>
      )}
      {showUploadModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
           <div className="bg-white rounded-xl p-3 md:p-6 w-full max-w-md">
              <div className="flex justify-between mb-4"><h3 className="font-bold text-lg">New Submission</h3><button onClick={() => setShowUploadModal(false)}><X/></button></div>
              <form onSubmit={handleUpload} className="space-y-4">
                 <input required className="w-full bg-white text-gray-900 border border-gray-300 p-2 rounded" placeholder="Title" value={uploadTitle} onChange={e => setUploadTitle(e.target.value)}/>
                 
                 <div className="space-y-1">
                    <label className="text-xs font-bold text-gray-500">Submission Type</label>
                    <select className="w-full bg-white text-gray-900 border border-gray-300 p-2 rounded" value={uploadType} onChange={e => setUploadType(e.target.value as any)}>
                        <option value="Assignment">Assignment</option>
                        <option value="Project">Project</option>
                        <option value="Certificate">Certificate</option>
                        <option value="Link">Link / URL</option>
                    </select>
                 </div>

                 {uploadType === 'Link' ? (
                    <div className="animate-fade-in space-y-4">
                        <input required type="url" className="w-full bg-white text-gray-900 border border-gray-300 p-2 rounded" placeholder="https://..." value={uploadLink} onChange={e => setUploadLink(e.target.value)}/>
                        <textarea className="w-full bg-white text-gray-900 border border-gray-300 p-2 rounded h-20" placeholder="Description of your submission..." value={uploadDescription} onChange={e => setUploadDescription(e.target.value)} />
                    </div>
                 ) : (
                    <div className="animate-fade-in space-y-4">
                        <input type="file" onChange={e => setUploadFile(e.target.files?.[0] || null)} className="w-full text-sm text-gray-600 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100"/>
                        <textarea className="w-full bg-white text-gray-900 border border-gray-300 p-2 rounded h-20" placeholder="Optional Description..." value={uploadDescription} onChange={e => setUploadDescription(e.target.value)} />
                    </div>
                 )}

                 <button className="w-full bg-indigo-600 text-white py-2 rounded font-bold">Submit</button>
              </form>
           </div>
        </div>
      )}

      {/* Message Modal */}
      {showMessageModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
           <div className="bg-white rounded-xl p-3 md:p-6 w-full max-w-md">
              <div className="flex justify-between mb-4"><h3 className="font-bold text-lg">Send Message</h3><button onClick={() => setShowMessageModal(false)}><X/></button></div>
              <form onSubmit={handleSendMsg} className="space-y-4">
                 <label className="text-sm font-bold text-gray-500">To Faculty</label>
                 <select className="w-full bg-white text-gray-900 border border-gray-300 p-2 rounded" value={msgRecipient} onChange={e => setMsgRecipient(e.target.value)}>
                    {facultyList.map(f => <option key={f.id} value={f.id}>{f.name}</option>)}
                 </select>
                 <textarea required className="w-full bg-white text-gray-900 border border-gray-300 p-2 rounded h-24" placeholder="Your message..." value={msgContent} onChange={e => setMsgContent(e.target.value)}/>
                 <button className="w-full bg-blue-600 text-white py-2 rounded font-bold">Send</button>
              </form>
           </div>
        </div>
      )}

      {view === 'status' && (
        <div className="bg-white rounded-lg p-3 md:p-6 shadow-sm border border-gray-200 mt-6">
           <StatusViewer user={user} facultyList={facultyList} departments={departments} />
        </div>
      )}
      {/* Mobile Drawer (Hamburger Menu) - ROOT LEVEL */}
      {isMobileDrawerOpen && (
        <div className="md:hidden">
          <div className="fixed inset-0 bg-black/50 z-[9998] transition-opacity duration-300" onClick={() => setIsMobileDrawerOpen(false)} />
          <div className="fixed top-0 left-0 w-64 h-full bg-white z-[9999] shadow-2xl flex flex-col animate-slide-in-right">
              <div className="p-4 border-b flex justify-between items-center bg-indigo-50">
                 <span className="font-bold text-xl text-indigo-900">Menu</span>
                 <button onClick={() => setIsMobileDrawerOpen(false)} className="p-2 text-gray-600 hover:text-gray-900"><X size={20}/></button>
              </div>
              <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-2 pb-24">
                 <button onClick={() => { setView('home'); setIsMobileDrawerOpen(false); }} className={`flex items-center p-3 rounded-lg text-sm font-medium transition ${view === 'home' ? 'bg-indigo-100 text-indigo-700' : 'text-gray-600 hover:bg-gray-50'}`}><Activity size={18} className="mr-3"/> Dashboard</button>
                 <button onClick={() => { setView('profile'); setIsMobileDrawerOpen(false); }} className={`flex items-center p-3 rounded-lg text-sm font-medium transition ${view === 'profile' ? 'bg-indigo-100 text-indigo-700' : 'text-gray-600 hover:bg-gray-50'}`}><UserIcon size={18} className="mr-3"/> Profile</button>
                 <button onClick={() => { setView('requests'); setIsMobileDrawerOpen(false); }} className={`flex items-center p-3 rounded-lg text-sm font-medium transition ${view === 'requests' ? 'bg-indigo-100 text-indigo-700' : 'text-gray-600 hover:bg-gray-50'}`}><FileText size={18} className="mr-3"/> Requests</button>
                 <button onClick={() => { setView('no_dues'); setIsMobileDrawerOpen(false); }} className={`flex items-center p-3 rounded-lg text-sm font-medium transition ${view === 'no_dues' ? 'bg-indigo-100 text-indigo-700' : 'text-gray-600 hover:bg-gray-50'}`}><FileCheck size={18} className="mr-3"/> No Dues</button>
                 <button onClick={() => { setView('status'); setIsMobileDrawerOpen(false); }} className={`flex items-center p-3 rounded-lg text-sm font-medium transition ${view === 'status' ? 'bg-indigo-100 text-indigo-700' : 'text-gray-600 hover:bg-gray-50'}`}><Eye size={18} className="mr-3"/> Status</button>
              </div>
          </div>
        </div>
      )}
    </div>
  );
};

const PERIODS = [
  { id: '1', time: '09:20 - 10:15 am', name: 'Period 1' },
  { id: '2', time: '10:15 - 11:10 am', name: 'Period 2' },
  { id: '3', time: '11:20 - 12:15 pm', name: 'Period 3' },
  { id: '4', time: '12:15 - 01:10 pm', name: 'Period 4' },
  { id: '5', time: '02:00 - 02:50 pm', name: 'Period 5' },
  { id: '6', time: '02:50 - 03:40 pm', name: 'Period 6' },
  { id: '7', time: '03:40 - 04:30 pm', name: 'Period 7' }
];

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

// Helper to determine current period based on time
export const getCurrentPeriod = (timeStr?: string): { name: string, isBreak: boolean } => {
  const now = timeStr ? new Date(`1970-01-01T${timeStr}`) : new Date();
  const hours = now.getHours();
  const minutes = now.getMinutes();
  const time = hours + minutes / 60;
  
  if (time >= 9.33 && time < 10.25) return { name: '1', isBreak: false }; // 9:20 - 10:15
  if (time >= 10.25 && time < 11.16) return { name: '2', isBreak: false }; // 10:15 - 11:10
  if (time >= 11.16 && time < 11.33) return { name: 'Break', isBreak: true }; // 11:10 - 11:20
  if (time >= 11.33 && time < 12.25) return { name: '3', isBreak: false }; // 11:20 - 12:15
  if (time >= 12.25 && time < 13.16) return { name: '4', isBreak: false }; // 12:15 - 1:10
  if (time >= 13.16 && time < 14.0) return { name: 'Lunch Break', isBreak: true }; // 1:10 - 2:00
  if (time >= 14.0 && time < 14.83) return { name: '5', isBreak: false }; // 2:00 - 2:50
  if (time >= 14.83 && time < 15.66) return { name: '6', isBreak: false }; // 2:50 - 3:40
  if (time >= 15.66 && time < 16.5) return { name: '7', isBreak: false }; // 3:40 - 4:30
  
  return { name: '-', isBreak: true };
};

export const TimetableEditor = ({ user, showSuccess, showError, departments, subjects = [] }: any) => {
  const [entries, setEntries] = useState<TimetableDBEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saturdayMapping, setSaturdayMapping] = useState<string>(
    departments?.find((d: any) => d.departmentCode === user.department)?.saturdayMapping || 'Holiday'
  );
  
  const [editingCell, setEditingCell] = useState<{day: string, periodId: string} | null>(null);
  const [modalData, setModalData] = useState<{year: string, section: string, subjectId: string, roomNumber: string}>({
    year: 'I Year', section: 'A', subjectId: '', roomNumber: ''
  });

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      try {
        const data = await fetchFacultyTimetableFromDB(user.id);
        setEntries(data as any);
      } catch (err: any) {
        showError(err.message);
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, [user.id, showError]);

  const handleCellClick = (day: string, periodId: string) => {
    const existing = entries.find(e => e.dayOfWeek === day && e.timeSlot === periodId);
    if (existing) {
      setModalData({
        year: existing.year,
        section: existing.section,
        subjectId: existing.subjectId || '',
        roomNumber: existing.roomNumber || ''
      });
    } else {
      setModalData({ year: 'I Year', section: 'A', subjectId: '', roomNumber: '' });
    }
    setEditingCell({ day, periodId });
  };

  const handleModalSave = async () => {
    if (!editingCell) return;
    
    const newEntry: TimetableDBEntry = {
      departmentId: departments?.find((d: any) => d.departmentCode === user.department)?.id,
      year: modalData.year,
      section: modalData.section,
      dayOfWeek: editingCell.day,
      timeSlot: editingCell.periodId,
      subjectId: modalData.subjectId,
      facultyId: user.id,
      roomNumber: modalData.roomNumber
    };
    
    const newEntries = [...entries.filter(e => !(e.dayOfWeek === editingCell.day && e.timeSlot === editingCell.periodId)), newEntry];
    setEntries(newEntries);
    setEditingCell(null);
    
    // Auto-save to DB
    try {
      setSaving(true);
      const dbEntries = newEntries.map(e => ({
        department_id: e.departmentId || null,
        year: e.year,
        section: e.section,
        day_of_week: e.dayOfWeek,
        time_slot: e.timeSlot,
        subject_id: e.subjectId || null,
        faculty_id: e.facultyId,
        room_number: e.roomNumber || ''
      }));
      await updateFacultyTimetable(user.id, dbEntries);
      showSuccess("Slot updated & saved to database!");
    } catch (e: any) {
      showError(e.message);
    } finally {
      setSaving(false);
    }
  };
  
  const handleModalClear = async () => {
    if (!editingCell) return;
    const newEntries = entries.filter(e => !(e.dayOfWeek === editingCell.day && e.timeSlot === editingCell.periodId));
    setEntries(newEntries);
    setEditingCell(null);
    
    // Auto-save to DB
    try {
      setSaving(true);
      const dbEntries = newEntries.map(e => ({
        department_id: e.departmentId || null,
        year: e.year,
        section: e.section,
        day_of_week: e.dayOfWeek,
        time_slot: e.timeSlot,
        subject_id: e.subjectId || null,
        faculty_id: e.facultyId,
        room_number: e.roomNumber || ''
      }));
      await updateFacultyTimetable(user.id, dbEntries);
      showSuccess("Slot cleared & saved to database!");
    } catch (e: any) {
      showError(e.message);
    } finally {
      setSaving(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      // transform to db snake_case if necessary
      const dbEntries = entries.map(e => ({
        department_id: e.departmentId || null,
        year: e.year,
        section: e.section,
        day_of_week: e.dayOfWeek,
        time_slot: e.timeSlot,
        subject_id: e.subjectId || null,
        faculty_id: e.facultyId,
        room_number: e.roomNumber || ''
      }));
      await updateFacultyTimetable(user.id, dbEntries);
      if (user.facultyRole === 'HOD') {
        const dept = departments?.find((d: any) => d.departmentCode === user.department);
        if (dept) {
          await updateSaturdayMapping(dept.departmentCode, saturdayMapping);
        }
      }
      showSuccess("Timetable saved successfully!");
    } catch (e: any) {
      showError(e.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="p-5 md:p-8 text-center text-gray-500">Loading timetable...</div>;




  return (
    <div className="bg-white p-3 md:p-6 rounded-xl shadow-md">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-xl font-bold text-gray-800 flex items-center gap-2"><Calendar className="text-indigo-600" /> My Timetable</h2>
        <div className="flex gap-4">
          {user.facultyRole === 'HOD' && (
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium text-gray-600">Saturday Schedule:</span>
              <select className="border p-1 rounded" value={saturdayMapping} onChange={e => setSaturdayMapping(e.target.value)}>
                <option value="Holiday">Holiday</option>
                <option value="Monday">Monday</option>
                <option value="Tuesday">Tuesday</option>
                <option value="Wednesday">Wednesday</option>
                <option value="Thursday">Thursday</option>
                <option value="Friday">Friday</option>
              </select>
            </div>
          )}
          <button onClick={handleSave} disabled={saving} className="bg-indigo-600 text-white px-4 py-2 rounded-lg flex items-center gap-2 hover:bg-indigo-700">
            <Save size={18} /> {saving ? 'Saving...' : 'Save Timetable'}
          </button>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse border border-gray-200">
          <thead>
            <tr className="bg-gray-50 text-gray-600 text-sm">
              <th className="p-3 border">Day / Period</th>
              {PERIODS.map(p => (
                <th key={p.id} className="p-3 border text-center">
                  <div>{p.name}</div>
                  <div className="text-xs font-normal text-gray-400">{p.time}</div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {DAYS.map(day => (
              <tr key={day}>
                <td className="p-3 border font-medium bg-gray-50">{day}</td>
                {PERIODS.map(p => {
                  const cellData = entries.find(e => e.dayOfWeek === day && e.timeSlot === p.id);
                  const subj = subjects.find((s: any) => s.id === cellData?.subjectId);
                  return (
                    <td 
                      key={p.id} 
                      className="p-2 border text-center relative group cursor-pointer hover:bg-indigo-50 transition"
                      onClick={() => handleCellClick(day, p.id)}
                    >
                      {cellData ? (
                        <div className="flex flex-col text-xs">
                          <span className="font-bold text-indigo-700">{subj?.code || cellData.subjectId || 'Unknown'}</span>
                          <span className="text-gray-600">{cellData.year} - {cellData.section}</span>
                          <span className="text-gray-400">Rm: {cellData.roomNumber}</span>
                        </div>
                      ) : (
                        <span className="text-gray-300 text-xs italic">Empty</span>
                      )}
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {editingCell && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl shadow-xl p-3 md:p-6 w-96 max-w-full">
            <h3 className="text-lg font-bold mb-4">
              Edit {editingCell.day} - {PERIODS.find(p => p.id === editingCell.periodId)?.name}
            </h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Year</label>
                <select className="w-full border rounded p-2" value={modalData.year} onChange={e => setModalData({...modalData, year: e.target.value})}>
                  <option value="I Year">I Year</option>
                  <option value="II Year">II Year</option>
                  <option value="III Year">III Year</option>
                  <option value="IV Year">IV Year</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Section</label>
                <select className="w-full border rounded p-2" value={modalData.section} onChange={e => setModalData({...modalData, section: e.target.value})}>
                  {Object.values(Section).map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Subject</label>
                <select className="w-full border rounded p-2" value={modalData.subjectId} onChange={e => setModalData({...modalData, subjectId: e.target.value})}>
                  <option value="">Select a Subject...</option>
                  {subjects.map((s: any) => (
                    <option key={s.id} value={s.id}>{s.name} ({s.code})</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Room Number</label>
                <input type="text" className="w-full border rounded p-2" placeholder="e.g. 101" value={modalData.roomNumber} onChange={e => setModalData({...modalData, roomNumber: e.target.value})} />
              </div>
            </div>
            <div className="flex justify-between mt-6 pt-4 border-t">
              <button onClick={handleModalClear} className="text-red-500 font-medium hover:bg-red-50 px-3 py-1 rounded">Clear Slot</button>
              <div className="space-x-2">
                <button onClick={() => setEditingCell(null)} className="text-gray-500 font-medium hover:bg-gray-100 px-3 py-1 rounded">Cancel</button>
                <button onClick={handleModalSave} className="bg-indigo-600 text-white font-medium hover:bg-indigo-700 px-4 py-1 rounded">Apply</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};



export const StatusViewer = ({ user, facultyList, departments, subjects }: any) => {
  const [timetables, setTimetables] = useState<TimetableDBEntry[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFacultyForModal, setSelectedFacultyForModal] = useState<any | null>(null);
  
  const now = new Date();
  const dayIndex = now.getDay();
  let dayName = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][dayIndex];
  const { name: currentPeriod, isBreak } = getCurrentPeriod();

  useEffect(() => {
    fetchAllTimetables().then(data => setTimetables(data)).catch(err => console.error(err));
  }, []);

  const filteredFaculties = facultyList.filter((f: any) => 
    f.name?.toLowerCase().includes(searchQuery.toLowerCase()) || 
    f.department?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    f.facultyRole?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const groupedFaculties = filteredFaculties.reduce((acc: any, faculty: any) => {
    const dept = faculty.department || 'Other';
    if (!acc[dept]) acc[dept] = [];
    acc[dept].push(faculty);
    return acc;
  }, {});

  const myDept = (user as any).department;
  const sortedDepartments = Object.keys(groupedFaculties).sort((a, b) => {
    if (a === myDept) return -1;
    if (b === myDept) return 1;
    return a.localeCompare(b);
  });

  return (
    <div className="bg-white p-3 md:p-6 rounded-xl shadow-md">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4">
        <h2 className="text-xl font-bold text-gray-800 flex items-center gap-2"><Clock className="text-indigo-600" /> Live Faculty Status</h2>
        <div className="relative w-full md:w-64">
          <input 
            type="text" 
            placeholder="Search faculty..." 
            className="w-full border border-gray-300 rounded-lg pl-10 pr-4 py-2 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all outline-none"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          <Search className="absolute left-3 top-2.5 text-gray-400" size={18} />
        </div>
      </div>
      
      {sortedDepartments.length === 0 && (
        <div className="text-center text-gray-500 py-8 font-medium">No faculties found matching your search.</div>
      )}

      {sortedDepartments.map(dept => (
        <div key={dept} className="mb-10">
          <h3 className="text-2xl font-black text-gray-800 bg-gray-100 inline-block px-4 py-2 rounded-lg mb-6 shadow-sm border border-gray-200">
            {dept === 'Other' ? 'Other' : `${dept} Department`}
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {groupedFaculties[dept].map((faculty: any) => {
              let statusText = currentPeriod === '-' ? '-' : 'FREE';
              
              if (isBreak) {
                statusText = currentPeriod;
              } else if (dayName === 'Sunday') {
                statusText = 'Holiday';
              } else {
                let activeDay = dayName;
                if (dayName === 'Saturday') {
                  const d = departments?.find((x: any) => x.departmentCode === faculty.department);
                  if (d && d.saturdayMapping !== 'Holiday') {
                    activeDay = d.saturdayMapping;
                  } else {
                    activeDay = 'Holiday';
                  }
                }
                
                if (activeDay === 'Holiday') {
                  statusText = 'Holiday';
                } else if (statusText !== '-') {
                  const busyEntry = timetables.find(t => t.facultyId === faculty.id && t.dayOfWeek === activeDay && t.timeSlot === currentPeriod);
                  if (busyEntry) {
                    const yearPart = busyEntry.year.replace(' Year', '');
                    const deptObj = departments?.find((d: any) => d.id === busyEntry.departmentId);
                    const deptPart = deptObj ? deptObj.departmentCode : faculty.department;
                    statusText = `${yearPart}-${deptPart.toUpperCase()}-${busyEntry.section.toUpperCase()}`;
                  }
                }
              }

              const isBusy = statusText !== 'FREE' && statusText !== 'Break' && statusText !== 'Lunch Break' && statusText !== 'Holiday' && statusText !== '-';
              
              return (
                <div 
                  key={faculty.id} 
                  className="p-4 border rounded-lg flex items-center justify-between shadow-sm cursor-pointer hover:border-indigo-400 transition hover:shadow-md"
                  onClick={() => setSelectedFacultyForModal(faculty)}
                >
                  <div>
                    <h3 className="font-bold text-gray-800">{faculty.name}</h3>
                    <p className="text-sm text-gray-500">{faculty.facultyRole}</p>
                  </div>
                  <div className={`px-3 py-1 rounded-full text-xs font-bold ${
                    isBusy ? 'bg-red-100 text-red-600' : 
                    (statusText === 'FREE' ? 'bg-green-100 text-green-600' : 'bg-gray-100 text-gray-600')
                  }`}>
                    {statusText}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ))}
      
      {selectedFacultyForModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto p-3 md:p-6 animate-fade-in relative">
            <button onClick={() => setSelectedFacultyForModal(null)} className="absolute top-4 right-4 p-2 text-gray-500 hover:text-red-600 transition bg-gray-100 rounded-full">
              <X size={20}/>
            </button>
            <h2 className="text-2xl font-bold mb-2">{selectedFacultyForModal.name}'s Timetable</h2>
            <p className="text-gray-600 mb-6">{selectedFacultyForModal.facultyRole} - {selectedFacultyForModal.department}</p>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse border text-sm text-left">
                <thead>
                  <tr className="bg-indigo-50">
                    <th className="p-3 border font-bold text-gray-700 w-24">Day</th>
                    {PERIODS.map(p => (
                      <th key={p.id} className="p-3 border font-bold text-gray-700 text-center min-w-[100px]">
                        {p.name}<br/><span className="text-xs font-normal">{p.time}</span>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {DAYS.map(day => (
                    <tr key={day}>
                      <td className="p-3 border font-medium bg-gray-50">{day}</td>
                      {PERIODS.map(p => {
                        const cellData = timetables.find(e => e.facultyId === selectedFacultyForModal.id && e.dayOfWeek === day && e.timeSlot === p.id);
                        return (
                          <td key={p.id} className="p-2 border text-center relative group">
                            {cellData ? (
                              <div className="flex flex-col text-xs">
                                <span className="font-bold text-indigo-700">{cellData.subjectId || 'Busy'}</span>
                                <span className="text-gray-600">{cellData.year} - {cellData.section}</span>
                                <span className="text-gray-400">Rm: {cellData.roomNumber}</span>
                              </div>
                            ) : (
                              <span className="text-gray-300 text-xs italic">Empty</span>
                            )}
                          </td>
                        )
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default function App() {
  const [user, setUser] = useState<User | null>(() => {
    try {
      const savedUser = sessionStorage.getItem('smart_college_user');
      return savedUser ? JSON.parse(savedUser) : null;
    } catch {
      return null;
    }
  });
  const {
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
      transactions, setTransactions,
      internalMarks, setInternalMarks
    } = useAppData();

  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const showSuccess = (msg: string) => {
    setSuccessMessage(msg);
    setTimeout(() => setSuccessMessage(null), 3000);
  };

  const showError = (msg: string) => {
    setErrorMessage(msg);
    setTimeout(() => setErrorMessage(null), 3000);
  };

  const [myAttendanceHistory, setMyAttendanceHistory] = useState<AttendanceRecord[]>([]);

  // Keep user session state in sync with latest loaded data
  useEffect(() => {
    if (user && user.role === UserRole.STUDENT && students.length > 0) {
       const updatedStudent = students.find(s => s.rollNo === (user as Student).rollNo);
       if (updatedStudent && updatedStudent.attendance !== (user as Student).attendance) {
          setUser(prev => prev ? { ...prev, attendance: updatedStudent.attendance } : prev);
       }
    }
  }, [students, user]);

  useEffect(() => {
    if (user) {
      sessionStorage.setItem('smart_college_user', JSON.stringify(user));
      if (user.role === UserRole.STUDENT) {
         fetchStudentAttendanceHistory(user.id).then(data => {
           setMyAttendanceHistory(data);
         }).catch(err => console.error("Error fetching attendance history", err));
      }
    } else {
      sessionStorage.removeItem('smart_college_user');
      setMyAttendanceHistory([]);
    }
  }, [user]);

  const handleSendMessage = (toId: string, content: string) => {
    if(!user) return;
    const msg: Message = {
      id: `m${Date.now()}`, fromId: user.id, toId, content, timestamp: new Date().toISOString(), senderName: user.name
    };
    setMessages(prev => [...prev, msg]);
  };

  const handleSendGatePassRequest = async (req: GatePassRequest) => {
    try {
      const createdReq = await createGatePassRequest(req);
      setGatePassRequests(prev => [...prev, createdReq]);
    } catch(e) { console.error("Error creating request", e); }
  };

  const handleLogout = () => setUser(null);

  if (!user) return <Login onLogin={setUser} facultyList={facultyList} studentList={students} principal={principal as Principal} showSuccess={showSuccess} showError={showError} onRequestSignup={async (req) => {
    try {
      const dbReq = await submitRegistrationRequest(req);
      setPendingRequests(prev => [...prev, dbReq]);
      showSuccess("Signup Request Sent");
    } catch (err: any) {
      showError(err.message || "Failed to submit request.");
    }
  }} />;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans selection:bg-primary-200 selection:text-primary-900">
      <nav className="bg-white/80 backdrop-blur-md border-b border-slate-200 sticky top-0 z-40 shadow-sm transition-all duration-300">
        <div className="max-w-7xl mx-auto px-6 py-4 flex justify-between items-center">
          <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-primary-600 to-primary-800 rounded-xl flex items-center justify-center text-white font-bold text-xl shadow-md">M</div>
            <span className="font-bold text-xl tracking-tight text-slate-800">Mahendra <span className="text-primary-600">Analytics</span></span>
          </motion.div>
          <motion.button initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} onClick={handleLogout} className="flex items-center gap-2 text-sm font-semibold text-slate-500 hover:text-red-600 hover:bg-red-50 px-3 py-2 rounded-lg transition-all">
            <LogOut size={18} /> Logout
          </motion.button>
        </div>
      </nav>

      <motion.main 
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="pt-6"
      >
        {successMessage && (
          <div className="fixed top-20 right-4 z-50 animate-fade-in-up">
            <div className="bg-green-600 text-white px-6 py-3 rounded-lg shadow-xl flex items-center gap-2">
              <CheckCircle size={20} />
              <span className="font-bold">{successMessage}</span>
            </div>
          </div>
        )}

        {errorMessage && (
          <div className="fixed top-20 right-4 z-50 animate-fade-in-up">
            <div className="bg-red-600 text-white px-6 py-3 rounded-lg shadow-xl flex items-center gap-2">
              <AlertCircle size={20} />
              <span className="font-bold">{errorMessage}</span>
            </div>
          </div>
        )}

        {user.role === UserRole.FACULTY || user.role === UserRole.PRINCIPAL || user.role === UserRole.WARDEN ? (
          <FacultyDashboard 
            user={user as Faculty | Principal} 
            students={students} 
            submissions={submissions}
            facultySubmissions={facultySubmissions}
            facultyList={facultyList}
            departments={departments}
            pendingRequests={pendingRequests}
            gatePassRequests={gatePassRequests}
            messages={messages}
            setStudents={setStudents}
            setFacultyList={setFacultyList}
            setPendingRequests={setPendingRequests}
            setGatePassRequests={setGatePassRequests}
            setUser={setUser}
            studentSubjects={studentSubjects}
            setStudentSubjects={setStudentSubjects}
            hallTicketRequests={hallTicketRequests}
            setHallTicketRequests={setHallTicketRequests}
            subjects={subjects}
            setSubjects={setSubjects}
            facultyMappings={facultyMappings}
            setFacultyMappings={setFacultyMappings}
            classAdvisors={classAdvisors}
            setClassAdvisors={setClassAdvisors}
            transactions={transactions}
            setTransactions={setTransactions}
            internalMarks={internalMarks}
            setInternalMarks={setInternalMarks}
            showSuccess={showSuccess}
            showError={showError}
          />
        ) : (
          <StudentDashboard 
            user={user as Student} 
            submissions={submissions}
            facultyList={facultyList}
            departments={departments}
            gatePassRequests={gatePassRequests}
            onUpload={async (sub, file) => {
              try {
                const { submitStudentSubmission, uploadStudentFileToStorage } = await import('./services/supabaseApi');
                let finalSub = { ...sub };
                if (file) {
                   const publicUrl = await uploadStudentFileToStorage(file, sub.studentId);
                   finalSub.link = publicUrl;
                }
                await submitStudentSubmission(finalSub.studentId, finalSub);
                setSubmissions([...submissions, finalSub]);
                showSuccess('Submission uploaded successfully');
              } catch (err) {
                console.error(err);
                showError('Failed to upload submission');
              }
            }}
            onSendMessage={handleSendMessage}
            onSendGatePassRequest={handleSendGatePassRequest}
            studentSubjects={studentSubjects}
            hallTicketRequests={hallTicketRequests}
            setHallTicketRequests={setHallTicketRequests}
            internalMarks={internalMarks}
            subjects={subjects}
            showSuccess={showSuccess}
            showError={showError}
            setUser={setUser}
            setStudents={setStudents}
            myAttendanceHistory={myAttendanceHistory}
          />
        )}
      </motion.main>
    </div>
  );
}
