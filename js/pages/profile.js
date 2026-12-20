startPage(null, user => {
    const details = {
        admin: [],
        teacher: [['Employee ID', user.employeeId], ['Department', user.department]],
        student: [['Student ID', user.studentId], ['Program', user.program], ['Enrolment Year', user.enrollmentYear]]
    };
    setHtml('profile-details', [
        ['Name', fullName(user)],
        ['Email', user.email],
        ['Role', capitalizeFirst(user.role)],
        ...details[user.role],
        ['Member since', formatDate(user.createdAt)]
    ].map(([label, value]) => html`
        <div class="info-item"><span class="info-label">${label}</span><span class="info-value">${value}</span></div>`));

    const form = byId('password-form');
    onSubmit(form, async ({ currentPassword, newPassword, repeatPassword }) => {
        await changePassword(currentPassword, newPassword, repeatPassword);
        form.reset();
        showToast('Your password was changed.', 'success');
    });
});
