startPage('admin', currentUser => {
    const dialog = byId('user-dialog');
    const form = byId('user-form');
    let editingId = null;

    function drawUsers() {
        const data = loadMockData();
        const role = byId('role-filter').value;
        const status = byId('status-filter').value;
        const term = byId('search-user').value.trim().toLowerCase();

        const users = data.users.filter(u =>
            (!role || u.role === role) &&
            (!status || (u.active !== false) === (status === 'active')) &&
            (!term || `${fullName(u)} ${u.email} ${u.studentId || ''} ${u.employeeId || ''}`.toLowerCase().includes(term)));

        setText('user-count', `${users.length} of ${plural(data.users.length, 'user')}`);
        setRows('users-table', users.map(u => html`
            <tr>
                <td><strong>${fullName(u)}</strong>${u.id === currentUser.id && html` <span class="badge badge-neutral">You</span>`}</td>
                <td>${u.email}</td>
                <td><span class="badge badge-${u.role}">${capitalizeFirst(u.role)}</span></td>
                <td>${u.studentId || u.employeeId || '-'}</td>
                <td><span class="badge badge-${u.active === false ? 'neutral' : 'success'}">${u.active === false ? 'Switched off' : 'Active'}</span></td>
                <td><div class="action-buttons">
                    <button type="button" class="btn-icon" data-action="edit" data-id="${u.id}" aria-label="Edit ${fullName(u)}" title="Edit">${icon('edit')}</button>
                    <button type="button" class="btn-icon danger" data-action="delete" data-id="${u.id}" aria-label="Delete ${fullName(u)}" title="Delete">${icon('trash')}</button>
                </div></td>
            </tr>`), 'No users match these filters.');
    }

    function showRoleFields() {
        const role = form.elements.role.value;
        byId('teacher-fields').hidden = role !== 'teacher';
        byId('student-fields').hidden = role !== 'student';
        if (!editingId && role !== 'admin' && role) {
            const field = form.elements[role === 'teacher' ? 'employeeId' : 'studentId'];
            if (!field.value) field.value = suggestNextId(role, loadMockData());
        }
    }

    function openForm(user) {
        editingId = user ? user.id : null;
        form.reset();
        clearErrors(form);
        fillForm(form, user ? { ...user, active: user.active !== false } : { active: true, enrollmentYear: new Date().getFullYear() });
        setText('user-dialog-title', user ? `Edit ${fullName(user)}` : 'Add New User');
        setText('password-hint', user ? 'Leave blank to keep the current password.' : 'At least 8 characters, with a letter and a number.');
        setText('role-hint', user ? 'The role cannot be changed.' : 'This cannot be changed later.');
        form.elements.role.disabled = Boolean(user);
        showRoleFields();
        dialog.showModal();
    }

    async function removeUser(user) {
        const data = loadMockData();
        const problem = getAdminProblem(user, data, 'delete');
        if (problem) { showToast(problem, 'error'); return; }
        const confirmed = await confirmDialog({
            title: `Delete ${fullName(user)}?`,
            message: `${describeUserDeletion(user.id, data)} This cannot be undone. To keep the records, edit the user and switch the account off instead.`,
            confirmText: 'Delete user', danger: true
        });
        if (confirmed && attempt(() => deleteUser(user.id))) {
            showToast(`${fullName(user)} was deleted.`, 'success');
            drawUsers();
            notifyChange();
        }
    }

    byId('users-table').addEventListener('click', event => {
        const button = event.target.closest('[data-action]');
        if (!button) return;
        const user = loadMockData().users.find(u => u.id === button.dataset.id);
        if (button.dataset.action === 'edit') openForm(user);
        else removeUser(user);
    });

    onSubmit(form, async fields => {
        const wasEditing = Boolean(editingId);
        const user = await saveUser(fields, editingId);
        dialog.close();
        showToast(`${fullName(user)} was ${wasEditing ? 'updated' : 'added'}.`, 'success');
        drawUsers();
        notifyChange();
    });

    byId('add-user').addEventListener('click', () => openForm(null));
    form.elements.role.addEventListener('change', showRoleFields);
    ['role-filter', 'status-filter', 'search-user'].forEach(id => byId(id).addEventListener('input', drawUsers));
    byId('export-users').addEventListener('click', () => {
        const rows = loadMockData().users.map(u => [fullName(u), u.email, u.role, u.studentId || u.employeeId || '', u.active === false ? 'Switched off' : 'Active']);
        downloadFile('users.csv', toCSV([['Name', 'Email', 'Role', 'ID', 'Status'], ...rows]), 'text/csv');
    });

    drawUsers();
    if (location.hash === '#add') openForm(null);
});
