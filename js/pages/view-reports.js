startPage('teacher', user => {
    const select = byId('course-select');
    const courses = getTeacherCourses(user.id, loadMockData());
    setOptions(select, courses.map(c => ({ value: c.id, label: `${courseTitle(c)} (${semesterLabel(c.semester, c.academicYear)})` })), 'Select a course');

    function getReport() {
        const data = loadMockData();
        const course = data.courses.find(c => c.id === select.value);
        return course ? getCourseReport(course, data) : null;
    }

    function draw() {
        const report = getReport();
        byId('course-report').hidden = !report;
        if (!report) return;
        const { rows, gradedStudents } = report;
        const graded = `${gradedStudents} of ${plural(rows.length, 'student')} graded`;

        setStats('stats', [
            { icon: 'users', tone: 'teacher', label: 'Students', value: rows.length, note: 'Enrolled now' },
            { icon: 'activity', tone: 'admin', label: 'Attendance', value: percentText(report.attendance), note: 'Late counts as attended' },
            { icon: 'award', tone: 'student', label: 'Average Grade', value: percentText(report.averageGrade), note: graded },
            { icon: 'check', tone: 'teacher', label: 'Pass Rate', value: percentText(report.passRate), note: graded }
        ]);

        setRows('performance-table', rows.map(({ student, result, attendance, standing }) => html`
            <tr>
                <td>${student.studentId}</td>
                <td><strong>${fullName(student)}</strong></td>
                <td>${percentText(attendance.percentage)}</td>
                <td>${gradeBadge(result.letter)} ${result.percentage !== null && html`<span class="muted">${result.percentage}%</span>`}</td>
                <td>${result.gradedCount} of ${result.items.length}</td>
                <td>${standingBadge(standing)}</td>
            </tr>`), 'No students are enrolled in this course yet.');

        const most = Math.max(1, ...Object.values(report.distribution));
        setHtml('grade-distribution', gradedStudents ? Object.entries(report.distribution).map(([letter, count]) => html`
            <div class="bar-row">
                <span class="bar-label">${letter}</span>
                <span class="bar-track"><span class="bar bar-${letter}" style="width: ${(count / most) * 100}%"></span></span>
                <span class="bar-value">${count}</span>
            </div>`) : emptyState('No marks have been entered yet.'));
    }

    select.addEventListener('change', draw);
    byId('export-report').addEventListener('click', () => {
        const { course, rows } = getReport();
        downloadFile(`report-${course.code}-${todayISO()}.csv`, toCSV([
            ['Student ID', 'Name', 'Attendance %', 'Grade %', 'Grade', 'Assessments graded', 'Status'],
            ...rows.map(r => [r.student.studentId, fullName(r.student), r.attendance.percentage, r.result.percentage, r.result.letter || 'Not graded', `${r.result.gradedCount} of ${r.result.items.length}`, r.standing])
        ]), 'text/csv');
    });

    byId('no-courses').hidden = courses.length > 0;
    if (courses.length) select.value = courses[0].id;
    draw();
});
