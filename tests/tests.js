// ==========================================
// UNIT TESTS
// Open tests/tests.html in a browser, or run: node tests/run.js
// Each group names the requirement it covers in docs/SRS.md.
// Every test starts with fresh sample data.
// ==========================================

const tests = [];
const group = (requirement, define) => define((name, run) => tests.push({ requirement, name, run }));

function equal(actual, expected, note = '') {
    const [a, b] = [JSON.stringify(actual), JSON.stringify(expected)];
    if (a !== b) throw new Error(`${note ? `${note}: ` : ''}expected ${b}, got ${a}`);
}

/** The action must be refused. `match` is part of the message, or a field name. */
async function refused(action, match) {
    try {
        await action();
    } catch (error) {
        const text = error.message + ' ' + Object.keys(error.errors || {}).join(' ');
        if (!text.includes(match)) throw new Error(`refused, but with "${text.trim()}" instead of "${match}"`);
        return;
    }
    throw new Error(`should have been refused (${match})`);
}

const signInAs = userId => writeStore(SESSION_KEY, JSON.stringify({ userId }));
const courseById = (id, data = loadMockData()) => data.courses.find(c => c.id === id);
const userById = (id, data = loadMockData()) => data.users.find(u => u.id === id);
const change = edit => { const data = loadMockData(); edit(data); saveMockData(data); };

const newStudent = extra => ({
    firstName: 'Ali', lastName: "O'Khan", email: 'ali@student.edu', password: 'secret123', role: 'student', active: true,
    studentId: 'S2026001', enrollmentYear: '2026', program: 'Software Engineering', ...extra
});
const newCourse = extra => ({
    code: 'SE101', name: 'Intro to Software Engineering', description: 'Process and design', credits: '3',
    teacherId: 'teacher-1', semester: 'Fall', academicYear: '2026-2027', ...extra
});

group('FR-01 Sign in', test => {
    test('accepts the right email, password and role', async () => {
        const user = await login('David.Wilson@student.edu ', 'student123', 'student');
        equal(user.id, 'student-1');
        equal(getCurrentUser().id, 'student-1');
    });
    test('refuses a wrong password', () => refused(() => login('david.wilson@student.edu', 'nope', 'student'), 'Wrong email or password'));
    test('gives an unknown email the same message', () => refused(() => login('nobody@student.edu', 'student123', 'student'), 'Wrong email or password'));
    test('refuses an account used through the wrong role', () => refused(() => login('admin@university.edu', 'admin123', 'student'), 'administrator'));
    test('refuses a switched-off account', async () => {
        change(d => { d.users.find(u => u.id === 'student-1').active = false; });
        await refused(() => login('david.wilson@student.edu', 'student123', 'student'), 'switched off');
    });
    test('never stores a password as plain text', () => {
        const saved = JSON.stringify(loadMockData());
        ['admin123', 'teacher123', 'student123'].forEach(p => equal(saved.includes(p), false, p));
    });
});

group('FR-02 Access control', test => {
    test('the session holds only the user ID, so a role cannot be added to it', () => {
        writeStore(SESSION_KEY, JSON.stringify({ userId: 'student-1', role: 'admin' }));
        equal(getCurrentUser().role, 'student');
    });
    test('a deleted user is signed out', () => { signInAs('gone'); equal(getCurrentUser(), null); });
    test('a teacher cannot change another teacher\'s course', () => {
        signInAs('teacher-2');
        return refused(() => saveAttendance('course-1', '2024-09-20', { 'student-1': 'present' }), 'courses that you teach');
    });
});

group('FR-03 Change password', test => {
    test('replaces the old password', async () => {
        signInAs('student-1');
        await changePassword('student123', 'newpass99', 'newpass99');
        await login('david.wilson@student.edu', 'newpass99', 'student');
        await refused(() => login('david.wilson@student.edu', 'student123', 'student'), 'Wrong email');
    });
    test('needs the current password', () => { signInAs('student-1'); return refused(() => changePassword('wrong', 'newpass99', 'newpass99'), 'currentPassword'); });
    test('needs both new passwords to match', () => { signInAs('student-1'); return refused(() => changePassword('student123', 'newpass99', 'newpass98'), 'repeatPassword'); });
});

