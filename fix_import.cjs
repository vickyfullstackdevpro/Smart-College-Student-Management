const fs = require('fs');
let content = fs.readFileSync('App.tsx', 'utf8');
content = content.replace(
  "import { supabase } from './supabase';",
  "import { supabase } from './supabase';\nimport { loginUser, addStudentToDB, addFacultyToDB, updateStudentProfile, updateRequestStatus, upsertStudentSubjectNoDue, fetchHallTicketRequests, createHallTicketRequest, updateHallTicketRequestStatus, updateFacultyTimetable, updateSaturdayMapping, submitRegistrationRequest, fetchPendingRegistrations, addStudentRequestToDB } from './services/supabaseApi';"
);
fs.writeFileSync('App.tsx', content);
