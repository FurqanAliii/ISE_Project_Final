// ==========================================
// AUTHENTICATION
//
// The session stores only the user's ID. Their role is read from the
// saved data on every page, so editing the session cannot change it.
//
// This is still a browser-only prototype. Someone who can edit the
// browser's storage can edit the data itself. Real protection needs a
// server that checks every request. See "Known limits" in README.md.
// ==========================================

const SESSION_KEY = 'portalSession';
const HASH_ROUNDS = 100000;

const DASHBOARDS = {
    admin: 'admin-dashboard.html',
    teacher: 'teacher-dashboard.html',
    student: 'student-dashboard.html'
};

const toHex = bytes => Array.from(new Uint8Array(bytes), b => b.toString(16).padStart(2, '0')).join('');

/** Hash a password with PBKDF2, so the password itself is never stored. */
async function hashPassword(password, salt) {
    if (!globalThis.crypto || !crypto.subtle) {
        throw new Error('This browser blocks secure sign-in here. Open index.html directly, or use https or localhost.');
    }
    const encoder = new TextEncoder();
    const key = await crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, ['deriveBits']);
    const bits = await crypto.subtle.deriveBits(
        { name: 'PBKDF2', hash: 'SHA-256', salt: encoder.encode(salt), iterations: HASH_ROUNDS }, key, 256
    );
    return toHex(bits);
}

/** Make a new random salt and hash for a password. */
async function createCredentials(password) {
    const passwordSalt = toHex(crypto.getRandomValues(new Uint8Array(16)));
    return { passwordSalt, passwordHash: await hashPassword(password, passwordSalt) };
}

async function passwordMatches(user, password) {
    return (await hashPassword(password, user.passwordSalt)) === user.passwordHash;
}

/**
 * Sign a user in.
 * @param {string} role - The role chosen on the landing page
 * @returns {Promise<Object>} The signed-in user. Throws an Error with a readable message if refused.
 */
async function login(email, password, role) {
    const user = loadMockData().users.find(u => u.email.toLowerCase() === email.trim().toLowerCase());

    if (!user || !(await passwordMatches(user, password))) {
        throw new Error('Wrong email or password. Please try again.');
    }
    if (user.active === false) {
        throw new Error('This account is switched off. Ask an administrator to turn it back on.');
    }
    if (role && user.role !== role) {
        throw new Error(`This is ${user.role === 'admin' ? 'an administrator' : `a ${user.role}`} account. Go back and choose that role.`);
    }
    if (!canKeepData()) {
        throw new Error('This browser is blocking saved data, so you cannot stay signed in. Allow site data or leave private mode.');
    }
    writeStore(SESSION_KEY, JSON.stringify({ userId: user.id }));
    return user;
}

/** The signed-in user, or null. Switched-off and deleted accounts count as signed out. */
function getCurrentUser(data = loadMockData()) {
    try {
        const session = JSON.parse(readStore(SESSION_KEY));
        return data.users.find(u => u.id === session.userId && u.active !== false) || null;
    } catch (e) {
        return null;
    }
}

const isInPagesFolder = () => window.location.pathname.includes('/pages/');

function goToLogin() {
    window.location.replace(isInPagesFolder() ? '../index.html' : 'index.html');
}

function goToDashboard(role) {
    window.location.replace((isInPagesFolder() ? '' : 'pages/') + DASHBOARDS[role]);
}

/**
 * Make sure the visitor may see this page.
 * @param {string|null} requiredRole - null allows any signed-in user
 * @returns {Object|null} The user, or null after sending them elsewhere
 */
function checkAuth(requiredRole) {
    const user = getCurrentUser();
    if (!user) {
        goToLogin();
        return null;
    }
    if (requiredRole && user.role !== requiredRole) {
        goToDashboard(user.role);
        return null;
    }
    return user;
}

function logout() {
    removeStore(SESSION_KEY);
    goToLogin();
}

/** Change the signed-in user's own password. */
async function changePassword(currentPassword, newPassword, repeatPassword) {
    const user = getCurrentUser();
    const errors = {};
    if (!(await passwordMatches(user, currentPassword))) errors.currentPassword = 'This is not your current password.';
    const problem = checkPassword(newPassword);
    if (problem) errors.newPassword = problem;
    else if (newPassword === currentPassword) errors.newPassword = 'Choose a password you are not using now.';
    if (newPassword !== repeatPassword) errors.repeatPassword = 'The two passwords do not match.';
    assertValid(errors);

    const credentials = await createCredentials(newPassword);
    const data = loadMockData();
    Object.assign(data.users.find(u => u.id === user.id), credentials, { updatedAt: new Date().toISOString() });
    logActivity(data, 'Changed their password');
    saveMockData(data);
}
