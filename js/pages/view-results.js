startPage('student', user => {
    const data = loadMockData();
    const summary = getStudentSummary(user.id, data);

    setStats('stats', [
        { icon: 'check', tone: 'student', label: 'Average', value: percentText(summary.percentage), note: summary.letter ? `Grade ${summary.letter}` : 'Nothing graded yet' },
        { icon: 'award', tone: 'admin', label: 'CGPA', value: summary.cgpa ?? '-', note: 'Weighted by credits' },
        { icon: 'book', tone: 'teacher', label: 'Courses Graded', value: `${summary.coursesGraded} of ${summary.results.length}`, note: plural(summary.creditsGraded, 'credit') },
        { icon: 'file', tone: 'student', label: 'Assessments', value: summary.assessmentsGraded, note: 'Graded so far' }
    ]);

    setHtml('course-results', summary.results.length ? summary.results.map(({ course, items, letter, percentage, gradedWeight }, index) => html`
        <section class="card">
            <div class="card-header">
                <div>
                    <h2>${courseTitle(course)}</h2>
                    <p class="subtitle">${plural(course.credits, 'credit')}, ${semesterLabel(course.semester, course.academicYear)}${letter && `. Based on ${gradedWeight}% of the course.`}</p>
                </div>
                <div class="course-grade-display">
                    <span class="grade-large grade-${letter || 'none'}">${letter || '-'}</span>
                    <span class="muted">${percentage === null ? 'Not graded' : `${percentage}%`}</span>
                </div>
            </div>
            <div class="card-body">
                ${items.length ? html`
                    <table class="data-table">
                        <thead><tr><th>Assessment</th><th>Type</th><th>Marks</th><th>Percentage</th><th>Weightage</th><th>Grade</th></tr></thead>
                        <tbody id="results-${index}"></tbody>
                    </table>` : emptyState('No assessments yet.')}
            </div>
        </section>`) : emptyState('You are not enrolled in any course yet.'));

    summary.results.forEach(({ items }, index) => {
        if (!items.length) return;
        setRows(`results-${index}`, items.map(({ assessment, result, percentage, letter }) => html`
            <tr>
                <td><strong>${assessment.name}</strong></td>
                <td>${ASSESSMENT_TYPES[assessment.type]}</td>
                <td>${result ? `${result.marksObtained}/${assessment.maxMarks}` : '-'}</td>
                <td>${percentage === null ? '-' : `${percentage}%`}</td>
                <td>${assessment.weightage}%</td>
                <td>${gradeBadge(letter)}</td>
            </tr>`), '');
    });
});
