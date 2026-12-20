// ==========================================
// SAMPLE DATA
// Loaded the first time the portal opens, and again after
// System Settings > Reset to sample data.
//
// Passwords are stored as PBKDF2 hashes. The demo passwords are in README.md.
// Dates without a time are written YYYY-MM-DD.
// ==========================================

// Every account, whatever its role
const mockUsers = [
  {
    id: 'admin-1',
    role: 'admin',
    firstName: 'John',
    lastName: 'Administrator',
    email: 'admin@university.edu',
    active: true,
    passwordSalt: '99db17ba536e100964c669ceff9452b3',
    passwordHash: 'b6a250f2c5ae623f8728b7c18d353d4c0b7bfcc97910d7a4d664347dc36da98e',
    createdAt: '2024-01-01T00:00:00.000Z',
    updatedAt: '2024-01-01T00:00:00.000Z'
  },
  {
    id: 'teacher-1',
    role: 'teacher',
    firstName: 'Sarah',
    lastName: 'Johnson',
    email: 'sarah.johnson@university.edu',
    active: true,
    department: 'Computer Science',
    employeeId: 'T001',
    passwordSalt: '831b3c13fda036011391629c8542455d',
    passwordHash: '8c2421430118bd71b50d265b75f69ac98ae99154b318fd71d1629ccbb659d350',
    createdAt: '2024-01-15T00:00:00.000Z',
    updatedAt: '2024-01-15T00:00:00.000Z'
  },
  {
    id: 'teacher-2',
    role: 'teacher',
    firstName: 'Michael',
    lastName: 'Brown',
    email: 'michael.brown@university.edu',
    active: true,
    department: 'Mathematics',
    employeeId: 'T002',
    passwordSalt: '5b20e3966c149dde58489acba83d6706',
    passwordHash: '8ba81e0f3d7453a95d8e8e72fa43b40fa2413213cfe8660be8e264434e75aa60',
    createdAt: '2024-01-15T00:00:00.000Z',
    updatedAt: '2024-01-15T00:00:00.000Z'
  },
  {
    id: 'teacher-3',
    role: 'teacher',
    firstName: 'Emily',
    lastName: 'Davis',
    email: 'emily.davis@university.edu',
    active: true,
    department: 'Physics',
    employeeId: 'T003',
    passwordSalt: '23f07c3aedf0160026fbc9eab8e5609a',
    passwordHash: '775cee08c89668ae343c24803fae46930cc54cdbaa49a8e93bc16b0b17b2610f',
    createdAt: '2024-01-15T00:00:00.000Z',
    updatedAt: '2024-01-15T00:00:00.000Z'
  },
  {
    id: 'student-1',
    role: 'student',
    firstName: 'David',
    lastName: 'Wilson',
    email: 'david.wilson@student.edu',
    active: true,
    studentId: 'S2024001',
    enrollmentYear: 2024,
    program: 'Computer Science',
    passwordSalt: '4bf36b14805a641d0549e16a523bbf4d',
    passwordHash: '2f11db440ff06092848d85bef02d7adb6a977d7d63a7291f56b33c8e9a1a5884',
    createdAt: '2024-02-01T00:00:00.000Z',
    updatedAt: '2024-02-01T00:00:00.000Z'
  },
  {
    id: 'student-2',
    role: 'student',
    firstName: 'Emma',
    lastName: 'Garcia',
    email: 'emma.garcia@student.edu',
    active: true,
    studentId: 'S2024002',
    enrollmentYear: 2024,
    program: 'Computer Science',
    passwordSalt: '1b7b6785ea4dcea388da130142894041',
    passwordHash: '8ff70eb2e4b9dd4da7d1b66fccdb6548f1f0b93635c8e68a37c3c47573437b37',
    createdAt: '2024-02-01T00:00:00.000Z',
    updatedAt: '2024-02-01T00:00:00.000Z'
  },
  {
    id: 'student-3',
    role: 'student',
    firstName: 'James',
    lastName: 'Martinez',
    email: 'james.martinez@student.edu',
    active: true,
    studentId: 'S2024003',
    enrollmentYear: 2024,
    program: 'Mathematics',
    passwordSalt: '661b0b0f3720ab5e544ee98bd94a7496',
    passwordHash: 'e68c2d5b8f1e60664560d8f1be67bede5225fc3f9d5ac30e28d5152f1662cd94',
    createdAt: '2024-02-01T00:00:00.000Z',
    updatedAt: '2024-02-01T00:00:00.000Z'
  },
  {
    id: 'student-4',
    role: 'student',
    firstName: 'Olivia',
    lastName: 'Anderson',
    email: 'olivia.anderson@student.edu',
    active: true,
    studentId: 'S2024004',
    enrollmentYear: 2024,
    program: 'Computer Science',
    passwordSalt: '2fdefb1cfe19fbba1f484a12e9a189ab',
    passwordHash: '75221eda9f2ea18d73205b6a08b77cc96ad984b12b8bf53c1fc1f34a616916df',
    createdAt: '2024-02-01T00:00:00.000Z',
    updatedAt: '2024-02-01T00:00:00.000Z'
  },
  {
    id: 'student-5',
    role: 'student',
    firstName: 'William',
    lastName: 'Thomas',
    email: 'william.thomas@student.edu',
    active: true,
    studentId: 'S2024005',
    enrollmentYear: 2024,
    program: 'Physics',
    passwordSalt: '17822a1c818a4fe5747430a63a1319af',
    passwordHash: '3b7a6807b33ee097dd0e0227c245112239f6bfcb5e82aa06f1a543fba382acc5',
    createdAt: '2024-02-01T00:00:00.000Z',
    updatedAt: '2024-02-01T00:00:00.000Z'
  }
];

