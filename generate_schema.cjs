const fs = require('fs');

const firstNames = ['Aarav', 'Vihaan', 'Vivaan', 'Ananya', 'Diya', 'Advik', 'Kabir', 'Anaya', 'Aarush', 'Ojas', 'Priya', 'Neha', 'Amit', 'Rahul', 'Sneha', 'Pooja', 'Vikram', 'Ramesh', 'Suresh', 'Kavita', 'Sanjay', 'Arun', 'Ravi', 'Manoj', 'Deepa', 'Meera', 'Ritu', 'Karan', 'Tarun', 'Nitin', 'Sunil', 'Anil', 'Gaurav', 'Vinay', 'Ashish', 'Prakash', 'Mahesh', 'Rajesh', 'Sita', 'Gita', 'Harish', 'Naveen'];
const lastNames = ['Sharma', 'Verma', 'Gupta', 'Singh', 'Kumar', 'Patel', 'Reddy', 'Rao', 'Das', 'Joshi', 'Chawla', 'Nair', 'Pillai', 'Yadav', 'Mishra', 'Pandey', 'Chauhan', 'Thakur', 'Bhat', 'Bose', 'Iyer', 'Menon', 'Dubey', 'Tiwari', 'Ahluwalia', 'Chopra', 'Malhotra', 'Mehta', 'Kaur', 'Soni', 'Jain', 'Garg', 'Agarwal'];

const getRandomName = () => `${firstNames[Math.floor(Math.random() * firstNames.length)]} ${lastNames[Math.floor(Math.random() * lastNames.length)]}`;
const getRandomInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
const getRandomFloat = (min, max) => (Math.random() * (max - min) + min).toFixed(2);
const randomUUID = () => 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
    var r = Math.random() * 16 | 0, v = c == 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
});

const departments = [
    { code: 'cs', name: 'Computer Science', est: 2000 },
    { code: 'mech', name: 'Mechanical Engineering', est: 2002 },
    { code: 'eee', name: 'Electrical Engineering', est: 2005 },
    { code: 'ce', name: 'Civil Engineering', est: 2004 },
    { code: 'ece', name: 'Electronics and Communication', est: 2001 },
    { code: 'it', name: 'Information Technology', est: 2006 },
    { code: 'ai', name: 'Artificial Intelligence and Data Science', est: 2020 },
    { code: 'cy', name: 'Cyber Security', est: 2021 },
    { code: 'bt', name: 'Biotechnology', est: 2008 },
    { code: 'bba', name: 'Business Administration', est: 2010 }
];

departments.forEach(d => d.id = randomUUID());

let sql = `-- Supabase Complete University Schema
-- Generated Automatically

-- ==========================================
-- WIPE EXISTING SCHEMA TO AVOID CONFLICTS
-- ==========================================
DROP SCHEMA public CASCADE;
CREATE SCHEMA public;

-- Restore Supabase default permissions
GRANT USAGE ON SCHEMA public TO postgres, anon, authenticated, service_role;
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO postgres, anon, authenticated, service_role;
GRANT ALL PRIVILEGES ON ALL ROUTINES IN SCHEMA public TO postgres, anon, authenticated, service_role;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO postgres, anon, authenticated, service_role;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT ALL ON TABLES TO postgres, anon, authenticated, service_role;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT ALL ON ROUTINES TO postgres, anon, authenticated, service_role;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT ALL ON SEQUENCES TO postgres, anon, authenticated, service_role;

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ==========================================
-- 1. AUTH TABLES
-- ==========================================
CREATE TABLE faculty_auth (
    user_id VARCHAR(50) PRIMARY KEY,
    faculty_id VARCHAR(50) UNIQUE NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(50) CHECK (role IN ('HOD', 'FACULTY')),
    status VARCHAR(20) DEFAULT 'ACTIVE',
    must_change_password BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    last_login TIMESTAMP WITH TIME ZONE,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);
COMMENT ON TABLE faculty_auth IS 'Authentication details for faculty members using user_id';

CREATE TABLE student_auth (
    user_id VARCHAR(50) PRIMARY KEY,
    student_reg_no VARCHAR(50) UNIQUE NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    status VARCHAR(20) DEFAULT 'ACTIVE',
    must_change_password BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    last_login TIMESTAMP WITH TIME ZONE,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);
COMMENT ON TABLE student_auth IS 'Authentication details for students using user_id (reg_no)';

-- ==========================================
-- 2. CORE DEPARTMENT STRUCTURE
-- ==========================================
CREATE TABLE departments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    department_name VARCHAR(255) UNIQUE NOT NULL,
    department_code VARCHAR(20) UNIQUE NOT NULL,
    establishment_year INT CHECK (establishment_year > 1900),
    hod_id VARCHAR(50) REFERENCES faculty_auth(user_id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);
COMMENT ON TABLE departments IS 'Core departments table linking to HOD in faculty_auth';

-- Insert Departments
INSERT INTO departments (id, department_name, department_code, establishment_year) VALUES
${departments.map(d => `('${d.id}', '${d.name}', '${d.code.toUpperCase()}', ${d.est})`).join(',\n')};

-- ==========================================
-- 3. DEPARTMENT-WISE FACULTY TABLES & DATA
-- ==========================================
`;

