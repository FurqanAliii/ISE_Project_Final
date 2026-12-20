// ==========================================
// PAGE LAYOUT
// Builds the sidebar and top bar for every signed-in page, so the
// menu is written once instead of being copied into each file.
// ==========================================

const MENUS = {
    admin: {
        title: 'Admin Portal', icon: 'cap',
        items: [
            ['admin-dashboard.html', 'grid', 'Dashboard'],
            ['user-management.html', 'users', 'User Management'],
            ['course-management.html', 'book', 'Course Management'],
            ['system-settings.html', 'settings', 'System Settings']
        ]
    },
    teacher: {
        title: 'Teacher Portal', icon: 'book',
        items: [
            ['teacher-dashboard.html', 'grid', 'Dashboard'],
            ['mark-attendance.html', 'checkSquare', 'Mark Attendance'],
            ['upload-marks.html', 'file', 'Upload Marks'],
            ['view-reports.html', 'chart', 'View Reports']
        ]
    },
    student: {
        title: 'Student Portal', icon: 'cap',
        items: [
            ['student-dashboard.html', 'grid', 'Dashboard'],
            ['view-attendance.html', 'calendar', 'View Attendance'],
            ['view-results.html', 'file', 'View Results'],
            ['transcript.html', 'award', 'Transcript']
        ]
    }
};

/**
 * Start a signed-in page: check access, draw the layout, then run the page's code.
 * @param {string|null} role - Role allowed here, or null for everyone
 * @param {Function} run - Receives the signed-in user
 */
function startPage(role, run) {
    document.addEventListener('DOMContentLoaded', () => {
        const user = checkAuth(role);
        if (!user) return;
        drawLayout(user);
        drawIcons();
        setUpDialogs();
        document.body.classList.add('ready');
        run(user);
    });
    // Coming back with the browser's Back button after signing out must not show the old page.
    window.addEventListener('pageshow', event => { if (event.persisted) checkAuth(role); });
}

function drawLayout(user) {
    const menu = MENUS[user.role];
    const here = window.location.pathname.split('/').pop();
    const { siteName } = loadMockData().settings;

    document.body.dataset.role = user.role;
    document.title = `${document.title} - ${siteName}`;

    const sidebar = document.createElement('aside');
    sidebar.className = 'sidebar';
    sidebar.id = 'sidebar';
    setHtml(sidebar, html`
        <div class="sidebar-header">
            <div class="logo">${icon(menu.icon)}<span>${menu.title}</span></div>
        </div>
        <nav class="sidebar-nav" aria-label="Main menu">
            ${menu.items.map(([href, name, label]) => html`
                <a href="${href}" class="nav-item ${href === here && 'active'}" ${href === here && html`aria-current="page"`}>
                    ${icon(name)}<span>${label}</span>
                </a>`)}
        </nav>
        <div class="sidebar-footer">
            <button type="button" class="btn btn-logout" id="logout-button">${icon('logout')}Log out</button>
        </div>`);

    const topbar = document.createElement('header');
    topbar.className = 'topbar';
    setHtml(topbar, html`
        <button type="button" class="btn-icon menu-button" id="menu-button" aria-label="Open menu" aria-controls="sidebar" aria-expanded="false">${icon('menu')}</button>
        <span class="topbar-title">${siteName}</span>
        <div class="topbar-actions">
            <div class="bell-wrap">
                <button type="button" class="btn-icon" id="bell-button" aria-expanded="false" aria-controls="bell-panel">${icon('bell')}<span class="bell-count" hidden></span></button>
                <div class="bell-panel" id="bell-panel" hidden></div>
            </div>
            <a href="profile.html" class="user-chip" title="My profile">
                <span class="avatar">${user.firstName.charAt(0)}${user.lastName.charAt(0)}</span>
                <span class="user-chip-name">${fullName(user)}</span>
            </a>
        </div>`);

    const overlay = document.createElement('div');
    overlay.className = 'sidebar-overlay';

    // Lets keyboard users jump past the menu.
    const skipLink = document.createElement('a');
    skipLink.className = 'skip-link';
    skipLink.href = '#content';
    skipLink.textContent = 'Skip to content';

    const container = document.querySelector('.dashboard-container');
    const main = container.querySelector('.main-content');
    main.id = 'content';
    main.tabIndex = -1;
    container.prepend(skipLink, sidebar, overlay);
    main.prepend(topbar);
    skipLink.addEventListener('click', event => { event.preventDefault(); main.focus(); });

    byId('logout-button').addEventListener('click', async () => {
        if (await confirmDialog({ title: 'Log out?', message: 'You will need your password to sign in again.', confirmText: 'Log out' })) logout();
    });
    setUpMenu(sidebar, overlay);
    setUpBell(user);
}

/** Sliding menu on small screens. */
function setUpMenu(sidebar, overlay) {
    const button = byId('menu-button');
    const toggle = open => {
        document.body.classList.toggle('menu-open', open);
        button.setAttribute('aria-expanded', String(open));
        if (open) sidebar.querySelector('.nav-item').focus();
    };
    button.addEventListener('click', () => toggle(!document.body.classList.contains('menu-open')));
    overlay.addEventListener('click', () => toggle(false));
    document.addEventListener('keydown', e => {
        if (e.key === 'Escape' && document.body.classList.contains('menu-open')) { toggle(false); button.focus(); }
    });
}

function setUpBell(user) {
    const button = byId('bell-button');
    const panel = byId('bell-panel');
    const badge = button.querySelector('.bell-count');

    const close = () => { panel.hidden = true; button.setAttribute('aria-expanded', 'false'); };
    const updateCount = () => {
        const count = countNewNotifications(user, loadMockData());
        badge.hidden = count === 0;
        badge.textContent = count > 9 ? '9+' : count;
        button.setAttribute('aria-label', count ? `Notifications, ${count} new` : 'Notifications');
    };

    button.addEventListener('click', () => {
        if (!panel.hidden) { close(); return; }
        const data = loadMockData();
        const seen = data.seen[user.id] || [];
        const list = getNotifications(user, data);
        setHtml(panel, html`
            <h2>Notifications</h2>
            ${list.length ? html`<ul>${list.map(n => html`
                <li><a href="${n.link}" class="${!seen.includes(n.key) && 'new'}">
                    <span class="status-dot tone-${n.tone}"></span>
                    <span>${n.text}${n.at && html`<small>${formatDate(n.at)}</small>`}</span>
                </a></li>`)}</ul>` : emptyState('Nothing needs your attention.')}`);
        panel.hidden = false;
        button.setAttribute('aria-expanded', 'true');
        attempt(() => markNotificationsSeen(user));
        updateCount();
    });
    document.addEventListener('click', e => { if (!e.target.closest('.bell-wrap')) close(); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && !panel.hidden) { close(); button.focus(); } });
    // Pages call this after a change so the number stays right.
    document.addEventListener('portal:changed', updateCount);
    updateCount();
}

/** Tell the top bar that data changed. */
function notifyChange() {
    document.dispatchEvent(new Event('portal:changed'));
}