group('FR-04 Users', test => {
    test('a new student can sign in and has full details', async () => {
        signInAs('admin-1');
        await saveUser(newStudent());
        const user = await login('ali@student.edu', 'secret123', 'student');
        equal([user.studentId, user.enrollmentYear, user.program], ['S2026001', 2026, 'Software Engineering']);
    });
    test('refuses an email that is already used', () => refused(() => saveUser(newStudent({ email: 'DAVID.wilson@student.edu' })), 'email'));
    test('refuses a student ID that is already used', () => refused(() => saveUser(newStudent({ studentId: 'S2024001' })), 'studentId'));
    test('refuses a weak password', async () => {
        await refused(() => saveUser(newStudent({ password: 'x' })), 'password');
        await refused(() => saveUser(newStudent({ password: 'onlyletters' })), 'password');
    });
    test('editing keeps the ID, created date and password when the password is blank', async () => {
        signInAs('admin-1');
        const before = userById('student-1');
        await saveUser({ ...before, firstName: 'Dave', password: '' }, 'student-1');
        const after = userById('student-1');
        equal([after.firstName, after.createdAt, after.passwordHash], ['Dave', before.createdAt, before.passwordHash]);
    });
    test('the role cannot be changed by editing', async () => {
        signInAs('admin-1');
        await saveUser({ ...userById('student-1'), role: 'admin', password: '' }, 'student-1');
        equal(userById('student-1').role, 'student');
    });
    test('deleting a student removes their enrolments, marks and attendance', () => {
        signInAs('admin-1');
        deleteUser('student-1');
        const data = loadMockData();
        equal(['enrollments', 'results', 'attendance'].map(n => data[n].filter(x => x.studentId === 'student-1').length), [0, 0, 0]);
    });
    test('deleting a teacher leaves their courses without a teacher', () => {
        signInAs('admin-1');
        deleteUser('teacher-1');
        equal(courseById('course-1').teacherId, '');
    });
    test('an administrator cannot delete or switch off their own account', async () => {
        signInAs('admin-1');
        await refused(() => deleteUser('admin-1'), 'your own account');
        await refused(() => saveUser({ ...userById('admin-1'), password: '', active: false }, 'admin-1'), 'active');
    });
    test('suggests the next free IDs', () => {
        equal(suggestNextId('teacher', loadMockData()), 'T004');
        equal(suggestNextId('student', loadMockData()), `S${new Date().getFullYear()}001`);
    });
});

group('FR-05 Courses', test => {
    test('adds a course', () => { signInAs('admin-1'); equal(courseById(saveCourse(newCourse()).id).credits, 3); });
    test('refuses the same course twice in one semester', () => refused(() => saveCourse(newCourse({ code: 'CS101', academicYear: '2024-2025' })), 'code'));
    test('allows the same course in another semester', () => { signInAs('admin-1'); saveCourse(newCourse({ code: 'CS101', semester: 'Spring', academicYear: '2024-2025' })); });
    test('refuses bad credits and academic years', async () => {
        await refused(() => saveCourse(newCourse({ credits: '0' })), 'credits');
        await refused(() => saveCourse(newCourse({ academicYear: '2024-2026' })), 'academicYear');
    });
    test('deleting a course removes everything that belongs to it', () => {
        signInAs('admin-1');
        deleteCourse('course-1');
        const data = loadMockData();
        equal(['enrollments', 'assessments', 'attendance'].map(n => data[n].filter(x => x.courseId === 'course-1').length), [0, 0, 0]);
        equal(data.results.filter(r => ['assess-1', 'assess-2', 'assess-3'].includes(r.assessmentId)).length, 0);
        equal(getStudentSummary('student-1', data).results.length, 2);
    });
});

