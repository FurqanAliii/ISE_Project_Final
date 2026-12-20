// ==========================================
// USER ACCOUNTS
// ==========================================

const ROLE_FIELDS = {
    admin: [],
    teacher: ['department', 'employeeId'],
    student: ['studentId', 'enrollmentYear', 'program']
};

function getUsersByRole(role, data) {
    return data.users.filter(u => u.role === role);
}

/** Suggest the next free ID, e.g. S2024006 or T004. */
function suggestNextId(role, data) {
    if (role === 'teacher') {
        const numbers = getUsersByRole('teacher', data).map(u => Number((u.employeeId || '').slice(1)) || 0);
        return `T${String(Math.max(0, ...numbers) + 1).padStart(3, '0')}`;
    }
    const year = String(new Date().getFullYear());
    const numbers = getUsersByRole('student', data)
        .filter(u => (u.studentId || '').startsWith(`S${year}`))
        .map(u => Number(u.studentId.slice(5)) || 0);
    return `S${year}${String(Math.max(0, ...numbers) + 1).padStart(3, '0')}`;
}

/**
 * Create a user, or update one when userId is given.
 * On update, a blank password keeps the old one and the role cannot change.
 */
async function saveUser(fields, userId) {
    const credentials = fields.password && !checkPassword(fields.password)
        ? await createCredentials(fields.password)
        : null;

    const data = loadMockData();
    const existing = userId ? data.users.find(u => u.id === userId) : null;
    if (userId && !existing) throw new Error('This user no longer exists.');
    if (existing) fields = { ...fields, role: existing.role };

    const errors = validateUser(fields, data, existing);
    if (existing && fields.active === false) {
        const problem = getAdminProblem(existing, data, 'switch off');
        if (problem) errors.active = problem;
    }
    assertValid(errors);

    const now = new Date().toISOString();
    const user = existing || { id: generateId('user'), role: fields.role, createdAt: now };
    Object.assign(user, {
        firstName: fields.firstName,
        lastName: fields.lastName,
        email: fields.email.toLowerCase(),
        active: fields.active !== false,
        updatedAt: now
    }, credentials);
    ROLE_FIELDS[user.role].forEach(name => {
        user[name] = name === 'enrollmentYear' ? Number(fields[name]) : fields[name];
    });

    if (!existing) data.users.push(user);
    logActivity(data, `${existing ? 'Updated' : 'Added'} ${user.role} ${fullName(user)}`);
    saveMockData(data);
    return user;
}

/** Stop the portal from losing its administrators. */
function getAdminProblem(user, data, action) {
    const current = getCurrentUser(data);
    if (current && current.id === user.id) return `You cannot ${action} your own account.`;
    const otherAdmins = data.users.filter(u => u.role === 'admin' && u.active !== false && u.id !== user.id);
    if (user.role === 'admin' && !otherAdmins.length) return `You cannot ${action} the only administrator.`;
    return '';
}

/** Describe what deleting a user also removes. */
function describeUserDeletion(userId, data) {
    const user = data.users.find(u => u.id === userId);
    if (user.role === 'teacher') {
        const count = data.courses.filter(c => c.teacherId === userId).length;
        return count ? `${plural(count, 'course')} will have no teacher until you choose a new one.` : 'They teach no courses.';
    }
    if (user.role === 'student') {
        const count = list => list.filter(item => item.studentId === userId).length;
        return `This also deletes ${plural(count(data.enrollments), 'enrolment')}, ` +
            `${plural(count(data.results), 'mark')} and ${plural(count(data.attendance), 'attendance record')}.`;
    }
    return '';
}

/** Delete a user together with everything that points to them. */
function deleteUser(userId) {
    const data = loadMockData();
    const user = data.users.find(u => u.id === userId);
    if (!user) throw new Error('This user no longer exists.');
    const problem = getAdminProblem(user, data, 'delete');
    if (problem) throw new Error(problem);

    data.users = data.users.filter(u => u.id !== userId);
    ['enrollments', 'results', 'attendance'].forEach(name => {
        data[name] = data[name].filter(item => item.studentId !== userId);
    });
    data.courses.forEach(course => {
        if (course.teacherId === userId) course.teacherId = '';
    });
    delete data.seen[userId];
    logActivity(data, `Deleted ${user.role} ${fullName(user)}`);
    saveMockData(data);
}
