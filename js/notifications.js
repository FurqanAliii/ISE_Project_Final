// ==========================================
// NOTIFICATIONS (the bell at the top of every page)
// They are worked out from the data each time, so they are never out of date.
// A notification counts as new until its key is in data.seen[userId].
// ==========================================

function getNotifications(user, data) {
    if (user.role === 'student') return getStudentNotifications(user, data);
    if (user.role === 'teacher') return getTeacherNotifications(user, data);
    return getAdminNotifications(data);
}

function getStudentNotifications(user, data) {
    const courses = getStudentCourses(user.id, data);
    const list = [];

    if (data.settings.attendanceAlerts) {
        courses.forEach(course => {
            const { percentage } = getCourseAttendance(user.id, course.id, data);
            if (isBelowMinimum(percentage, data)) {
                list.push({
                    key: `attendance-${course.id}-${percentage}`, tone: 'danger', link: 'view-attendance.html',
                    text: `Your ${course.code} attendance is ${percentage}%. The minimum is ${data.settings.minimumAttendance}%.`
                });
            }
        });
    }

    if (data.settings.gradeNotifications) {
        const courseIds = courses.map(c => c.id);
        data.results
            .filter(r => r.studentId === user.id)
            .map(result => ({ result, assessment: data.assessments.find(a => a.id === result.assessmentId) }))
            .filter(({ assessment }) => assessment && courseIds.includes(assessment.courseId))
            .sort((a, b) => b.result.uploadedAt.localeCompare(a.result.uploadedAt))
            .slice(0, 5)
            .forEach(({ result, assessment }) => {
                const course = courses.find(c => c.id === assessment.courseId);
                list.push({
                    key: `mark-${result.id}-${result.uploadedAt}`, tone: 'info', link: 'view-results.html', at: result.uploadedAt,
                    text: `${course.code} ${assessment.name}: ${result.marksObtained}/${assessment.maxMarks}`
                });
            });
    }
    return list;
}

function getTeacherNotifications(user, data) {
    return getPendingMarks(user.id, data).map(({ course, assessment, missing }) => ({
        key: `pending-${assessment.id}-${missing}`, tone: 'warning',
        link: `upload-marks.html#${assessment.id}`,
        text: `${course.code} ${assessment.name}: ${plural(missing, 'student')} without marks`
    }));
}

function getAdminNotifications(data) {
    const list = [];
    data.courses.filter(c => !c.teacherId).forEach(course => list.push({
        key: `teacher-${course.id}`, tone: 'warning', link: 'course-management.html', text: `${course.code} has no teacher.`
    }));
    data.courses.filter(c => !getCourseStudents(c.id, data).length).forEach(course => list.push({
        key: `empty-${course.id}`, tone: 'info', link: 'course-management.html', text: `${course.code} has no students enrolled.`
    }));
    getUsersByRole('student', data)
        .filter(s => s.active !== false && !getStudentCourses(s.id, data).length)
        .forEach(student => list.push({
            key: `unenrolled-${student.id}`, tone: 'info', link: 'course-management.html', text: `${fullName(student)} is not enrolled in any course.`
        }));
    return list;
}

function countNewNotifications(user, data) {
    const seen = data.seen[user.id] || [];
    return getNotifications(user, data).filter(n => !seen.includes(n.key)).length;
}

/** Remember that the user has seen what the bell shows now. */
function markNotificationsSeen(user) {
    const data = loadMockData();
    data.seen[user.id] = getNotifications(user, data).map(n => n.key);
    saveMockData(data);
}
