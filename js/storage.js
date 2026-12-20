// ==========================================
// STORAGE
// The only file that touches localStorage. Everything else goes
// through loadMockData() and saveMockData().
// ==========================================

const DATA_KEY = 'portalData';
const DATA_VERSION = 2;
const DATA_LISTS = ['users', 'courses', 'enrollments', 'assessments', 'results', 'attendance', 'activity'];
const ACTIVITY_LIMIT = 100;

// Used when the browser blocks localStorage (some private modes do).
const memoryStore = {};

function readStore(key) {
    try {
        return localStorage.getItem(key);
    } catch (e) {
        return memoryStore[key] ?? null;
    }
}

function writeStore(key, value) {
    try {
        localStorage.setItem(key, value);
    } catch (e) {
        if (e && e.name === 'QuotaExceededError') {
            throw new Error('Your browser storage is full, so this could not be saved.');
        }
        memoryStore[key] = value;
    }
}

function removeStore(key) {
    delete memoryStore[key];
    try { localStorage.removeItem(key); } catch (e) { /* nothing stored */ }
}

/** False when the browser will not keep anything between pages. */
function canKeepData() {
    try {
        localStorage.setItem('portalTest', '1');
        localStorage.removeItem('portalTest');
        return true;
    } catch (e) {
        return false;
    }
}

/** A fresh copy of the sample data. */
function getDefaultData() {
    return JSON.parse(JSON.stringify({
        version: DATA_VERSION,
        users: mockUsers,
        courses: mockCourses,
        enrollments: mockEnrollments,
        assessments: mockAssessments,
        results: mockResults,
        attendance: mockAttendance,
        activity: [],
        seen: {},
        settings: mockSettings
    }));
}

/**
 * Check that an object has the shape the portal expects.
 * @returns {string} An error message, or '' when the data is usable
 */
function checkDataShape(data) {
    if (!data || typeof data !== 'object') return 'This file does not contain portal data.';
    if (data.version !== DATA_VERSION) return 'This file comes from a different version of the portal.';
    const missing = DATA_LISTS.filter(name => !Array.isArray(data[name]));
    if (missing.length) return `This file is missing: ${missing.join(', ')}.`;
    if (!data.settings || typeof data.settings !== 'object') return 'This file is missing: settings.';
    const isComplete = u => u && u.id && u.email && u.firstName && u.lastName && u.createdAt &&
        u.passwordHash && u.passwordSalt && ['admin', 'teacher', 'student'].includes(u.role);
    if (!data.users.every(isComplete)) return 'Some users in this file are incomplete.';
    if (!data.users.some(u => u.role === 'admin' && u.active !== false)) {
        return 'This file has no active administrator, so nobody could sign in to manage it.';
    }
    return '';
}

/**
 * Load all portal data. Returns a new copy every time, so changes
 * only count once they are passed to saveMockData().
 * @returns {Object}
 */
function loadMockData() {
    const stored = readStore(DATA_KEY);
    if (stored) {
        try {
            const data = JSON.parse(stored);
            if (!checkDataShape(data)) {
                data.seen = data.seen || {};
                data.settings = { ...mockSettings, ...data.settings };
                return data;
            }
        } catch (e) {
            console.error('Saved data could not be read, using the sample data:', e);
        }
    }
    return getDefaultData();
}

/** Save all portal data. Throws an Error with a readable message if it fails. */
function saveMockData(data) {
    writeStore(DATA_KEY, JSON.stringify(data));
}

/** Put the sample data back. */
function resetData() {
    saveMockData(getDefaultData());
}

/** Remove every record except one administrator and the settings. */
function clearRecords(keepUserId) {
    const data = loadMockData();
    data.users = data.users.filter(u => u.id === keepUserId);
    ['courses', 'enrollments', 'assessments', 'results', 'attendance', 'activity'].forEach(name => { data[name] = []; });
    data.seen = {};
    saveMockData(data);
}

/** Add a line to the activity log. The caller still has to save the data. */
function logActivity(data, text) {
    const user = getCurrentUser(data);
    data.activity.unshift({
        id: generateId('log'),
        at: new Date().toISOString(),
        who: user ? fullName(user) : 'System',
        text
    });
    data.activity.length = Math.min(data.activity.length, ACTIVITY_LIMIT);
}
