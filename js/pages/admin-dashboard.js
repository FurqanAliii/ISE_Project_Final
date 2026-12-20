startPage('admin', user => {
    const data = loadMockData();
    const count = role => getUsersByRole(role, data).length;

    setText('user-name', fullName(user));
    setStats('stats', [
        { icon: 'users', tone: 'admin', label: 'Admins', value: count('admin'), note: 'System administrators' },
        { icon: 'book', tone: 'teacher', label: 'Teachers', value: count('teacher'), note: `${plural(new Set(data.courses.map(c => c.teacherId).filter(Boolean)).size, 'teacher')} with courses` },
        { icon: 'cap', tone: 'student', label: 'Students', value: count('student'), note: plural(data.enrollments.filter(e => e.status === 'active').length, 'enrolment') },
        { icon: 'layers', tone: 'admin', label: 'Courses', value: data.courses.length, note: 'All semesters' }
    ]);

    const newest = [...data.users].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 5);
    setRows('recent-users', newest.map(u => html`
        <tr>
            <td>${fullName(u)}</td>
            <td>${u.email}</td>
            <td><span class="badge badge-${u.role}">${capitalizeFirst(u.role)}</span></td>
            <td>${formatDate(u.createdAt)}</td>
        </tr>`), 'No users yet.');

    const bySemester = SEMESTERS.map(name => ({ name, count: data.courses.filter(c => c.semester === name).length }));
    const most = Math.max(1, ...bySemester.map(s => s.count));
    setHtml('course-distribution', bySemester.map(s => html`
        <div class="bar-row">
            <span class="bar-label">${s.name}</span>
            <span class="bar-track"><span class="bar" style="width: ${(s.count / most) * 100}%"></span></span>
            <span class="bar-value">${s.count}</span>
        </div>`));

    const alerts = getAdminNotifications(data);
    setHtml('attention-list', alerts.length
        ? html`<ul class="plain-list">${alerts.slice(0, 6).map(a => html`
            <li><span class="status-dot tone-${a.tone}"></span><a href="${a.link}">${a.text}</a></li>`)}</ul>`
        : emptyState('Every course has a teacher and students.'));

    setHtml('activity-list', data.activity.length
        ? html`<ul class="plain-list">${data.activity.slice(0, 8).map(item => html`
            <li><span><strong>${item.who}</strong> ${item.text.charAt(0).toLowerCase() + item.text.slice(1)}<small>${formatDateTime(item.at)}</small></span></li>`)}</ul>`
        : emptyState('Changes made in the portal will be listed here.'));
});