group('FR-06 Enrolment', test => {
    test('adds and drops students', () => {
        signInAs('admin-1');
        equal(setCourseStudents('course-1', ['student-1', 'student-3']), { added: 1, dropped: 2 });
        equal(getCourseStudents('course-1', loadMockData()).map(s => s.id), ['student-1', 'student-3']);
    });
    test('marks and attendance come back when a student is enrolled again', () => {
        signInAs('admin-1');
        const before = getStudentSummary('student-1', loadMockData()).cgpa;
        setCourseStudents('course-1', []);
        equal(getStudentCourses('student-1', loadMockData()).length, 2);
        setCourseStudents('course-1', ['student-1']);
        equal(getStudentSummary('student-1', loadMockData()).cgpa, before);
        equal(loadMockData().enrollments.filter(e => e.studentId === 'student-1' && e.courseId === 'course-1').length, 1);
    });
});

group('FR-07 Settings', test => {
    test('the minimum attendance changes who is at risk', () => {
        equal(isBelowMinimum(88, loadMockData()), false);
        change(d => { d.settings.minimumAttendance = 95; });
        equal(isBelowMinimum(88, loadMockData()), true);
    });
    test('the passing grade changes what counts as an F', () => {
        equal(getGrade(45, 40).letter, 'D');
        equal(getGrade(45, 50).letter, 'F');
    });
    test('refuses values outside 0 to 100', () => {
        equal(Object.keys(validateSettings({ minimumAttendance: '101', passingGrade: '-1' })), ['minimumAttendance', 'passingGrade']);
        equal(validateSettings({ minimumAttendance: '0', passingGrade: '100' }), {});
    });
    test('names semesters by calendar year', () => {
        equal([semesterLabel('Fall', '2024-2025'), semesterLabel('Spring', '2024-2025')], ['Fall 2024', 'Spring 2025']);
    });
});

group('FR-08 Backup', test => {
    test('accepts its own backup', () => equal(checkDataShape(JSON.parse(JSON.stringify(loadMockData()))), ''));
    test('refuses other files', () => {
        equal(checkDataShape({}) !== '', true);
        const broken = loadMockData();
        delete broken.results;
        equal(checkDataShape(broken), 'This file is missing: results.');
    });
    test('refuses a backup with incomplete users', () => {
        const data = loadMockData();
        delete data.users[3].email;
        equal(checkDataShape(data), 'Some users in this file are incomplete.');
    });
    test('refuses a backup that would lock everyone out', () => {
        const data = loadMockData();
        data.users = data.users.filter(u => u.role !== 'admin');
        equal(checkDataShape(data).includes('administrator'), true);
    });
    test('deleting all records keeps the administrator', () => {
        clearRecords('admin-1');
        const data = loadMockData();
        equal([data.users.length, data.courses.length, data.results.length], [1, 0, 0]);
    });
});

group('FR-09 Mark attendance', test => {
    test('loads what was saved for that date', () => {
        equal(getSessionAttendance('course-1', '2024-09-03', loadMockData()), { 'student-1': 'present', 'student-2': 'present' });
    });
    test('leaves unmarked students alone instead of marking them absent', () => {
        signInAs('teacher-1');
        equal(saveAttendance('course-1', '2024-09-20', { 'student-1': 'late' }), 1);
        equal(getSessionAttendance('course-1', '2024-09-20', loadMockData()), { 'student-1': 'late' });
    });
    test('saving a date again updates it without duplicates', () => {
        signInAs('teacher-1');
        saveAttendance('course-1', '2024-09-03', { 'student-1': 'absent' });
        const records = loadMockData().attendance.filter(a => a.courseId === 'course-1' && a.date === '2024-09-03' && a.studentId === 'student-1');
        equal(records.map(r => r.status), ['absent']);
    });
    test('refuses future dates and empty saves', async () => {
        signInAs('teacher-1');
        await refused(() => saveAttendance('course-1', '2999-01-01', { 'student-1': 'present' }), 'future');
        await refused(() => saveAttendance('course-1', '2024-09-20', {}), 'at least one');
    });
});