let facultyDataSQL = ``;
let allFacultyIds = [];
let deptFacultyMap = {};

departments.forEach(dept => {
    sql += `
CREATE TABLE ${dept.code}_faculty (
    user_id VARCHAR(50) PRIMARY KEY REFERENCES faculty_auth(user_id) ON DELETE CASCADE,
    full_name VARCHAR(255) NOT NULL,
    designation VARCHAR(100) NOT NULL,
    qualification VARCHAR(255) NOT NULL,
    specialization VARCHAR(255),
    experience_years INT CHECK (experience_years >= 0),
    contact_number VARCHAR(20),
    email VARCHAR(255) UNIQUE NOT NULL,
    joining_date DATE NOT NULL,
    salary DECIMAL(10,2) CHECK (salary > 0),
    address TEXT,
    is_hod BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_${dept.code}_faculty_email ON ${dept.code}_faculty(email);
`;

    deptFacultyMap[dept.code] = [];
    for (let i = 0; i < 10; i++) {
        let isHod = i === 0;
        let name = getRandomName();
        // user_id e.g. apatel.cs.0
        let userId = (name.split(' ')[0][0] + name.split(' ')[1] + '.' + dept.code + '.' + i).toLowerCase();
        let facultyId = 'EMP' + new Date().getFullYear() + dept.code.toUpperCase() + i.toString().padStart(3, '0');

        allFacultyIds.push(userId);
        deptFacultyMap[dept.code].push(userId);

        let email = userId + '@university.edu';
        let role = isHod ? 'HOD' : 'FACULTY';
        let designation = isHod ? 'Professor & HOD' : (i < 3 ? 'Professor' : (i < 6 ? 'Associate Professor' : 'Assistant Professor'));

        facultyDataSQL += `
INSERT INTO faculty_auth (user_id, faculty_id, email, password_hash, role, must_change_password) 
VALUES ('${userId}', '${facultyId}', '${email}', '123', '${role}', TRUE);

INSERT INTO ${dept.code}_faculty (user_id, full_name, designation, qualification, specialization, experience_years, contact_number, email, joining_date, salary, address, is_hod)
VALUES ('${userId}', '${name}', '${designation}', 'Ph.D', 'Core Subject', ${getRandomInt(2, 20)}, '9${getRandomInt(100000000, 999999999)}', '${email}', '2015-06-01', ${getRandomInt(50000, 150000)}, '123 University Campus', ${isHod});
`;
        if (isHod) {
            facultyDataSQL += `UPDATE departments SET hod_id = '${userId}' WHERE id = '${dept.id}';\n`;
        }
    }
});

sql += facultyDataSQL;

sql += `
-- ==========================================
-- 4. DEPARTMENT-WISE STUDENT TABLES & DATA
-- ==========================================
`;

let studentDataSQL = ``;
let allStudentIds = [];

departments.forEach(dept => {
    sql += `
CREATE TABLE ${dept.code}_students (
    user_id VARCHAR(50) PRIMARY KEY REFERENCES student_auth(user_id) ON DELETE CASCADE,
    student_reg_no VARCHAR(50) UNIQUE NOT NULL,
    full_name VARCHAR(255) NOT NULL,
    dob DATE NOT NULL,
    gender VARCHAR(20),
    blood_group VARCHAR(10),
    father_name VARCHAR(255),
    mother_name VARCHAR(255),
    guardian_contact VARCHAR(20),
    student_email VARCHAR(255) UNIQUE NOT NULL,
    permanent_address TEXT,
    current_address TEXT,
    admission_date DATE NOT NULL,
    current_year INT CHECK (current_year BETWEEN 1 AND 4),
    semester INT CHECK (semester BETWEEN 1 AND 8),
    section VARCHAR(10),
    department_id UUID REFERENCES departments(id),
    cgpa DECIMAL(4,2) CHECK (cgpa >= 0 AND cgpa <= 10),
    attendance_percentage DECIMAL(5,2) CHECK (attendance_percentage >= 0 AND attendance_percentage <= 100),
    fee_status VARCHAR(50) DEFAULT 'PAID',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_${dept.code}_students_email ON ${dept.code}_students(student_email);
CREATE INDEX idx_${dept.code}_students_dept ON ${dept.code}_students(department_id);
`;

    for (let i = 1; i <= 10; i++) {
        let regNo = 'ENR' + new Date().getFullYear() + dept.code.toUpperCase() + i.toString().padStart(3, '0');
        let userId = regNo; // user_id is the regNo for students
        allStudentIds.push({ userId: userId, dept: dept });
        let name = getRandomName();
        let email = userId.toLowerCase() + '@student.university.edu';

        studentDataSQL += `
INSERT INTO student_auth (user_id, student_reg_no, email, password_hash, must_change_password) 
VALUES ('${userId}', '${regNo}', '${email}', '123', TRUE);

INSERT INTO ${dept.code}_students (user_id, student_reg_no, full_name, dob, gender, blood_group, father_name, mother_name, guardian_contact, student_email, permanent_address, current_address, admission_date, current_year, semester, section, department_id, cgpa, attendance_percentage)
VALUES ('${userId}', '${regNo}', '${name}', '2002-05-15', 'Any', 'O+', '${getRandomName()}', '${getRandomName()}', '9${getRandomInt(100000000, 999999999)}', '${email}', 'City Address', 'Hostel A', '2020-08-01', 3, 5, 'A', '${dept.id}', ${getRandomFloat(6, 9.9)}, ${getRandomFloat(60, 99)});
`;
    }
});

