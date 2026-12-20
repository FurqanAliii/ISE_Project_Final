startPage('teacher', user => {
    const courseSelect = byId('course-select');
    const assessmentSelect = byId('assessment-select');
    const dialog = byId('assessment-dialog');
    const form = byId('assessment-form');
    let editingId = null;
    let savedMarks = {};

    setOptions(courseSelect, getTeacherCourses(user.id, loadMockData()).map(c => ({ value: c.id, label: `${courseTitle(c)} (${semesterLabel(c.semester, c.academicYear)})` })), 'Select a course');

    const markInputs = () => Array.from(document.querySelectorAll('#marks-table input'));
    const readMarks = () => Object.fromEntries(markInputs().map(i => [i.dataset.student, i.value.trim() === '' && !i.validity.badInput ? '' : i.validity.badInput ? NaN : Number(i.value)]));
    const hasChanges = () => markInputs().some(i => i.validity.badInput || i.value !== String(savedMarks[i.dataset.student] ?? ''));
    const currentAssessment = data => data.assessments.find(a => a.id === assessmentSelect.value);

    function loadAssessments(selectId = '') {
        const data = loadMockData();
        const courseId = courseSelect.value;
        const assessments = data.assessments.filter(a => a.courseId === courseId);
        const used = getUsedWeightage(courseId, data);
        assessmentSelect.value = '';
        setOptions(assessmentSelect, assessments.map(a => ({ value: a.id, label: `${a.name} (${a.maxMarks} marks, ${a.weightage}%)` })),
            courseId && !assessments.length ? 'No assessments yet' : 'Select an assessment');
        assessmentSelect.value = selectId;
        assessmentSelect.disabled = !assessments.length;
        byId('add-assessment').disabled = !courseId || used >= 100;
        setText('weight-note', courseId ? `${used}% of the course grade is set up${used >= 100 ? '.' : `, ${100 - used}% is left.`}` : '');
        loadMarks();
    }

    function loadMarks() {
        const data = loadMockData();
        const assessment = currentAssessment(data);
        byId('marks-card').hidden = !assessment;
        savedMarks = {};
        if (!assessment) { setHtml('marks-table', ''); return; }

        const students = getCourseStudents(assessment.courseId, data);
        data.results.filter(r => r.assessmentId === assessment.id).forEach(r => { savedMarks[r.studentId] = r.marksObtained; });

        setText('marks-title', assessment.name);
        setText('assessment-info', `${ASSESSMENT_TYPES[assessment.type]} on ${formatDate(assessment.date)}. Out of ${assessment.maxMarks}, worth ${assessment.weightage}% of the course.`);
        setRows('marks-table', students.map(s => html`
            <tr>
                <td>${s.studentId}</td>
                <td><strong>${fullName(s)}</strong></td>
                <td><div class="marks-cell">
                    <input type="number" class="marks-input" data-student="${s.id}" min="0" max="${assessment.maxMarks}" step="any" inputmode="decimal"
                        value="${savedMarks[s.id] ?? ''}" aria-label="Marks for ${fullName(s)}">
                    <span class="max-marks">/ ${assessment.maxMarks}</span>
                    <span class="error-message" hidden></span>
                </div></td>
                <td data-percent></td>
                <td data-grade></td>
            </tr>`), 'No students are enrolled in this course yet.');
        markInputs().forEach(updateRow);
        updateSummary();
    }

    /** Show the percentage and grade while typing. */
    function updateRow(input) {
        const data = loadMockData();
        const { maxMarks } = currentAssessment(data);
        const row = input.closest('tr');
        const value = input.validity.badInput ? 'x' : input.value;
        const problem = checkMarks(value, maxMarks);
        const note = row.querySelector('.error-message');
        note.hidden = !problem;
        note.textContent = problem;
        input.toggleAttribute('aria-invalid', Boolean(problem));

        const grade = getGrade(value === '' || problem ? null : (Number(value) / maxMarks) * 100, data.settings.passingGrade);
        row.querySelector('[data-percent]').textContent = grade.percentage === null ? '-' : `${grade.percentage}%`;
        setHtml(row.querySelector('[data-grade]'), gradeBadge(grade.letter));
    }

    function updateSummary() {
        const inputs = markInputs();
        setText('graded-count', `${inputs.filter(i => i.value !== '').length} of ${inputs.length} graded`);
        byId('save-marks').disabled = !hasChanges();
    }

    // ----- Marks -----

    byId('marks-table').addEventListener('input', event => { updateRow(event.target); updateSummary(); });

    byId('save-marks').addEventListener('click', () => {
        const wrong = markInputs().find(i => i.hasAttribute('aria-invalid'));
        if (wrong) { wrong.focus(); showToast('Fix the marks shown in red first.', 'error'); return; }
        attempt(() => {
            const { saved, cleared } = saveMarks(assessmentSelect.value, readMarks());
            loadMarks();
            notifyChange();
            const changes = [saved && `${plural(saved, 'mark')} saved`, cleared && `${plural(cleared, 'mark')} removed`].filter(Boolean);
            showToast(changes.length ? `${changes.join(', ')}.` : 'Nothing changed.', changes.length ? 'success' : 'info');
        });
    });

    byId('template-csv').addEventListener('click', () => {
        const data = loadMockData();
        const assessment = currentAssessment(data);
        const course = data.courses.find(c => c.id === assessment.courseId);
        const rows = getCourseStudents(course.id, data).map(s => [s.studentId, fullName(s), savedMarks[s.id] ?? '']);
        downloadFile(`${course.code}-${assessment.name.replace(/[^\w]+/g, '-')}.csv`, toCSV([['Student ID', 'Name', 'Marks'], ...rows]), 'text/csv');
    });
    byId('import-csv').addEventListener('click', () => byId('csv-file').click());
    byId('csv-file').addEventListener('change', async event => {
        const file = event.target.files[0];
        event.target.value = '';
        if (!file) return;
        const text = await file.text();
        attempt(() => {
            const data = loadMockData();
            const assessment = currentAssessment(data);
            const { marks, problems } = readMarksCSV(text, getCourseStudents(assessment.courseId, data), assessment.maxMarks);
            markInputs().forEach(input => {
                if (!(input.dataset.student in marks)) return;
                input.value = marks[input.dataset.student];
                updateRow(input);
            });
            updateSummary();
            const filled = `${plural(Object.keys(marks).length, 'mark')} filled in. Check them, then save.`;
            if (problems.length) showToast(`${filled} Skipped: ${problems.slice(0, 3).join(' ')}`, 'warning');
            else showToast(filled, 'success');
        });
    });

    // ----- Assessments -----

    function openForm(assessment) {
        editingId = assessment ? assessment.id : null;
        form.reset();
        clearErrors(form);
        const left = 100 - getUsedWeightage(courseSelect.value, loadMockData(), editingId);
        fillForm(form, assessment || { type: 'quiz', date: todayISO() });
        setText('weightage-hint', `Up to ${left}% is available.`);
        setText('assessment-dialog-title', assessment ? `Edit ${assessment.name}` : 'New Assessment');
        dialog.showModal();
    }
    onSubmit(form, fields => {
        const wasEditing = Boolean(editingId);
        const assessment = saveAssessment({ ...fields, courseId: courseSelect.value }, editingId);
        dialog.close();
        loadAssessments(assessment.id);
        lastAssessment = assessment.id;
        notifyChange();
        showToast(`${assessment.name} was ${wasEditing ? 'updated' : 'added'}.`, 'success');
    });
    byId('add-assessment').addEventListener('click', async () => { if (await canLeave()) { loadMarks(); openForm(null); } });
    byId('edit-assessment').addEventListener('click', async () => { if (await canLeave()) { loadMarks(); openForm(currentAssessment(loadMockData())); } });
    byId('delete-assessment').addEventListener('click', async () => {
        const data = loadMockData();
        const assessment = currentAssessment(data);
        const count = data.results.filter(r => r.assessmentId === assessment.id).length;
        const confirmed = await confirmDialog({
            title: `Delete ${assessment.name}?`,
            message: `This also deletes ${plural(count, 'mark')}, and changes the students' course grades. This cannot be undone.`,
            confirmText: 'Delete assessment', danger: true
        });
        if (confirmed && attempt(() => deleteAssessment(assessment.id))) {
            loadAssessments();
            lastAssessment = '';
            notifyChange();
            showToast(`${assessment.name} was deleted.`, 'success');
        }
    });

    // ----- Moving between courses and assessments -----

    async function canLeave() {
        return !hasChanges() || confirmDialog({
            title: 'Leave without saving?', message: 'The marks you typed have not been saved.', confirmText: 'Leave', danger: true
        });
    }
    let lastCourse = '';
    let lastAssessment = '';
    courseSelect.addEventListener('change', async () => {
        if (!(await canLeave())) { courseSelect.value = lastCourse; return; }
        lastCourse = courseSelect.value;
        lastAssessment = '';
        loadAssessments();
    });
    assessmentSelect.addEventListener('change', async () => {
        if (!(await canLeave())) { assessmentSelect.value = lastAssessment; return; }
        lastAssessment = assessmentSelect.value;
        loadMarks();
    });
    window.addEventListener('beforeunload', event => { if (hasChanges()) event.preventDefault(); });

    /** Links such as upload-marks.html#assess-2 open that assessment. */
    function openFromLink() {
        const data = loadMockData();
        const linked = data.assessments.find(a => a.id === location.hash.slice(1));
        const isMine = linked && getTeacherCourses(user.id, data).some(c => c.id === linked.courseId);
        if (isMine) { courseSelect.value = linked.courseId; lastCourse = linked.courseId; lastAssessment = linked.id; }
        loadAssessments(isMine ? linked.id : '');
    }
    window.addEventListener('hashchange', async () => {
        const isAssessment = loadMockData().assessments.some(a => a.id === location.hash.slice(1));
        if (isAssessment && await canLeave()) openFromLink();
    });
    openFromLink();
});
