// ==========================================
// UI HELPERS
// Messages, dialogs, forms and tables shared by every page.
// ==========================================

const byId = id => document.getElementById(id);

/** Insert content made with html``. Plain strings are escaped first. */
function setHtml(target, content) {
    const element = typeof target === 'string' ? byId(target) : target;
    element.innerHTML = html`${content}`;
    return element;
}

function setText(id, text) {
    byId(id).textContent = text;
}

// ---------- Messages ----------

let toastTimer;
/** @param {string} type - success, error, warning or info */
function showToast(message, type = 'info') {
    let toast = byId('toast');
    if (!toast) {
        toast = document.createElement('div');
        toast.id = 'toast';
        toast.setAttribute('role', 'status');
    }
    // An open dialog sits above the page, so the message has to go inside it.
    const openDialogs = document.querySelectorAll('dialog[open]');
    (openDialogs[openDialogs.length - 1] || document.body).appendChild(toast);

    toast.textContent = message;
    toast.className = `toast ${type}`;
    void toast.offsetWidth; // restart the slide-in
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('show'), type === 'error' ? 6000 : 3500);
}

// ---------- Dialogs ----------

/**
 * Ask the user to confirm something.
 * @param {Object} options - { title, message, confirmText, danger }
 * @returns {Promise<boolean>}
 */
function confirmDialog({ title, message, confirmText = 'Confirm', danger = false }) {
    return new Promise(resolve => {
        const dialog = document.createElement('dialog');
        dialog.className = 'modal modal-small';
        dialog.setAttribute('aria-labelledby', 'confirm-title');
        setHtml(dialog, html`
            <div class="modal-body">
                <h2 id="confirm-title">${title}</h2>
                <p>${message}</p>
                <div class="form-actions">
                    <button type="button" class="btn btn-secondary" value="no">Cancel</button>
                    <button type="button" class="btn ${danger ? 'btn-danger' : 'btn-primary'}" value="yes">${confirmText}</button>
                </div>
            </div>`);
        dialog.addEventListener('click', e => {
            const button = e.target.closest('button');
            if (button) dialog.close(button.value);
        });
        dialog.addEventListener('close', () => {
            dialog.remove();
            resolve(dialog.returnValue === 'yes');
        });
        document.body.appendChild(dialog);
        dialog.showModal();
    });
}

/** Show text with a Copy button. Used where the browser blocks downloads. */
function showTextDialog(title, text) {
    const dialog = document.createElement('dialog');
    dialog.className = 'modal';
    dialog.setAttribute('aria-label', title);
    setHtml(dialog, html`
        <div class="modal-header"><h2>${title}</h2><button type="button" class="btn-close" aria-label="Close">${icon('x')}</button></div>
        <div class="modal-body">
            <p class="form-text">Downloads are blocked in this preview, so here is the file's content.</p>
            <textarea class="form-input file-text" readonly rows="12" aria-label="File content">${text}</textarea>
            <div class="form-actions"><button type="button" class="btn btn-primary" data-copy>Copy</button></div>
        </div>`);
    dialog.querySelector('.btn-close').addEventListener('click', () => dialog.close());
    dialog.querySelector('[data-copy]').addEventListener('click', async () => {
        const area = dialog.querySelector('textarea');
        area.select();
        try {
            await navigator.clipboard.writeText(text);
            showToast('Copied.', 'success');
        } catch (e) {
            showToast('The text is selected. Press Ctrl+C to copy it.', 'info');
        }
    });
    dialog.addEventListener('close', () => dialog.remove());
    document.body.appendChild(dialog);
    dialog.showModal();
}

/** Connect every close and cancel button inside the page's own dialogs. */
function setUpDialogs() {
    document.querySelectorAll('dialog').forEach(dialog => {
        dialog.querySelectorAll('[data-close]').forEach(button => {
            button.addEventListener('click', () => dialog.close());
        });
    });
}

// ---------- Forms ----------

/** Read a form into an object. Text is trimmed, passwords are not. */
function readForm(form) {
    const fields = {};
    form.querySelectorAll('[name]').forEach(input => {
        if (input.type === 'checkbox') fields[input.name] = input.checked;
        else fields[input.name] = input.type === 'password' ? input.value : input.value.trim();
    });
    return fields;
}

function fillForm(form, values) {
    form.querySelectorAll('[name]').forEach(input => {
        if (!(input.name in values)) return;
        if (input.type === 'checkbox') input.checked = Boolean(values[input.name]);
        else input.value = values[input.name] ?? '';
    });
}