// Courses
const mockCourses = [
  {
    id: 'course-1',
    code: 'CS101',
    name: 'Introduction to Programming',
    description: 'Learn the fundamentals of programming using Python',
    credits: 3,
    teacherId: 'teacher-1',
    semester: 'Fall',
    academicYear: '2024-2025',
    createdAt: '2024-08-01T00:00:00.000Z'
  },
  {
    id: 'course-2',
    code: 'CS201',
    name: 'Data Structures and Algorithms',
    description: 'Advanced data structures and algorithm design',
    credits: 4,
    teacherId: 'teacher-1',
    semester: 'Fall',
    academicYear: '2024-2025',
    createdAt: '2024-08-01T00:00:00.000Z'
  },
  {
    id: 'course-3',
    code: 'MATH201',
    name: 'Linear Algebra',
    description: 'Vectors, matrices, and linear transformations',
    credits: 3,
    teacherId: 'teacher-2',
    semester: 'Fall',
    academicYear: '2024-2025',
    createdAt: '2024-08-01T00:00:00.000Z'
  },
  {
    id: 'course-4',
    code: 'PHY101',
    name: 'Physics I',
    description: 'Classical mechanics and thermodynamics',
    credits: 4,
    teacherId: 'teacher-3',
    semester: 'Fall',
    academicYear: '2024-2025',
    createdAt: '2024-08-01T00:00:00.000Z'
  },
  {
    id: 'course-5',
    code: 'CS301',
    name: 'Database Systems',
    description: 'Database design, SQL, and NoSQL databases',
    credits: 3,
    teacherId: 'teacher-1',
    semester: 'Spring',
    academicYear: '2024-2025',
    createdAt: '2024-08-01T00:00:00.000Z'
  }
];

// Enrolments. status is "active" or "dropped"
const mockEnrollments = [
  { id: 'enr-1', studentId: 'student-1', courseId: 'course-1', enrolledAt: '2024-08-15T00:00:00.000Z', status: 'active' },
  { id: 'enr-2', studentId: 'student-1', courseId: 'course-2', enrolledAt: '2024-08-15T00:00:00.000Z', status: 'active' },
  { id: 'enr-3', studentId: 'student-1', courseId: 'course-3', enrolledAt: '2024-08-15T00:00:00.000Z', status: 'active' },
  { id: 'enr-4', studentId: 'student-2', courseId: 'course-1', enrolledAt: '2024-08-15T00:00:00.000Z', status: 'active' },
  { id: 'enr-5', studentId: 'student-2', courseId: 'course-2', enrolledAt: '2024-08-15T00:00:00.000Z', status: 'active' },
  { id: 'enr-6', studentId: 'student-3', courseId: 'course-3', enrolledAt: '2024-08-15T00:00:00.000Z', status: 'active' },
  { id: 'enr-7', studentId: 'student-4', courseId: 'course-1', enrolledAt: '2024-08-15T00:00:00.000Z', status: 'active' },
  { id: 'enr-8', studentId: 'student-4', courseId: 'course-4', enrolledAt: '2024-08-15T00:00:00.000Z', status: 'active' },
  { id: 'enr-9', studentId: 'student-5', courseId: 'course-4', enrolledAt: '2024-08-15T00:00:00.000Z', status: 'active' }
];

// Assessments. weightage is a percentage of the course grade
const mockAssessments = [
  { id: 'assess-1', courseId: 'course-1', name: 'Assignment 1', type: 'assignment', maxMarks: 20, weightage: 10, date: '2024-09-15' },
  { id: 'assess-2', courseId: 'course-1', name: 'Midterm Exam', type: 'midterm', maxMarks: 50, weightage: 30, date: '2024-10-15' },
  { id: 'assess-3', courseId: 'course-1', name: 'Final Exam', type: 'final', maxMarks: 100, weightage: 50, date: '2024-12-10' },
  { id: 'assess-4', courseId: 'course-2', name: 'Quiz 1', type: 'quiz', maxMarks: 10, weightage: 10, date: '2024-09-20' },
  { id: 'assess-5', courseId: 'course-2', name: 'Midterm Exam', type: 'midterm', maxMarks: 50, weightage: 40, date: '2024-10-20' },
  { id: 'assess-6', courseId: 'course-3', name: 'Assignment 1', type: 'assignment', maxMarks: 25, weightage: 15, date: '2024-09-10' }
];

