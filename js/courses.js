// ==========================================
// COURSES AND ENROLMENT
// ==========================================

const SEMESTERS = ['Fall', 'Spring', 'Summer'];

/** semesterLabel('Spring', '2024-2025') -> "Spring 2025" */
function semesterLabel(semester, academicYear) {
    const [first, second] = String(academicYear).split('-');
    return `${semester} ${semester === 'Fall' ? first : second}`;
}

const courseTitle = course => `${course.code} - ${course.name}`;

function getTeacherCourses(teacherId, data) {
    return data.courses.filter(c => c.teacherId === teacherId);
}

/** Courses a student is enrolled in now. Dropped courses are left out. */
function getStudentCourses(studentId, data) {
    const ids = data.enrollments
        .filter(e => e.studentId === studentId && e.status === 'active')
        .map(e => e.courseId);
    return data.courses.filter(c => ids.includes(c.id));
}

/** Students enrolled in a course now, sorted by name. */
function getCourseStudents(courseId, data) {
    const ids = data.enrollments
        .filter(e => e.courseId === courseId && e.status === 'active')
        .map(e => e.studentId);
    return data.users
        .filter(u => u.role === 'student' && ids.includes(u.id))
        .sort((a, b) => fullName(a).localeCompare(fullName(b)));
}

/** Create a course, or update one when courseId is given. */
function saveCourse(fields, courseId) {
    const data = loadMockData();
    const existing = courseId ? data.courses.find(c => c.id === courseId) : null;
    if (courseId && !existing) throw new Error('This course no longer exists.');
    assertValid(validateCourse(fields, data, existing));

    const course = existing || { id: generateId('course'), createdAt: new Date().toISOString() };
    ['code', 'name', 'description', 'teacherId', 'semester', 'academicYear'].forEach(name => { course[name] = fields[name]; });
    course.credits = Number(fields.credits);

    if (!existing) data.courses.push(course);
    logActivity(data, `${existing ? 'Updated' : 'Added'} course ${course.code}`);
    saveMockData(data);
    return course;
}

/** Describe what deleting a course also removes. */
function describeCourseDeletion(courseId, data) {
    const assessmentIds = data.assessments.filter(a => a.courseId === courseId).map(a => a.id);
    return `This also deletes ${plural(data.enrollments.filter(e => e.courseId === courseId).length, 'enrolment')}, ` +
        `${plural(assessmentIds.length, 'assessment')}, ` +
        `${plural(data.results.filter(r => assessmentIds.includes(r.assessmentId)).length, 'mark')} and ` +
        `${plural(data.attendance.filter(a => a.courseId === courseId).length, 'attendance record')}.`;
}

/** Delete a course together with everything that belongs to it. */
function deleteCourse(courseId) {
    const data = loadMockData();
    const course = data.courses.find(c => c.id === courseId);
    if (!course) throw new Error('This course no longer exists.');

    const assessmentIds = data.assessments.filter(a => a.courseId === courseId).map(a => a.id);
    data.courses = data.courses.filter(c => c.id !== courseId);
    data.enrollments = data.enrollments.filter(e => e.courseId !== courseId);
    data.assessments = data.assessments.filter(a => a.courseId !== courseId);
    data.results = data.results.filter(r => !assessmentIds.includes(r.assessmentId));
    data.attendance = data.attendance.filter(a => a.courseId !== courseId);
    logActivity(data, `Deleted course ${course.code}`);
    saveMockData(data);
}

/**
 * Set exactly which students are enrolled in a course.
 * Students who leave are marked "dropped". Their marks and attendance are
 * kept, and come back if they are enrolled again.
 * @returns {{added: number, dropped: number}}
 */
function setCourseStudents(courseId, studentIds) {
    const data = loadMockData();
    const course = data.courses.find(c => c.id === courseId);
    if (!course) throw new Error('This course no longer exists.');

    const wanted = new Set(studentIds);
    let added = 0;
    let dropped = 0;

    getUsersByRole('student', data).forEach(student => {
        const enrollment = data.enrollments.find(e => e.courseId === courseId && e.studentId === student.id);
        const isActive = Boolean(enrollment) && enrollment.status === 'active';
        if (wanted.has(student.id) && !isActive) {
            added++;
            if (enrollment) enrollment.status = 'active';
            else data.enrollments.push({
                id: generateId('enr'), studentId: student.id, courseId,
                enrolledAt: new Date().toISOString(), status: 'active'
            });
        } else if (!wanted.has(student.id) && isActive) {
            dropped++;
            enrollment.status = 'dropped';
        }
    });

    if (added || dropped) {
        logActivity(data, `Changed ${course.code} enrolment: ${added} added, ${dropped} dropped`);
        saveMockData(data);
    }
    return { added, dropped };
}

/** Stop a teacher from changing a course that is not theirs. */
function assertTeaches(course, data) {
    const user = getCurrentUser(data);
    if (!course || !user || course.teacherId !== user.id) {
        throw new Error('You can only change courses that you teach.');
    }
}