sql += studentDataSQL;

sql += `
-- ==========================================
-- 5. ADDITIONAL REQUIRED TABLES
-- ==========================================

CREATE TABLE courses (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    course_code VARCHAR(20) UNIQUE NOT NULL,
    course_name VARCHAR(255) NOT NULL,
    department_id UUID REFERENCES departments(id) ON DELETE CASCADE,
    credits INT CHECK (credits > 0),
    semester INT CHECK (semester BETWEEN 1 AND 8),
    faculty_id VARCHAR(50) REFERENCES faculty_auth(user_id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE timetable (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    course_id UUID REFERENCES courses(id) ON DELETE CASCADE,
    day_of_week VARCHAR(20) CHECK (day_of_week IN ('Monday','Tuesday','Wednesday','Thursday','Friday','Saturday')),
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    faculty_id VARCHAR(50) REFERENCES faculty_auth(user_id) ON DELETE CASCADE,
    section VARCHAR(10) NOT NULL,
    room_number VARCHAR(50),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE attendance (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    student_id VARCHAR(50) REFERENCES student_auth(user_id) ON DELETE CASCADE,
    course_id UUID REFERENCES courses(id) ON DELETE CASCADE,
    date DATE NOT NULL,
    status VARCHAR(20) CHECK (status IN ('PRESENT', 'ABSENT', 'LATE', 'EXCUSED')),
    marked_by VARCHAR(50) REFERENCES faculty_auth(user_id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_attendance_student ON attendance(student_id);
CREATE INDEX idx_attendance_course ON attendance(course_id);

CREATE TABLE exams (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    exam_type VARCHAR(100) NOT NULL,
    course_id UUID REFERENCES courses(id) ON DELETE CASCADE,
    date DATE NOT NULL,
    maximum_marks INT CHECK (maximum_marks > 0),
    created_by VARCHAR(50) REFERENCES faculty_auth(user_id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE results (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    student_id VARCHAR(50) REFERENCES student_auth(user_id) ON DELETE CASCADE,
    exam_id UUID REFERENCES exams(id) ON DELETE CASCADE,
    marks_obtained DECIMAL(5,2) CHECK (marks_obtained >= 0),
    grade VARCHAR(5),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_results_student ON results(student_id);

CREATE TABLE notifications (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    title VARCHAR(255) NOT NULL,
    message TEXT NOT NULL,
    target_audience VARCHAR(50) CHECK (target_audience IN ('ALL', 'FACULTY', 'STUDENTS', 'DEPARTMENT')),
    department_id UUID REFERENCES departments(id) ON DELETE CASCADE,
    created_by VARCHAR(50) REFERENCES faculty_auth(user_id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE leave_applications (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    applicant_type VARCHAR(20) CHECK (applicant_type IN ('STUDENT', 'FACULTY')),
    student_id VARCHAR(50) REFERENCES student_auth(user_id) ON DELETE CASCADE,
    faculty_id VARCHAR(50) REFERENCES faculty_auth(user_id) ON DELETE CASCADE,
    reason TEXT NOT NULL,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    approval_status VARCHAR(20) DEFAULT 'PENDING' CHECK (approval_status IN ('PENDING', 'APPROVED', 'REJECTED')),
    approved_by VARCHAR(50) REFERENCES faculty_auth(user_id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_applicant_id CHECK (
        (applicant_type = 'STUDENT' AND student_id IS NOT NULL AND faculty_id IS NULL) OR 
        (applicant_type = 'FACULTY' AND faculty_id IS NOT NULL AND student_id IS NULL)
    )
);

-- ==========================================
-- 6. TRIGGERS AND FUNCTIONS
-- ==========================================

CREATE OR REPLACE FUNCTION update_department_hod()
RETURNS TRIGGER AS $$
BEGIN
    NULL;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

`;

