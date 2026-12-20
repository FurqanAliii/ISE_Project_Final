startPage('teacher', user => {
    const courseSelect = byId('course-select');
    const dateInput = byId('attendance-date');
    let statuses = {};
    let savedStatuses = {};

    const courses = getTeacherCourses(user.id, loadMockData());
    setOptions(courseSelect, courses.map(c => ({ value: c.id, label: `${courseTitle(c)} (${semesterLabel(c.semester, c.academicYear)})` })), 'Select a course');
    dateInput.max = todayISO();
    dateInput.value = todayISO();

    const hasChanges = () => JSON.stringify(statuses) !== JSON.stringify(savedStatuses);

    /** Load the chosen class, including anything already saved for that date. */
    function loadClass() {
        const courseId = courseSelect.value;
        const date = dateInput.value;
        const ready = Boolean(courseId) && isISODate(date);
        byId('student-list-card').hidden = !ready;
        byId('history-card').hidden = !courseId;
        statuses = {};
        savedStatuses = {};
        if (courseId) drawHistory(courseId);
        if (!ready) return;

        const data = loadMockData();
        const students = getCourseStudents(courseId, data);
        const saved = getSessionAttendance(courseId, date, data);
        students.forEach(s => { if (saved[s.id]) statuses[s.id] = saved[s.id]; });
        savedStatuses = { ...statuses };

        setText('class-date', `${formatDate(date)}${Object.keys(saved).length ? ' - already recorded, you can change it' : ' - not recorded yet'}`);
        setRows('students-table', students.map(s => html`
            <tr>
                <td>${s.studentId}</td>
                <td><strong>${fullName(s)}</strong></td>
                <td><fieldset class="status-options">
                    <legend class="sr-only">Status for ${fullName(s)}</legend>
                    ${ATTENDANCE_STATUSES.map(status => html`
                        <label class="status-option ${status}">
                            <input type="radio" name="status-${s.id}" value="${status}" data-student="${s.id}" ${statuses[s.id] === status && 'checked'}>
                            <span>${capitalizeFirst(status)}</span>
                        </label>`)}
                </fieldset></td>
            </tr>`), 'No students are enrolled in this course yet.');
        byId('mark-all').disabled = !students.length;
        updateSummary();
    }

    function updateSummary() {
        const total = document.querySelectorAll('#students-table .status-options').length;
        const marked = Object.keys(statuses).length;
        setText('marked-count', `${marked} of ${total} marked`);
        byId('save-attendance').disabled = !hasChanges();
    }

    function drawHistory(courseId) {
        const sessions = getCourseSessions(courseId, loadMockData());
        setRows('history-table', sessions.map(s => html`
            <tr>
                <td><button type="button" class="link-button" data-date="${s.date}">${formatDate(s.date)}</button></td>
                <td>${s.present}</td><td>${s.late}</td><td>${s.absent}</td><td>${s.percentage}%</td>
            </tr>`), 'No classes recorded yet.');
    }

    /** Ask before throwing away marks that were not saved. */
    async function changeClass(undo) {
        if (hasChanges() && !(await confirmDialog({
            title: 'Leave without saving?', message: 'The attendance you marked has not been saved.', confirmText: 'Leave', danger: true
        }))) { undo(); return; }
        loadClass();
    }

    let lastCourse = '';
    let lastDate = dateInput.value;
    const onChange = async () => {
        await changeClass(() => { courseSelect.value = lastCourse; dateInput.value = lastDate; });
        lastCourse = courseSelect.value;
        lastDate = dateInput.value;
    };
    courseSelect.addEventListener('change', onChange);
    dateInput.addEventListener('change', onChange);

    byId('students-table').addEventListener('change', event => {
        statuses[event.target.dataset.student] = event.target.value;
        updateSummary();
    });
    byId('mark-all').addEventListener('click', () => {
        document.querySelectorAll('#students-table input[value="present"]').forEach(input => {
            input.checked = true;
            statuses[input.dataset.student] = 'present';
        });
        updateSummary();
    });
    byId('save-attendance').addEventListener('click', () => {
        attempt(() => {
            const total = document.querySelectorAll('#students-table .status-options').length;
            const saved = saveAttendance(courseSelect.value, dateInput.value, statuses);
            loadClass();
            notifyChange();
            if (saved < total) showToast(`Saved ${saved} of ${total}. The others are still not marked.`, 'warning');
            else showToast(`Attendance saved for ${plural(saved, 'student')}.`, 'success');
        });
    });
    byId('history-table').addEventListener('click', event => {
        const button = event.target.closest('[data-date]');
        if (!button) return;
        dateInput.value = button.dataset.date;
        onChange();
        byId('student-list-card').scrollIntoView({ block: 'nearest' });
    });
    window.addEventListener('beforeunload', event => { if (hasChanges()) event.preventDefault(); });

    loadClass();
});
