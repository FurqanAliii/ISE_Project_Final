// ==========================================
// GRADE CALCULATION
// Every page uses these functions, so a grade is the same everywhere.
//
// Rules
// 1. Percentages are rounded to a whole number first, then graded.
// 2. Work that is not graded yet is left out. It never counts as zero.
// 3. A course grade is weighted by each assessment's weightage.
// 4. CGPA is weighted by each course's credits.
// 5. Anything below the passing grade in System Settings is an F.
// ==========================================

const GRADE_BANDS = [
    { min: 85, letter: 'A', points: 4.0 },
    { min: 80, letter: 'B', points: 3.7 },
    { min: 75, letter: 'B', points: 3.3 },
    { min: 70, letter: 'B', points: 3.0 },
    { min: 65, letter: 'C', points: 2.7 },
    { min: 60, letter: 'C', points: 2.3 },
    { min: 55, letter: 'C', points: 2.0 },
    { min: 50, letter: 'D', points: 1.7 },
    { min: 45, letter: 'D', points: 1.3 },
    { min: 0, letter: 'D', points: 1.0 }
];

/**
 * Grade a percentage.
 * @param {number|null} percentage - null means not graded yet
 * @returns {{percentage, letter, points}} letter is null when not graded
 */
function getGrade(percentage, passingGrade) {
    if (percentage === null || percentage === undefined) return { percentage: null, letter: null, points: null };
    const rounded = Math.round(percentage);
    if (rounded < passingGrade) return { percentage: rounded, letter: 'F', points: 0 };
    const band = GRADE_BANDS.find(b => rounded >= b.min);
    return { percentage: rounded, letter: band.letter, points: band.points };
}

/**
 * Work out a student's result in one course.
 * `percentage` covers only the work graded so far.
 */
function getCourseResult(studentId, course, data) {
    const passing = data.settings.passingGrade;
    let weighted = 0;
    let gradedWeight = 0;

    const items = data.assessments.filter(a => a.courseId === course.id).map(assessment => {
        const result = data.results.find(r => r.assessmentId === assessment.id && r.studentId === studentId) || null;
        const percentage = result ? (result.marksObtained / assessment.maxMarks) * 100 : null;
        if (result) {
            weighted += percentage * assessment.weightage;
            gradedWeight += assessment.weightage;
        }
        return { assessment, result, ...getGrade(percentage, passing) };
    });

    const exact = gradedWeight ? weighted / gradedWeight : null;
    return {
        course, items, exact, gradedWeight,
        gradedCount: items.filter(i => i.result).length,
        ...getGrade(exact, passing)
    };
}

/** Work out a student's overall average and CGPA, weighted by credits. */
function getStudentSummary(studentId, data) {
    const results = getStudentCourses(studentId, data).map(course => getCourseResult(studentId, course, data));
    const graded = results.filter(r => r.exact !== null);
    const credits = graded.reduce((sum, r) => sum + r.course.credits, 0);
    const average = credits ? graded.reduce((sum, r) => sum + r.exact * r.course.credits, 0) / credits : null;

    return {
        results,
        creditsEnrolled: results.reduce((sum, r) => sum + r.course.credits, 0),
        creditsGraded: credits,
        coursesGraded: graded.length,
        assessmentsGraded: results.reduce((sum, r) => sum + r.gradedCount, 0),
        cgpa: credits ? (graded.reduce((sum, r) => sum + r.points * r.course.credits, 0) / credits).toFixed(2) : null,
        ...getGrade(average, data.settings.passingGrade)
    };
}

/** "On track", "At risk" or "No data", from the two limits in System Settings. */
function getStanding(attendancePercentage, gradePercentage, data) {
    if (attendancePercentage === null && gradePercentage === null) return 'No data';
    const failing = gradePercentage !== null && gradePercentage < data.settings.passingGrade;
    return failing || isBelowMinimum(attendancePercentage, data) ? 'At risk' : 'On track';
}

/** Everything the report page shows for one course. */
function getCourseReport(course, data) {
    const mean = values => values.length ? Math.round(values.reduce((a, b) => a + b, 0) / values.length) : null;

    const rows = getCourseStudents(course.id, data).map(student => {
        const result = getCourseResult(student.id, course, data);
        const attendance = getCourseAttendance(student.id, course.id, data);
        return { student, result, attendance, standing: getStanding(attendance.percentage, result.percentage, data) };
    });
    const graded = rows.filter(r => r.result.percentage !== null);

    const distribution = { A: 0, B: 0, C: 0, D: 0, F: 0 };
    graded.forEach(r => { distribution[r.result.letter]++; });

    return {
        course, rows, distribution,
        gradedStudents: graded.length,
        averageGrade: mean(graded.map(r => r.result.exact)),
        attendance: getClassAttendance([course], data).percentage,
        passRate: graded.length ? Math.round((graded.filter(r => r.result.letter !== 'F').length / graded.length) * 100) : null
    };
}
