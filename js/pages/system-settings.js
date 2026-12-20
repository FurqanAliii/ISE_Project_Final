startPage('admin', user => {
    const forms = ['general-form', 'academic-form', 'notification-form'].map(byId);

    function draw() {
        const data = loadMockData();
        forms.forEach(form => { clearErrors(form); fillForm(form, data.settings); });
        drawGradeScale(data.settings.passingGrade);
        setHtml('system-info', [
            ['Version', '2.0.0'],
            ['Users', data.users.length],
            ['Courses', data.courses.length],
            ['Attendance records', data.attendance.length],
            ['Marks', data.results.length],
            ['Data size', `${(new Blob([JSON.stringify(data)]).size / 1024).toFixed(1)} KB, in this browser`]
        ].map(([label, value]) => html`
            <div class="info-item"><span class="info-label">${label}</span><span class="info-value">${value}</span></div>`));
    }

    /** The table comes from the same list the grades are calculated with. */
    function drawGradeScale(passingGrade) {
        const rows = [];
        let top = 100;
        GRADE_BANDS.forEach(band => {
            const low = Math.max(band.min, passingGrade);
            if (low <= top) rows.push({ range: `${low}-${top}%`, letter: band.letter, points: band.points });
            top = Math.min(top, low - 1);
        });
        if (top >= 0) rows.push({ range: `0-${top}%`, letter: 'F', points: 0 });
        setRows('grade-scale', rows.map(r => html`
            <tr><td>${r.range}</td><td>${gradeBadge(r.letter)}</td><td>${r.points.toFixed(1)}</td></tr>`), '');
    }

    forms.forEach(form => onSubmit(form, fields => {
        assertValid(validateSettings(fields));
        ['minimumAttendance', 'passingGrade'].forEach(name => {
            if (name in fields) fields[name] = Number(fields[name]);
        });
        const data = loadMockData();
        Object.assign(data.settings, fields);
        logActivity(data, `Changed the ${form.dataset.label}`);
        saveMockData(data);
        draw();
        notifyChange();
        if (fields.siteName) document.querySelector('.topbar-title').textContent = fields.siteName;
        showToast('Settings saved.', 'success');
    }));

    byId('export-data').addEventListener('click', () => {
        downloadFile(`portal-backup-${todayISO()}.json`, JSON.stringify(loadMockData(), null, 2), 'application/json');
    });

    byId('import-data').addEventListener('click', () => byId('import-file').click());
    byId('import-file').addEventListener('change', async event => {
        const file = event.target.files[0];
        event.target.value = '';
        if (!file) return;
        let data;
        try {
            data = JSON.parse(await file.text());
        } catch (e) {
            showToast('This file is not a portal backup.', 'error');
            return;
        }
        const problem = checkDataShape(data);
        if (problem) { showToast(problem, 'error'); return; }
        const confirmed = await confirmDialog({
            title: 'Restore this backup?',
            message: `It holds ${plural(data.users.length, 'user')} and ${plural(data.courses.length, 'course')}. Everything in the portal now will be replaced.`,
            confirmText: 'Restore backup', danger: true
        });
        if (confirmed && attempt(() => saveMockData(data))) location.reload();
    });

    byId('reset-data').addEventListener('click', async () => {
        const confirmed = await confirmDialog({
            title: 'Reset to sample data?',
            message: 'All users, courses, marks and attendance you added will be replaced by the sample data. This cannot be undone.',
            confirmText: 'Reset data', danger: true
        });
        if (confirmed && attempt(resetData)) location.reload();
    });

    byId('clear-data').addEventListener('click', async () => {
        const confirmed = await confirmDialog({
            title: 'Delete all records?',
            message: 'Every user, course, mark and attendance record will be deleted, so you can start with an empty portal. Your own account and the settings are kept. This cannot be undone.',
            confirmText: 'Delete everything', danger: true
        });
        if (confirmed && attempt(() => clearRecords(user.id))) location.reload();
    });

    draw();
});