function clearErrors(form) {
    form.querySelectorAll('.error-message').forEach(el => el.remove());
    form.querySelectorAll('[aria-invalid]').forEach(el => {
        el.removeAttribute('aria-invalid');
        el.removeAttribute('aria-describedby');
    });
}

/** Show each message under its own field and move to the first one. */
function showErrors(form, errors) {
    clearErrors(form);
    let first = null;
    Object.entries(errors).forEach(([name, message]) => {
        const input = form.querySelector(`[name="${name}"]`);
        if (!input) { showToast(message, 'error'); return; }
        const note = document.createElement('span');
        note.className = 'error-message';
        note.id = `${name}-error`;
        note.textContent = message;
        input.setAttribute('aria-invalid', 'true');
        input.setAttribute('aria-describedby', note.id);
        input.closest('.form-group').appendChild(note);
        first = first || input;
    });
    if (first) first.focus();
}

/**
 * Run a save when a form is submitted: shows field errors, blocks
 * double clicks and reports anything that goes wrong.
 * @param {Function} action - Receives the form's fields, may be async
 */
function onSubmit(form, action) {
    form.noValidate = true;
    form.addEventListener('submit', async event => {
        event.preventDefault();
        const button = form.querySelector('[type="submit"]');
        if (button.disabled) return;
        clearErrors(form);
        button.disabled = true;
        try {
            await action(readForm(form));
        } catch (error) {
            if (error instanceof ValidationError) showErrors(form, error.errors);
            else showToast(error.message, 'error');
        } finally {
            button.disabled = false;
        }
    });
}

/** Run an action and show its error message if it fails. Returns true on success. */
function attempt(action) {
    try {
        action();
        return true;
    } catch (error) {
        showToast(error.message, 'error');
        return false;
    }
}

/** Fill a <select>. options: [{ value, label }] */
function setOptions(select, options, placeholder) {
    const current = select.value;
    setHtml(select, html`
        ${placeholder !== undefined && html`<option value="">${placeholder}</option>`}
        ${options.map(o => html`<option value="${o.value}">${o.label}</option>`)}`);
    if (options.some(o => String(o.value) === current)) select.value = current;
}

// ---------- Tables and cards ----------

/**
 * Fill a table body. Each cell also gets its column name, which the
 * phone layout shows beside the value.
 */
function setRows(tbodyId, rows, emptyMessage) {
    const tbody = byId(tbodyId);
    const headings = Array.from(tbody.closest('table').querySelectorAll('thead th'), th => th.textContent.trim());
    if (!rows.length) {
        setHtml(tbody, html`<tr class="empty-row"><td colspan="${headings.length}">${emptyMessage}</td></tr>`);
        return;
    }
    setHtml(tbody, rows);
    tbody.querySelectorAll('tr').forEach(tr => {
        Array.from(tr.children).forEach((cell, i) => { cell.dataset.label = headings[i]; });
    });
}

/** @param {Array<Object>} cards - { icon, tone, label, value, note, noteTone } */
function setStats(containerId, cards) {
    setHtml(containerId, cards.map(card => html`
        <div class="stat-card">
            <div class="stat-icon ${card.tone}-bg">${icon(card.icon)}</div>
            <div class="stat-details">
                <p class="stat-label">${card.label}</p>
                <p class="stat-value">${card.value}</p>
                <p class="stat-change ${card.noteTone}">${card.note}</p>
            </div>
        </div>`));
}

const emptyState = message => html`<p class="empty-state">${message}</p>`;

const gradeBadge = letter => letter
    ? html`<span class="grade-badge grade-${letter}">${letter}</span>`
    : html`<span class="grade-badge grade-none">Not graded</span>`;

const percentText = value => (value === null ? 'No data' : `${value}%`);

const standingBadge = standing => html`<span class="badge badge-${
    { 'On track': 'success', 'At risk': 'danger', 'No data': 'neutral' }[standing]}">${standing}</span>`;

// ---------- Files ----------

// Pages shown inside another page are not allowed to download or print.
const isEmbedded = window.self !== window.top;

/** Give the user a file. */
function downloadFile(filename, content, type = 'text/plain') {
    if (isEmbedded) {
        showTextDialog(filename, content);
        return;
    }
    // The BOM makes Excel read accented names correctly.
    const blob = new Blob([type === 'text/csv' ? `\uFEFF${content}` : content], { type: `${type};charset=utf-8` });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast(`${filename} downloaded.`, 'success');
}