departments.forEach(dept => {
    sql += `
CREATE OR REPLACE FUNCTION sync_hod_${dept.code}()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.is_hod = TRUE AND (OLD.is_hod IS DISTINCT FROM NEW.is_hod) THEN
        UPDATE departments SET hod_id = NEW.user_id WHERE id = '${dept.id}';
        UPDATE ${dept.code}_faculty SET is_hod = FALSE WHERE user_id != NEW.user_id;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_sync_hod_${dept.code}
AFTER UPDATE ON ${dept.code}_faculty
FOR EACH ROW
WHEN (NEW.is_hod = TRUE)
EXECUTE FUNCTION sync_hod_${dept.code}();
`;
});

sql += `
-- ==========================================
-- 7. ADDITIONAL REQUIRED TABLES (For App.tsx)
-- ==========================================

CREATE TABLE principal (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    username VARCHAR(50) UNIQUE NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    name VARCHAR(255) NOT NULL,
    role VARCHAR(50) DEFAULT 'PRINCIPAL'
);

INSERT INTO principal (username, email, password_hash, name) 
VALUES ('admin', 'admin@university.edu', '123', 'Dr. Admin Principal');

CREATE TABLE subjects (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(255),
    code VARCHAR(50),
    department VARCHAR(50),
    semester VARCHAR(50)
);

CREATE TABLE faculty_class_mappings (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    faculty_id VARCHAR(50),
    subject_id UUID,
    department VARCHAR(50),
    college_class VARCHAR(50),
    section VARCHAR(10)
);

CREATE TABLE student_subjects (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    student_id VARCHAR(50),
    subject_id UUID,
    is_arrear BOOLEAN DEFAULT FALSE,
    no_due_status VARCHAR(50) DEFAULT 'Pending'
);

CREATE TABLE gate_pass_requests (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    student_id VARCHAR(50),
    student_name VARCHAR(255),
    type VARCHAR(50),
    reason TEXT,
    date DATE,
    status VARCHAR(50) DEFAULT 'Pending',
    hod_approval VARCHAR(50) DEFAULT 'Pending',
    warden_approval VARCHAR(50) DEFAULT 'Pending',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    department VARCHAR(50),
    college_class VARCHAR(50),
    section VARCHAR(10)
);

CREATE TABLE fee_details (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    student_id VARCHAR(50),
    description VARCHAR(255),
    amount DECIMAL(10,2),
    status VARCHAR(50) DEFAULT 'Pending',
    date DATE
);

-- ==========================================
-- 8. COMPATIBILITY VIEWS FOR APP.TSX
-- ==========================================
`;

// Create a view for all faculty
let facultyViewSelects = departments.map(dept => 
    `SELECT user_id as id, user_id as username, full_name as name, email, designation as faculty_role, is_hod FROM ${dept.code}_faculty`
).join('\nUNION ALL\n');

sql += `
CREATE OR REPLACE VIEW faculty AS
${facultyViewSelects};
`;

// Create a view for all students
let studentViewSelects = departments.map(dept => 
    `SELECT user_id as id, student_reg_no as reg_no, full_name as name, student_email as email, dob::text as dob, cgpa as performance_score, attendance_percentage as attendance FROM ${dept.code}_students`
).join('\nUNION ALL\n');

sql += `
CREATE OR REPLACE VIEW students AS
${studentViewSelects};
`;

sql += `
-- ==========================================
-- 9. ADDITIONAL DUMMY DATA FOR OTHER TABLES
-- ==========================================
`;

departments.forEach(dept => {
    let facultyId = deptFacultyMap[dept.code][1];
    let courseId = randomUUID();
    let examId = randomUUID();
    let stuId = allStudentIds.find(s => s.dept.code === dept.code).userId;
    sql += `
INSERT INTO courses (id, course_code, course_name, department_id, credits, semester, faculty_id)
VALUES ('${courseId}', '${dept.code.toUpperCase()}101', 'Intro to ${dept.name}', '${dept.id}', 4, 1, '${facultyId}');

INSERT INTO exams (id, exam_type, course_id, date, maximum_marks, created_by)
VALUES ('${examId}', 'Mid Semester', '${courseId}', '2023-10-15', 100, '${facultyId}');

INSERT INTO results (student_id, exam_id, marks_obtained, grade)
VALUES ('${stuId}', '${examId}', 85, 'A');

INSERT INTO notifications (title, message, target_audience, department_id, created_by)
VALUES ('Welcome to ${dept.name}', 'Classes start next week.', 'DEPARTMENT', '${dept.id}', '${facultyId}');
`;
});

fs.writeFileSync('database_schema.sql', sql);
console.log('Schema generated successfully as database_schema.sql');
