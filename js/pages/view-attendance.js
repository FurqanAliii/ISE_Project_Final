startPage('student', user => {
    const data = loadMockData();
    const minimum = data.settings.minimumAttendance;
    const courses = getStudentCourses(user.id, data);
    const records = getStudentAttendance(user.id, data).sort((a, b) => b.date.localeCompare(a.date));
    const overall = summarizeAttendance(records);
    const isLow = isBelowMinimum(overall.percentage, data);

    setStats('stats', [
        { icon: 'activity', tone: 'student', label: 'Overall', value: percentText(overall.percentage), note: overall.total ? (isLow ? `Below the ${minimum}% minimum` : 'Good standing') : 'No classes recorded', noteTone: overall.total ? (isLow ? 'negative' : 'positive') : '' },
        { icon: 'calendar', tone: 'admin', label: 'Classes', value: overall.total, note: 'Across all courses' },
        { icon: 'check', tone: 'teacher', label: 'Attended', value: overall.present + overall.late, note: `${overall.late} of them late` },
        { icon: 'xCircle', tone: 'danger', label: 'Missed', value: overall.absent, note: 'Absent' }
    ]);

    setHtml('course-attendance', courses.length ? courses.map(course => {
        const summary = getCourseAttendance(user.id, course.id, data);
        const low = isBelowMinimum(summary.percentage, data);
        return html`
            <div class="attendance-course-card">
                <div class="course-header">
                    <h3>${courseTitle(course)}</h3>
                    <span class="attendance-percentage ${low ? 'low' : 'good'}">${percentText(summary.percentage)}</span>
                </div>
                <div class="split-bar" aria-hidden="true">
                    ${[['success', summary.present], ['warning', summary.late], ['danger', summary.absent]]
                        .filter(([, count]) => count)
                        .map(([tone, count]) => html`<span class="tone-${tone}" style="flex: ${count}"></span>`)}
                </div>
                <div class="attendance-breakdown">
                    <span><i class="status-dot tone-success"></i>Present ${summary.present}</span>
                    <span><i class="status-dot tone-warning"></i>Late ${summary.late}</span>
                    <span><i class="status-dot tone-danger"></i>Absent ${summary.absent}</span>
                </div>
                <p class="${low ? 'warning-message' : 'form-text'}">${getAttendanceAdvice(summary, minimum)}</p>
            </div>`;
    }) : emptyState('You are not enrolled in any course yet.'));

    function drawRecords() {
        const courseId = byId('course-filter').value;
        setRows('attendance-records', records.filter(r => !courseId || r.courseId === courseId).map(r => html`
            <tr>
                <td>${formatDate(r.date)}</td>
                <td>${courseTitle(courses.find(c => c.id === r.courseId))}</td>
                <td><span class="badge status-${r.status}">${capitalizeFirst(r.status)}</span></td>
            </tr>`), 'No classes recorded yet.');
    }
    setOptions(byId('course-filter'), courses.map(c => ({ value: c.id, label: courseTitle(c) })), 'All courses');
    byId('course-filter').addEventListener('change', drawRecords);
    drawRecords();
});
