// ==========================================
// ATTENDANCE
// One rule for the whole portal: "late" counts as attended.
// ==========================================

const ATTENDANCE_STATUSES = ['present', 'late', 'absent'];

/**
 * Count a list of attendance records.
 * @returns {{total, present, late, absent, percentage}} percentage is null when there are no records
 */
function summarizeAttendance(records) {
    const count = status => records.filter(r => r.status === status).length;
    const summary = { total: records.length, present: count('present'), late: count('late'), absent: count('absent') };
    summary.percentage = summary.total
        ? Math.round(((summary.present + summary.late) / summary.total) * 100)
        : null;
    return summary;
}

/** A student's records in the courses they are enrolled in now. */
function getStudentAttendance(studentId, data) {
    const courseIds = getStudentCourses(studentId, data).map(c => c.id);
    return data.attendance.filter(a => a.studentId === studentId && courseIds.includes(a.courseId));
}

function getCourseAttendance(studentId, courseId, data) {
    return summarizeAttendance(data.attendance.filter(a => a.studentId === studentId && a.courseId === courseId));
}

/**
 * Attendance for whole classes: every record of every enrolled student.
 * The teacher dashboard and the reports both use this.
 */
function getClassAttendance(courses, data) {
    return summarizeAttendance(courses.flatMap(course => {
        const studentIds = getCourseStudents(course.id, data).map(s => s.id);
        return data.attendance.filter(a => a.courseId === course.id && studentIds.includes(a.studentId));
    }));
}

function isBelowMinimum(percentage, data) {
    return percentage !== null && percentage < data.settings.minimumAttendance;
}

/**
 * Tell a student where they stand against the minimum.
 * @returns {string} e.g. "You can miss 2 more classes and stay at 75%."
 */
function getAttendanceAdvice(summary, minimum) {
    if (!summary.total) return 'No classes recorded yet.';
    if (minimum === 0) return 'There is no minimum attendance.';
    const attended = summary.present + summary.late;
    const percent = (a, t) => Math.round((a / t) * 100);

    if (summary.percentage < minimum) {
        for (let extra = 1; extra <= 200; extra++) {
            if (percent(attended + extra, summary.total + extra) >= minimum) {
                return `Attend the next ${plural(extra, 'class', 'classes')} to reach ${minimum}%.`;
            }
        }
        return `${minimum}% is no longer possible.`;
    }
    let spare = 0;
    while (spare < 200 && percent(attended, summary.total + spare + 1) >= minimum) spare++;
    return spare
        ? `You can miss ${plural(spare, 'more class', 'more classes')} and stay at ${minimum}%.`
        : `Missing the next class would put you below ${minimum}%.`;
}

/** Saved statuses for one class: { studentId: status } */
function getSessionAttendance(courseId, date, data) {
    const map = {};
    data.attendance
        .filter(a => a.courseId === courseId && a.date === date)
        .forEach(a => { map[a.studentId] = a.status; });
    return map;
}

/** Every class date recorded for a course, newest first. */
function getCourseSessions(courseId, data) {
    const studentIds = getCourseStudents(courseId, data).map(s => s.id);
    const records = data.attendance.filter(a => a.courseId === courseId && studentIds.includes(a.studentId));
    return [...new Set(records.map(a => a.date))].sort().reverse()
        .map(date => ({ date, ...summarizeAttendance(records.filter(a => a.date === date)) }));
}

/**
 * Save attendance for one class.
 * Students without a status are left alone, never assumed absent.
 * @param {Object} statuses - { studentId: 'present' | 'late' | 'absent' }
 * @returns {number} How many students were saved
 */
function saveAttendance(courseId, date, statuses) {
    const data = loadMockData();
    const course = data.courses.find(c => c.id === courseId);
    assertTeaches(course, data);
    if (!isISODate(date)) throw new Error('Choose a date.');
    if (date > todayISO()) throw new Error('You cannot record attendance for a future date.');

    const enrolled = getCourseStudents(courseId, data).map(s => s.id);
    const entries = Object.entries(statuses)
        .filter(([studentId, status]) => enrolled.includes(studentId) && ATTENDANCE_STATUSES.includes(status));
    if (!entries.length) throw new Error('Mark at least one student first.');

    entries.forEach(([studentId, status]) => {
        const record = data.attendance.find(a => a.courseId === courseId && a.studentId === studentId && a.date === date);
        if (record) record.status = status;
        else data.attendance.push({ id: generateId('att'), courseId, studentId, date, status });
    });
    logActivity(data, `Recorded ${course.code} attendance for ${formatDate(date)}`);
    saveMockData(data);
    return entries.length;
}