group('FR-10 Assessments', test => {
    const quiz = extra => ({ courseId: 'course-1', name: 'Quiz', type: 'quiz', maxMarks: '10', weightage: '10', date: '2024-11-01', ...extra });
    test('adds an assessment', () => { signInAs('teacher-1'); saveAssessment(quiz()); equal(getUsedWeightage('course-1', loadMockData()), 100); });
    test('refuses more than 100% weightage in a course', () => { signInAs('teacher-1'); return refused(() => saveAssessment(quiz({ weightage: '11' })), 'weightage'); });
    test('refuses a maximum below marks already given', () => { signInAs('teacher-1'); return refused(() => saveAssessment(quiz({ maxMarks: '15', weightage: '10' }), 'assess-1'), 'maxMarks'); });
    test('deleting an assessment deletes its marks', () => {
        signInAs('teacher-1');
        deleteAssessment('assess-1');
        equal(loadMockData().results.filter(r => r.assessmentId === 'assess-1').length, 0);
    });
});

group('FR-11 Enter marks', test => {
    test('a blank mark stays "not graded" and does not become zero', () => {
        signInAs('teacher-1');
        equal(saveMarks('assess-2', { 'student-1': 42, 'student-2': '', 'student-4': '' }), { saved: 0, cleared: 0 });
        equal(loadMockData().results.filter(r => r.assessmentId === 'assess-2').length, 1);
    });
    test('a real zero is saved', () => {
        signInAs('teacher-1');
        equal(saveMarks('assess-2', { 'student-2': 0 }), { saved: 1, cleared: 0 });
        equal(getCourseResult('student-2', courseById('course-1'), loadMockData()).items[1].percentage, 0);
    });
    test('clearing a mark removes it', () => { signInAs('teacher-1'); equal(saveMarks('assess-2', { 'student-1': '' }), { saved: 0, cleared: 1 }); });
    test('refuses negative, too high and non-number marks', async () => {
        signInAs('teacher-1');
        for (const bad of [-5, 51, NaN]) await refused(() => saveMarks('assess-2', { 'student-1': bad }), 'Marks');
        equal(loadMockData().results.find(r => r.id === 'res-2').marksObtained, 42);
    });
    test('reads marks from a CSV and reports the rows it skips', () => {
        const data = loadMockData();
        const csv = '\uFEFF"Student ID",Name,Marks\r\nS2024001,"Wilson, David",40\r\nS2024002,Emma,\r\nS2024004,Olivia,99\r\nS9999999,Nobody,1\r\n';
        const { marks, problems } = readMarksCSV(csv, getCourseStudents('course-1', data), 50);
        equal(marks, { 'student-1': 40 });
        equal(problems.length, 2);
    });
});

group('FR-12 Reports', test => {
    test('students who are not graded do not lower the average or pass rate', () => {
        const report = getCourseReport(courseById('course-2'), loadMockData());
        equal([report.rows.length, report.gradedStudents, report.averageGrade, report.passRate], [2, 1, 90, 100]);
        equal(report.distribution, { A: 1, B: 0, C: 0, D: 0, F: 0 });
    });
    test('a low attendance puts a student at risk', () => {
        equal(getStanding(60, 90, loadMockData()), 'At risk');
        equal(getStanding(90, 30, loadMockData()), 'At risk');
        equal(getStanding(null, 90, loadMockData()), 'On track');
        equal(getStanding(null, null, loadMockData()), 'No data');
    });
    test('the report and the teacher dashboard use the same attendance figure', () => {
        const data = loadMockData();
        const course = courseById('course-1', data);
        // David attended 7 of 8 classes and Emma 3 of 4, so 10 of 12
        equal([getCourseReport(course, data).attendance, getClassAttendance([course], data).percentage], [83, 83]);
    });
    test('CSV cells cannot run as spreadsheet formulas', () => {
        equal(toCSV([['=1+1', 'a,b', 'say "hi"', 5]]), '\'=1+1,"a,b","say ""hi""",5');
    });
});

