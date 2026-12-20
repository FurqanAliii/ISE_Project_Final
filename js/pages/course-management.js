startPage('admin', () => {
    const courseDialog = byId('course-dialog');
    const courseForm = byId('course-form');
    const enrolDialog = byId('enrol-dialog');
    let editingId = null;
    let enrolCourseId = null;
    let chosen = new Set();

    function drawCourses() {
        const data = loadMockData();
        const semester = byId('semester-filter').value;
        const term = byId('search-course').value.trim().toLowerCase();
        const courses = data.courses.filter(c =>
            (!semester || c.semester === semester) &&
            (!term || courseTitle(c).toLowerCase().includes(term)));

        setStats('stats', [
            { icon: 'book', tone: 'teacher', label: 'Courses', value: data.courses.length, note: 'All semesters' },
            { icon: 'users', tone: 'student', label: 'Enrolments', value: data.enrollments.filter(e => e.status === 'active').length, note: 'Active now' },
            { icon: 'layers', tone: 'admin', label: 'Credits', value: data.courses.reduce((sum, c) => sum + c.credits, 0), note: 'Across all courses' }
        ]);

        setRows('courses-table', courses.map(c => {
            const teacher = data.users.find(u => u.id === c.teacherId);
            const count = getCourseStudents(c.id, data).length;
            return html`
                <tr>
                    <td><strong>${c.code}</strong></td>
                    <td>${c.name}</td>
                    <td>${teacher ? fullName(teacher) : html`<span class="badge badge-warning">No teacher</span>`}</td>
                    <td>${c.credits}</td>
                    <td><span class="badge badge-neutral">${semesterLabel(c.semester, c.academicYear)}</span></td>
                    <td><button type="button" class="btn btn-secondary btn-sm" data-action="enrol" data-id="${c.id}" aria-label="${plural(count, 'student')} in ${c.code}. Change enrolment" title="Change enrolment">${icon('users')}${count}</button></td>
                    <td><div class="action-buttons">
                        <button type="button" class="btn-icon" data-action="edit" data-id="${c.id}" aria-label="Edit ${c.code}" title="Edit">${icon('edit')}</button>
                        <button type="button" class="btn-icon danger" data-action="delete" data-id="${c.id}" aria-label="Delete ${c.code}" title="Delete">${icon('trash')}</button>
                    </div></td>
                </tr>`;
        }), 'No courses match these filters.');
    }

    // ----- Add and edit -----

    function openCourseForm(course) {
        const data = loadMockData();
        editingId = course ? course.id : null;
        courseForm.reset();
        clearErrors(courseForm);
        const teachers = getUsersByRole('teacher', data).filter(t => t.active !== false || (course && course.teacherId === t.id));
        setOptions(courseForm.elements.teacherId, teachers.map(t => ({ value: t.id, label: fullName(t) })), 'Select a teacher');
        fillForm(courseForm, course || { teacherId: '', semester: data.settings.currentSemester, academicYear: data.settings.academicYear, credits: 3 });
        setText('course-dialog-title', course ? `Edit ${course.code}` : 'Add New Course');
        courseDialog.showModal();
    }

    onSubmit(courseForm, fields => {
        const wasEditing = Boolean(editingId);
        const course = saveCourse({ ...fields, code: fields.code.toUpperCase().replace(/[\s-]/g, '') }, editingId);
        courseDialog.close();
        drawCourses();
        notifyChange();
        if (!wasEditing) openEnrolment(course);
        showToast(wasEditing ? `${course.code} was updated.` : `${course.code} was added. Now choose its students.`, 'success');
    });

    async function removeCourse(course) {
        const confirmed = await confirmDialog({
            title: `Delete ${course.code}?`,
            message: `${describeCourseDeletion(course.id, loadMockData())} This cannot be undone.`,
            confirmText: 'Delete course', danger: true
        });
        if (confirmed && attempt(() => deleteCourse(course.id))) {
            showToast(`${course.code} was deleted.`, 'success');
            drawCourses();
            notifyChange();
        }
    }

    // ----- Enrolment -----

    function openEnrolment(course) {
        enrolCourseId = course.id;
        chosen = new Set(getCourseStudents(course.id, loadMockData()).map(s => s.id));
        byId('search-student').value = '';
        setText('enrol-dialog-title', `Students in ${course.code}`);
        drawStudentChoices();
        enrolDialog.showModal();
    }

    function drawStudentChoices() {
        const data = loadMockData();
        const term = byId('search-student').value.trim().toLowerCase();
        const students = getUsersByRole('student', data)
            .filter(s => s.active !== false || chosen.has(s.id))
            .filter(s => `${fullName(s)} ${s.studentId} ${s.program}`.toLowerCase().includes(term));
        setHtml('student-choices', students.length ? students.map(s => html`
            <label class="choice">
                <input type="checkbox" value="${s.id}" ${chosen.has(s.id) && 'checked'}>
                <span><strong>${fullName(s)}</strong><small>${s.studentId} - ${s.program}</small></span>
            </label>`) : emptyState('No students found.'));
        setText('chosen-count', `${plural(chosen.size, 'student')} selected`);
    }

    byId('student-choices').addEventListener('change', event => {
        if (event.target.checked) chosen.add(event.target.value);
        else chosen.delete(event.target.value);
        setText('chosen-count', `${plural(chosen.size, 'student')} selected`);
    });
    byId('search-student').addEventListener('input', drawStudentChoices);
    byId('save-enrolment').addEventListener('click', () => {
        attempt(() => {
            const { added, dropped } = setCourseStudents(enrolCourseId, [...chosen]);
            enrolDialog.close();
            showToast(added || dropped ? `Enrolment saved: ${added} added, ${dropped} dropped.` : 'Nothing changed.', added || dropped ? 'success' : 'info');
            drawCourses();
            notifyChange();
        });
    });

    // ----- Page events -----

    byId('courses-table').addEventListener('click', event => {
        const button = event.target.closest('[data-action]');
        if (!button) return;
        const course = loadMockData().courses.find(c => c.id === button.dataset.id);
        ({ edit: openCourseForm, delete: removeCourse, enrol: openEnrolment })[button.dataset.action](course);
    });
    byId('add-course').addEventListener('click', () => openCourseForm(null));
    ['semester-filter', 'search-course'].forEach(id => byId(id).addEventListener('input', drawCourses));

    drawCourses();
});