// Marks. A student with no entry is not graded yet
const mockResults = [
  { id: 'res-1', assessmentId: 'assess-1', studentId: 'student-1', marksObtained: 18, uploadedAt: '2024-09-20T00:00:00.000Z' },
  { id: 'res-2', assessmentId: 'assess-2', studentId: 'student-1', marksObtained: 42, uploadedAt: '2024-10-20T00:00:00.000Z' },
  { id: 'res-3', assessmentId: 'assess-3', studentId: 'student-1', marksObtained: 85, uploadedAt: '2024-12-15T00:00:00.000Z' },
  { id: 'res-4', assessmentId: 'assess-4', studentId: 'student-1', marksObtained: 9, uploadedAt: '2024-09-25T00:00:00.000Z' },
  { id: 'res-5', assessmentId: 'assess-5', studentId: 'student-1', marksObtained: 45, uploadedAt: '2024-10-25T00:00:00.000Z' },
  { id: 'res-6', assessmentId: 'assess-6', studentId: 'student-1', marksObtained: 22, uploadedAt: '2024-09-15T00:00:00.000Z' },
  { id: 'res-7', assessmentId: 'assess-1', studentId: 'student-2', marksObtained: 19, uploadedAt: '2024-09-20T00:00:00.000Z' },
  { id: 'res-8', assessmentId: 'assess-1', studentId: 'student-4', marksObtained: 17, uploadedAt: '2024-09-20T00:00:00.000Z' }
];

// Attendance. status is "present", "late" or "absent"
const mockAttendance = [
  { id: 'att-1', courseId: 'course-1', studentId: 'student-1', date: '2024-09-01', status: 'present' },
  { id: 'att-2', courseId: 'course-1', studentId: 'student-1', date: '2024-09-03', status: 'present' },
  { id: 'att-3', courseId: 'course-1', studentId: 'student-1', date: '2024-09-05', status: 'present' },
  { id: 'att-4', courseId: 'course-1', studentId: 'student-1', date: '2024-09-08', status: 'absent' },
  { id: 'att-5', courseId: 'course-1', studentId: 'student-1', date: '2024-09-10', status: 'present' },
  { id: 'att-6', courseId: 'course-1', studentId: 'student-1', date: '2024-09-12', status: 'late' },
  { id: 'att-7', courseId: 'course-1', studentId: 'student-1', date: '2024-09-15', status: 'present' },
  { id: 'att-8', courseId: 'course-1', studentId: 'student-1', date: '2024-09-17', status: 'present' },
  { id: 'att-9', courseId: 'course-1', studentId: 'student-2', date: '2024-09-01', status: 'present' },
  { id: 'att-10', courseId: 'course-1', studentId: 'student-2', date: '2024-09-03', status: 'present' },
  { id: 'att-11', courseId: 'course-1', studentId: 'student-2', date: '2024-09-05', status: 'absent' },
  { id: 'att-12', courseId: 'course-1', studentId: 'student-2', date: '2024-09-08', status: 'present' },
  { id: 'att-13', courseId: 'course-2', studentId: 'student-1', date: '2024-09-02', status: 'present' },
  { id: 'att-14', courseId: 'course-2', studentId: 'student-1', date: '2024-09-04', status: 'present' },
  { id: 'att-15', courseId: 'course-2', studentId: 'student-1', date: '2024-09-06', status: 'present' },
  { id: 'att-16', courseId: 'course-2', studentId: 'student-1', date: '2024-09-09', status: 'present' },
  { id: 'att-17', courseId: 'course-2', studentId: 'student-1', date: '2024-09-11', status: 'absent' },
  { id: 'att-18', courseId: 'course-3', studentId: 'student-1', date: '2024-09-01', status: 'present' },
  { id: 'att-19', courseId: 'course-3', studentId: 'student-1', date: '2024-09-03', status: 'present' },
  { id: 'att-20', courseId: 'course-3', studentId: 'student-1', date: '2024-09-05', status: 'present' }
];

// System settings
const mockSettings = {
  siteName: 'University Student Portal',
  academicYear: '2024-2025',
  currentSemester: 'Fall',
  minimumAttendance: 75,
  passingGrade: 40,
  attendanceAlerts: true,
  gradeNotifications: true
};
