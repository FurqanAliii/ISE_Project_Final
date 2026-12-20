startPage('student', user => {
    const data = loadMockData();
    const summary = getStudentSummary(user.id, data);
    const details = [
        ['Student', fullName(user)],
        ['Student ID', user.studentId],
        ['Program', user.program],
        ['Enrolled', user.enrollmentYear]
    ];

    setText('transcript-site', data.settings.siteName);
    setHtml('transcript-details', details.map(([label, value]) => html`
        <div class="info-item"><span class="info-label">${label}</span><span class="info-value">${value}</span></div>`));
    setRows('transcript-rows', summary.results.map(r => html`
        <tr>
            <td><strong>${r.course.code}</strong></td>
            <td>${r.course.name}</td>
            <td>${semesterLabel(r.course.semester, r.course.academicYear)}</td>
            <td>${r.course.credits}</td>
            <td>${r.percentage === null ? '-' : `${r.percentage}%`}</td>
            <td>${r.letter || 'Not graded'}</td>
            <td>${r.points === null ? '-' : r.points.toFixed(1)}</td>
        </tr>`), 'No courses yet.');
    setHtml('transcript-totals', [
        ['Credits graded', summary.creditsGraded],
        ['Average', percentText(summary.percentage)],
        ['CGPA', summary.cgpa ?? 'Not graded']
    ].map(([label, value]) => html`
        <div class="info-item"><span class="info-label">${label}</span><span class="info-value">${value}</span></div>`));
    setText('transcript-date', `Generated on ${formatDate(todayISO())}. Grades cover the work marked so far. This is not an official document.`);

    byId('print-transcript').hidden = isEmbedded;
    byId('print-transcript').addEventListener('click', () => window.print());
    byId('download-transcript').addEventListener('click', () => {
        const line = '-'.repeat(60);
        const text = [
            data.settings.siteName.toUpperCase(), 'TRANSCRIPT (UNOFFICIAL)', '',
            ...details.map(([label, value]) => `${label}: ${value}`), '', line,
            ...summary.results.map(r => `${courseTitle(r.course)} (${plural(r.course.credits, 'credit')}): ${r.letter ? `${r.letter}, ${r.percentage}%, ${r.points.toFixed(1)} points` : 'Not graded'}`),
            line, `Average: ${percentText(summary.percentage)}`, `CGPA: ${summary.cgpa ?? 'Not graded'}`, '',
            byId('transcript-date').textContent
        ].join('\r\n');
        downloadFile(`transcript-${user.studentId}.txt`, text);
    });
});
