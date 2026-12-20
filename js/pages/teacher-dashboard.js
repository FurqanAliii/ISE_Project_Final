startPage('teacher', user => {
    const data = loadMockData();
    const courses = getTeacherCourses(user.id, data);
    const reports = courses.map(course => getCourseReport(course, data));
    const studentIds = new Set(reports.flatMap(r => r.rows.map(row => row.student.id)));
    const pending = getPendingMarks(user.id, data);

    setText('user-name', fullName(user));
    setStats('stats', [
        { icon: 'book', tone: 'teacher', label: 'My Courses', value: courses.length, note: 'All semesters' },
        { icon: 'cap', tone: 'student', label: 'My Students', value: studentIds.size, note: 'Each counted once' },
        { icon: 'activity', tone: 'admin', label: 'Attendance', value: percentText(getClassAttendance(courses, data).percentage), note: 'Late counts as attended' },
        { icon: 'file', tone: 'teacher', label: 'Marks to Enter', value: pending.length, note: pending.length ? 'Assessments not fully graded' : 'All caught up', noteTone: pending.length ? 'negative' : 'positive' }
    ]);

    setHtml('courses-list', courses.length ? reports.map(({ course, rows, averageGrade }) => html`
        <div class="course-card">
            <div class="course-header">
                <h3>${courseTitle(course)}</h3>
                <span class="badge badge-neutral">${semesterLabel(course.semester, course.academicYear)}</span>
            </div>
            <p class="course-description">${course.description}</p>
            <div class="course-footer">
                <span>${plural(rows.length, 'student')}</span>
                <span>${plural(course.credits, 'credit')}</span>
                <span>Average: ${percentText(averageGrade)}</span>
            </div>
        </div>`) : emptyState('You have no courses yet. An administrator can assign one to you.'));

    setHtml('pending-list', pending.length
        ? html`<ul class="plain-list">${pending.map(p => html`
            <li><span class="status-dot tone-warning"></span>
                <span><a href="upload-marks.html#${p.assessment.id}">${p.course.code} ${p.assessment.name}</a><small>${plural(p.missing, 'student')} without marks</small></span></li>`)}</ul>`
        : emptyState('Every past assessment is graded.'));

    const atRisk = reports.flatMap(r => r.rows.filter(row => row.standing === 'At risk').map(row => ({ ...row, course: r.course })));
    setHtml('risk-list', atRisk.length
        ? html`<ul class="plain-list">${atRisk.map(row => html`
            <li><span class="status-dot tone-danger"></span>
                <span><strong>${fullName(row.student)}</strong> in ${row.course.code}<small>Attendance ${percentText(row.attendance.percentage)}, grade ${percentText(row.result.percentage)}</small></span></li>`)}</ul>`
        : emptyState('No student is below the attendance or grade limits.'));
});