group('FR-13 Student attendance', test => {
    test('late counts as attended', () => {
        const summary = summarizeAttendance(getStudentAttendance('student-1', loadMockData()));
        equal(summary, { total: 16, present: 13, late: 1, absent: 2, percentage: 88 });
    });
    test('no records is "no data", not 0%', () => equal(getCourseAttendance('student-4', 'course-1', loadMockData()).percentage, null));
    test('tells a student how many classes they need or can miss', () => {
        equal(getAttendanceAdvice({ total: 4, present: 2, late: 0, percentage: 50 }, 75), 'Attend the next 4 classes to reach 75%.');
        equal(getAttendanceAdvice({ total: 10, present: 9, late: 0, percentage: 90 }, 75), 'You can miss 2 more classes and stay at 75%.');
        equal(getAttendanceAdvice({ total: 4, present: 3, late: 0, percentage: 75 }, 75), 'Missing the next class would put you below 75%.');
        equal(getAttendanceAdvice({ total: 4, present: 1, late: 0, percentage: 25 }, 0), 'There is no minimum attendance.');
    });
});

group('FR-14 Results', test => {
    test('a percentage gets the same letter everywhere', () => {
        equal(getGrade((55 / 65) * 100, 40), { percentage: 85, letter: 'A', points: 4 });
        equal([84, 70, 69, 55, 54, 40, 39].map(p => getGrade(p, 40).letter), ['B', 'B', 'C', 'C', 'D', 'D', 'F']);
    });
    test('a course grade is weighted by assessment', () => {
        // (90 x 10 + 84 x 30 + 85 x 50) / 90 = 85.2
        equal(getCourseResult('student-1', courseById('course-1'), loadMockData()).percentage, 85);
    });
    test('CGPA is weighted by credits', () => {
        change(d => { d.results.find(r => r.id === 'res-6').marksObtained = 15; }); // MATH201 becomes 60%, 2.3 points
        // (4.0 x 3 + 4.0 x 4 + 2.3 x 3) / 10 = 3.49
        equal(getStudentSummary('student-1', loadMockData()).cgpa, '3.49');
    });
    test('a student with no marks has no CGPA', () => equal(getStudentSummary('student-3', loadMockData()).cgpa, null));
});

group('FR-16 Notifications', test => {
    test('warn a student about low attendance, only when switched on', () => {
        change(d => { d.settings.minimumAttendance = 90; d.settings.gradeNotifications = false; });
        equal(getNotifications(userById('student-1'), loadMockData()).map(n => n.key), ['attendance-course-1-88', 'attendance-course-2-80']);
        change(d => { d.settings.attendanceAlerts = false; });
        equal(getNotifications(userById('student-1'), loadMockData()), []);
    });
    test('a seen notification is no longer new', () => {
        const user = userById('student-2');
        equal(countNewNotifications(user, loadMockData()), 1);
        markNotificationsSeen(user);
        equal(countNewNotifications(user, loadMockData()), 0);
    });
    test('remind a teacher about missing marks', () => equal(getPendingMarks('teacher-1', loadMockData()).map(p => [p.assessment.id, p.missing]),
        [['assess-2', 2], ['assess-3', 2], ['assess-4', 1], ['assess-5', 1]]));
});

group('FR-17 Activity log', test => {
    test('records who did what and stays short', () => {
        signInAs('admin-1');
        for (let i = 0; i < 105; i++) change(d => logActivity(d, `Change ${i}`));
        const { activity } = loadMockData();
        equal([activity.length, activity[0].text, activity[0].who], [100, 'Change 104', 'John Administrator']);
    });
});

group('NFR Security', test => {
    test('text from users is never treated as HTML', () => {
        equal(String(html`<td>${'<img src=x onerror=alert(1)>'}</td>`), '<td>&lt;img src=x onerror=alert(1)&gt;</td>');
        equal(String(html`<i title="${'"><b>'}">${[html`<b>ok</b>`]}</i>`), '<i title="&quot;&gt;&lt;b&gt;"><b>ok</b></i>');
    });
    test('damaged saved data falls back to the sample data', () => {
        writeStore(DATA_KEY, '{"version":2');
        const realError = console.error;
        console.error = () => {};
        equal(loadMockData().users.length, 9);
        console.error = realError;
    });
});

/** @returns {Promise<Array>} [{ requirement, name, error }] */
async function runTests() {
    const results = [];
    for (const { requirement, name, run } of tests) {
        resetData();
        removeStore(SESSION_KEY);
        try {
            await run();
            results.push({ requirement, name, error: '' });
        } catch (error) {
            results.push({ requirement, name, error: error.message });
        }
    }
    return results;
}
