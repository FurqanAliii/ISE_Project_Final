// ==========================================
// UTILITY FUNCTIONS
// Small helpers with no knowledge of the portal's data.
// ==========================================

/** Marks a string as HTML that is already safe to insert. Only html`` creates these. */
class SafeHtml {
    constructor(text) { this.text = text; }
    toString() { return this.text; }
}

/**
 * Escape text so it can never be read as HTML.
 * @param {*} value
 * @returns {string}
 */
function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, ch => (
        { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]
    ));
}

/**
 * Template tag that escapes every value put into it.
 * Usage: html`<td>${user.firstName}</td>`
 * Nested html`` results (and arrays of them) are inserted as they are.
 */
function html(strings, ...values) {
    const render = value => {
        if (Array.isArray(value)) return value.map(render).join('');
        if (value instanceof SafeHtml) return value.text;
        if (value === null || value === undefined || value === false) return '';
        return escapeHtml(value);
    };
    return new SafeHtml(strings.reduce((out, part, i) => out + render(values[i - 1]) + part));
}

/** Today's date as YYYY-MM-DD in the user's own time zone. */
function todayISO() {
    const now = new Date();
    const pad = n => String(n).padStart(2, '0');
    return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/** True when the text is a real calendar date written YYYY-MM-DD. */
function isISODate(text) {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text || '');
    if (!match) return false;
    const [, y, m, d] = match.map(Number);
    const date = new Date(y, m - 1, d);
    return date.getFullYear() === y && date.getMonth() === m - 1 && date.getDate() === d;
}

/**
 * Format a date for reading, e.g. "Sep 3, 2024".
 * Plain dates are read as local days, so they never shift with the time zone.
 * @param {string} value - YYYY-MM-DD or a full ISO timestamp
 */
function formatDate(value) {
    const date = isISODate(value) ? new Date(`${value}T00:00:00`) : new Date(value);
    if (isNaN(date)) return '-';
    return date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
}

/** Format a timestamp with its time, e.g. "Sep 3, 2024, 9:30 AM". */
function formatDateTime(value) {
    const date = new Date(value);
    if (isNaN(date)) return '-';
    return date.toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' });
}

function capitalizeFirst(text) {
    return text ? text.charAt(0).toUpperCase() + text.slice(1) : '';
}

/** plural(1, 'student') -> "1 student", plural(2, 'student') -> "2 students" */
function plural(count, word, many = `${word}s`) {
    return `${count} ${count === 1 ? word : many}`;
}

function fullName(person) {
    return person ? `${person.firstName} ${person.lastName}` : '';
}

let idCounter = 0;
/** Create an ID that is unique even when many are made in the same millisecond. */
function generateId(prefix) {
    idCounter += 1;
    return `${prefix}-${Date.now().toString(36)}-${idCounter}-${Math.random().toString(36).slice(2, 7)}`;
}

/**
 * Turn rows into CSV text.
 * Quotes are escaped, and a leading = + - @ is neutralised so that
 * Excel never runs a cell as a formula.
 * @param {Array<Array>} rows - The first row holds the headings
 */
function toCSV(rows) {
    return rows.map(row => row.map(cell => {
        let text = String(cell ?? '');
        if (typeof cell === 'string' && /^[=+\-@\t\r]/.test(text)) text = `'${text}`;
        return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
    }).join(',')).join('\r\n');
}

/**
 * Read CSV text into rows, with support for quoted cells.
 * @param {string} text
 * @returns {Array<Array<string>>}
 */
function parseCSV(text) {
    const rows = [];
    let row = [];
    let cell = '';
    let quoted = false;
    const source = text.replace(/^\uFEFF/, '');

    for (let i = 0; i < source.length; i++) {
        const ch = source[i];
        if (quoted) {
            if (ch === '"' && source[i + 1] === '"') { cell += '"'; i++; }
            else if (ch === '"') quoted = false;
            else cell += ch;
        } else if (ch === '"') {
            quoted = true;
        } else if (ch === ',') {
            row.push(cell.trim()); cell = '';
        } else if (ch === '\n' || ch === '\r') {
            if (ch === '\r' && source[i + 1] === '\n') i++;
            row.push(cell.trim()); rows.push(row); row = []; cell = '';
        } else {
            cell += ch;
        }
    }
    if (cell !== '' || row.length) { row.push(cell.trim()); rows.push(row); }
    return rows.filter(r => r.some(c => c !== ''));
}
