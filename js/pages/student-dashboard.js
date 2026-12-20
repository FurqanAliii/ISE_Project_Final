startPage('student', user => {
    const data = loadMockData();
    const { settings } = data;
    const summary = getStudentSummary(user.id, data);
    const attendance = summarizeAttendance(getStudentAttendance(user.id, data));
    const isLow = isBelowMinimum(attendance.percentage, data);

    setText('user-name', fullName(user));
    setHtml('student-info', [
        ['Student ID', user.studentId],
        ['Program', user.program],
        ['Enrolment Year', user.enrollmentYear],
        ['Current Semester', semesterLabel(settings.currentSemester, settings.academicYear)]
    ].map(([label, value]) => html`
        <div class="info-item"><span class="info-label">${label}</span><span class="info-value">${value}</span></div>`));

    setStats('stats', [
        { icon: 'book', tone: 'student', label: 'Courses', value: summary.results.length, note: plural(summary.creditsEnrolled, 'credit') },
        { icon: 'activity', tone: 'admin', label: 'Attendance', value: percentText(attendance.percentage), note: attendance.total ? (isLow ? `Below the ${settings.minimumAttendance}% minimum` : 'Good standing') : 'No classes recorded', noteTone: attendance.total ? (isLow ? 'negative' : 'positive') : '' },
        { icon: 'check', tone: 'teacher', label: 'Average Grade', value: percentText(summary.percentage), note: summary.letter ? `Grade ${summary.letter}` : 'Nothing graded yet' },
        { icon: 'award', tone: 'student', label: 'CGPA', value: summary.cgpa ?? '-', note: 'Weighted by credits' }
    ]);

    setHtml('student-courses', summary.results.length ? summary.results.map(({ course, letter, percentage }) => {
        const teacher = data.users.find(u => u.id === course.teacherId);
        return html`
            <div class="course-card">
                <div class="course-header"><h3>${courseTitle(course)}</h3>${gradeBadge(letter)}</div>
                <p class="course-description">${course.description}</p>
                <div class="course-footer">
                    <span>${teacher ? fullName(teacher) : 'Teacher to be announced'}</span>
                    <span>${plural(course.credits, 'credit')}</span>
                    <span>${semesterLabel(course.semester, course.academicYear)}</span>
                </div>
            </div>`;
    }) : emptyState('You are not enrolled in any course yet. An administrator can enrol you.'));

    const recent = summary.results
        .flatMap(r => r.items.filter(i => i.result).map(i => ({ ...i, course: r.course })))
        .sort((a, b) => b.result.uploadedAt.localeCompare(a.result.uploadedAt))
        .slice(0, 6);
    setRows('recent-marks', recent.map(i => html`
        <tr>
            <td>${i.course.code}</td>
            <td>${i.assessment.name}</td>
            <td>${i.result.marksObtained}/${i.assessment.maxMarks}</td>
            <td>${gradeBadge(i.letter)}</td>
        </tr>`), 'No marks yet.');
});
