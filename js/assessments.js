// ==========================================
// ASSESSMENTS AND MARKS
// ==========================================

const ASSESSMENT_TYPES = { quiz: 'Quiz', assignment: 'Assignment', midterm: 'Midterm', final: 'Final exam' };

/** Total weightage already used in a course, optionally ignoring one assessment. */
function getUsedWeightage(courseId, data, ignoreId) {
    return data.assessments
        .filter(a => a.courseId === courseId && a.id !== ignoreId)
        .reduce((sum, a) => sum + a.weightage, 0);
}

/** Create an assessment, or update one when assessmentId is given. */
function saveAssessment(fields, assessmentId) {
    const data = loadMockData();
    const course = data.courses.find(c => c.id === fields.courseId);
    assertTeaches(course, data);
    const existing = assessmentId ? data.assessments.find(a => a.id === assessmentId) : null;
    if (assessmentId && !existing) throw new Error('This assessment no longer exists.');
    assertValid(validateAssessment(fields, data, existing));

    const assessment = existing || { id: generateId('assess'), courseId: fields.courseId };
    Object.assign(assessment, {
        name: fields.name,
        type: fields.type,
        maxMarks: Number(fields.maxMarks),
        weightage: Number(fields.weightage),
        date: fields.date
    });
    if (!existing) data.assessments.push(assessment);
    logActivity(data, `${existing ? 'Updated' : 'Added'} ${course.code} assessment "${assessment.name}"`);
    saveMockData(data);
    return assessment;
}

function deleteAssessment(assessmentId) {
    const data = loadMockData();
    const assessment = data.assessments.find(a => a.id === assessmentId);
    if (!assessment) throw new Error('This assessment no longer exists.');
    const course = data.courses.find(c => c.id === assessment.courseId);
    assertTeaches(course, data);

    data.assessments = data.assessments.filter(a => a.id !== assessmentId);
    data.results = data.results.filter(r => r.assessmentId !== assessmentId);
    logActivity(data, `Deleted ${course.code} assessment "${assessment.name}"`);
    saveMockData(data);
}

/**
 * Save marks for one assessment. A blank mark means "not graded",
 * so it removes any mark the student had.
 * @param {Object} marks - { studentId: number | '' }
 * @returns {{saved: number, cleared: number}} Only marks that really changed are counted
 */
function saveMarks(assessmentId, marks) {
    const data = loadMockData();
    const assessment = data.assessments.find(a => a.id === assessmentId);
    if (!assessment) throw new Error('This assessment no longer exists.');
    const course = data.courses.find(c => c.id === assessment.courseId);
    assertTeaches(course, data);

    const errors = {};
    Object.entries(marks).forEach(([studentId, value]) => {
        const problem = checkMarks(value, assessment.maxMarks);
        if (problem) errors[studentId] = problem;
    });
    assertValid(errors);

    const enrolled = getCourseStudents(course.id, data).map(s => s.id);
    let saved = 0;
    let cleared = 0;
    Object.entries(marks).filter(([studentId]) => enrolled.includes(studentId)).forEach(([studentId, value]) => {
        const result = data.results.find(r => r.assessmentId === assessmentId && r.studentId === studentId);
        if (value === '' || value === null) {
            if (result) { data.results = data.results.filter(r => r !== result); cleared++; }
            return;
        }
        const marksObtained = Number(value);
        if (result && result.marksObtained === marksObtained) return;
        const uploadedAt = new Date().toISOString();
        if (result) Object.assign(result, { marksObtained, uploadedAt });
        else data.results.push({ id: generateId('res'), assessmentId, studentId, marksObtained, uploadedAt });
        saved++;
    });

    if (saved || cleared) {
        logActivity(data, `Saved marks for ${course.code} "${assessment.name}"`);
        saveMockData(data);
    }
    return { saved, cleared };
}

/** Assessments whose date has passed but that still miss marks. */
function getPendingMarks(teacherId, data) {
    return getTeacherCourses(teacherId, data).flatMap(course => {
        const students = getCourseStudents(course.id, data);
        return data.assessments
            .filter(a => a.courseId === course.id && a.date <= todayISO())
            .map(assessment => ({
                course, assessment,
                missing: students.filter(s => !data.results.some(r => r.assessmentId === assessment.id && r.studentId === s.id)).length
            }))
            .filter(item => item.missing > 0);
    });
}

/**
 * Read marks from CSV text with the columns "Student ID" and "Marks".
 * @returns {{marks: Object, problems: string[]}}
 */
function readMarksCSV(text, students, maxMarks) {
    const rows = parseCSV(text);
    const heading = (rows[0] || []).map(cell => cell.toLowerCase());
    const idColumn = heading.findIndex(h => h === 'student id' || h === 'studentid');
    const marksColumn = heading.findIndex(h => h.startsWith('marks'));
    if (idColumn === -1 || marksColumn === -1) {
        throw new Error('The file needs a "Student ID" column and a "Marks" column.');
    }

    const marks = {};
    const problems = [];
    rows.slice(1).forEach(row => {
        const id = (row[idColumn] || '').toUpperCase();
        const value = row[marksColumn] ?? '';
        const student = students.find(s => s.studentId === id);
        const problem = student ? checkMarks(value, maxMarks) : 'This student is not in the course.';
        if (problem) problems.push(`${id || 'Row without an ID'}: ${problem}`);
        else if (value !== '') marks[student.id] = Number(value);
    });
    return { marks, problems };
}
