// ==========================================
// LANDING PAGE AND LOGIN
// ==========================================

const LOGIN_ROLES = {
    admin: { title: 'Administrator Login', icon: 'users', email: 'admin@university.edu', password: 'admin123' },
    teacher: { title: 'Teacher Login', icon: 'book', email: 'sarah.johnson@university.edu', password: 'teacher123' },
    student: { title: 'Student Login', icon: 'cap', email: 'david.wilson@student.edu', password: 'student123' }
};

let selectedRole = null;

/** False once the sample user is deleted, switched off or has a new password. */
function hasSampleAccount(role) {
    const sample = mockUsers.find(u => u.email === LOGIN_ROLES[role].email);
    return loadMockData().users.some(u => u.email === sample.email && u.active !== false && u.passwordHash === sample.passwordHash);
}

document.addEventListener('DOMContentLoaded', () => {
    const user = getCurrentUser();
    if (user) {
        goToDashboard(user.role);
        return;
    }
    const { siteName } = loadMockData().settings;
    document.title = siteName;
    setText('site-name', siteName);
    byId('landing-note').hidden = !Object.keys(LOGIN_ROLES).some(hasSampleAccount);
    drawIcons();

    document.querySelectorAll('.role-card').forEach(card => {
        card.addEventListener('click', () => selectRole(card.dataset.role));
    });
    byId('back-button').addEventListener('click', showRoles);
    byId('demo-button').addEventListener('click', () => {
        byId('email').value = LOGIN_ROLES[selectedRole].email;
        byId('password').value = LOGIN_ROLES[selectedRole].password;
        byId('login-submit').focus();
    });
    byId('show-password').addEventListener('click', event => {
        const input = byId('password');
        const show = input.type === 'password';
        input.type = show ? 'text' : 'password';
        event.target.textContent = show ? 'Hide' : 'Show';
        event.target.setAttribute('aria-pressed', String(show));
    });
    byId('login-form').addEventListener('submit', handleLogin);
});

function selectRole(role) {
    selectedRole = role;
    const config = LOGIN_ROLES[role];
    document.body.dataset.role = role;
    setText('login-title', config.title);
    byId('login-icon').className = `role-icon ${role}-bg`;
    setHtml('login-icon', icon(config.icon));
    setHtml('demo-text', html`${config.email}<br>${config.password}`);
    byId('demo-account').hidden = !hasSampleAccount(role);
    byId('landing-page').hidden = true;
    byId('login-page').hidden = false;
    byId('email').focus();
}

function showRoles() {
    const role = selectedRole;
    byId('login-form').reset();
    byId('login-error').hidden = true;
    delete document.body.dataset.role;
    byId('login-page').hidden = true;
    byId('landing-page').hidden = false;
    document.querySelector(`.role-card[data-role="${role}"]`).focus();
}

async function handleLogin(event) {
    event.preventDefault();
    const button = byId('login-submit');
    const errorBox = byId('login-error');
    errorBox.hidden = true;
    button.disabled = true;
    button.textContent = 'Signing in...';
    try {
        const email = byId('email').value.trim();
        const password = byId('password').value;
        if (!isValidEmail(email)) throw new Error('Enter a valid email address.');
        if (!password) throw new Error('Enter your password.');
        const user = await login(email, password, selectedRole);
        goToDashboard(user.role);
    } catch (error) {
        errorBox.textContent = error.message;
        errorBox.hidden = false;
        button.disabled = false;
        button.textContent = 'Sign In';
    }
}
