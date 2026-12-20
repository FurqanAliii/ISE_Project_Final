// ==========================================
// INPUT VALIDATION
// Each validate... function returns { fieldName: message }.
// An empty object means the input is fine.
// ==========================================

/** Thrown when input is refused. `errors` maps field names to messages. */
class ValidationError extends Error {
    constructor(errors) {
        super(Object.values(errors)[0] || 'Please check the form.');
        this.name = 'ValidationError';
        this.errors = errors;
    }
}

function assertValid(errors) {
    if (Object.keys(errors).length) throw new ValidationError(errors);
}

function isValidEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email || '');
}

/** Example: S2024001 */
function isValidStudentId(studentId) {
    return /^S\d{7}$/.test(studentId || '');
}

/** Example: T001 */
function isValidEmployeeId(employeeId) {
    return /^T\d{3,6}$/.test(employeeId || '');
}

/** Example: 2024-2025. The second year must follow the first. */
function isValidAcademicYear(text) {
    const match = /^(\d{4})-(\d{4})$/.exec(text || '');
    return Boolean(match) && Number(match[2]) === Number(match[1]) + 1;
}

/** @returns {string} A message, or '' when the password is acceptable */
function checkPassword(password) {
    if (!password || password.length < 8) return 'Use at least 8 characters.';
    if (!/[a-z]/i.test(password) || !/\d/.test(password)) return 'Use at least one letter and one number.';
    return '';
}

/**
 * Check one mark. A blank mark is allowed and means "not graded yet".
 * @returns {string} A message, or '' when the mark is acceptable
 */
function checkMarks(value, maxMarks) {
    if (value === '' || value === null || value === undefined) return '';
    const marks = Number(value);
    if (!Number.isFinite(marks)) return 'Marks must be a number.';
    if (marks < 0) return 'Marks cannot be negative.';
    if (marks > maxMarks) return `Marks cannot be more than ${maxMarks}.`;
    return '';
}

/**
 * @param {Object} fields - Values from the user form
 * @param {Object} data - Portal data, used to find duplicates
 * @param {Object|null} existing - The user being edited, or null for a new one
 */
function validateUser(fields, data, existing) {
    const errors = {};
    const others = data.users.filter(u => !existing || u.id !== existing.id);

    if (!fields.firstName) errors.firstName = 'Enter a first name.';
    if (!fields.lastName) errors.lastName = 'Enter a last name.';

    if (!isValidEmail(fields.email)) errors.email = 'Enter a valid email address.';
    else if (others.some(u => u.email.toLowerCase() === fields.email.toLowerCase())) {
        errors.email = 'Another account already uses this email.';
    }

    if (!existing || fields.password) {
        const problem = checkPassword(fields.password);
        if (problem) errors.password = problem;
    }

    if (!['admin', 'teacher', 'student'].includes(fields.role)) errors.role = 'Choose a role.';

    if (fields.role === 'teacher') {
        if (!fields.department) errors.department = 'Enter a department.';
        if (!isValidEmployeeId(fields.employeeId)) errors.employeeId = 'Use T and at least 3 digits, like T001.';
        else if (others.some(u => u.employeeId === fields.employeeId)) errors.employeeId = 'Another teacher already has this ID.';
    }

    if (fields.role === 'student') {
        const year = Number(fields.enrollmentYear);
        if (!fields.program) errors.program = 'Enter a program.';
        if (!isValidStudentId(fields.studentId)) errors.studentId = 'Use S and 7 digits, like S2024001.';
        else if (others.some(u => u.studentId === fields.studentId)) errors.studentId = 'Another student already has this ID.';
        if (!Number.isInteger(year) || year < 1990 || year > new Date().getFullYear() + 1) {
            errors.enrollmentYear = 'Enter a valid year.';
        }
    }
    return errors;
}

function validateCourse(fields, data, existing) {
    const errors = {};
    const credits = Number(fields.credits);

    if (!/^[A-Z]{2,6}\d{3,4}[A-Z]?$/.test(fields.code)) errors.code = 'Use letters and 3 digits, like CS101.';
    if (!fields.name) errors.name = 'Enter a course name.';
    if (!fields.description) errors.description = 'Enter a short description.';
    if (!Number.isInteger(credits) || credits < 1 || credits > 6) errors.credits = 'Credits must be from 1 to 6.';
    if (!data.users.some(u => u.id === fields.teacherId && u.role === 'teacher')) errors.teacherId = 'Choose a teacher.';
    if (!SEMESTERS.includes(fields.semester)) errors.semester = 'Choose a semester.';
    if (!isValidAcademicYear(fields.academicYear)) errors.academicYear = 'Use two years in a row, like 2024-2025.';

    const duplicate = data.courses.some(c => c.id !== (existing && existing.id) &&
        c.code === fields.code && c.semester === fields.semester && c.academicYear === fields.academicYear);
    if (!errors.code && duplicate) errors.code = 'This course already exists in that semester.';
    return errors;
}

function validateAssessment(fields, data, existing) {
    const errors = {};
    const maxMarks = Number(fields.maxMarks);
    const weightage = Number(fields.weightage);

    if (!fields.name) errors.name = 'Enter a name.';
    if (!ASSESSMENT_TYPES[fields.type]) errors.type = 'Choose a type.';
    if (!Number.isInteger(maxMarks) || maxMarks < 1 || maxMarks > 1000) errors.maxMarks = 'Use a whole number from 1 to 1000.';
    if (!isISODate(fields.date)) errors.date = 'Choose a date.';

    const used = getUsedWeightage(fields.courseId, data, existing && existing.id);
    if (!Number.isInteger(weightage) || weightage < 1) errors.weightage = 'Use a whole number of 1 or more.';
    else if (used + weightage > 100) errors.weightage = `Only ${100 - used}% is left for this course.`;

    if (existing && !errors.maxMarks) {
        const highest = Math.max(0, ...data.results.filter(r => r.assessmentId === existing.id).map(r => r.marksObtained));
        if (maxMarks < highest) errors.maxMarks = `A student already has ${highest} marks.`;
    }
    return errors;
}

function validateSettings(fields) {
    const errors = {};
    const isPercent = value => value !== '' && Number.isInteger(Number(value)) && value >= 0 && value <= 100;
    if ('siteName' in fields && !fields.siteName) errors.siteName = 'Enter a site name.';
    if ('academicYear' in fields && !isValidAcademicYear(fields.academicYear)) errors.academicYear = 'Use two years in a row, like 2024-2025.';
    if ('currentSemester' in fields && !SEMESTERS.includes(fields.currentSemester)) errors.currentSemester = 'Choose a semester.';
    if ('minimumAttendance' in fields && !isPercent(fields.minimumAttendance)) errors.minimumAttendance = 'Use a whole number from 0 to 100.';
    if ('passingGrade' in fields && !isPercent(fields.passingGrade)) errors.passingGrade = 'Use a whole number from 0 to 100.';
    return errors;
}
