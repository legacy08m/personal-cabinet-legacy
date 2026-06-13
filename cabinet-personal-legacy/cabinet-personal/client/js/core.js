const AppState = {
    currentTab: 'planificare',   // tab-ul vizibil acum
    calendarView: 'zilnic',      // modul calendarului: 'zilnic' sau 'saptamanal'
    user: {
        username: '',
        email: '',
        rol: 'Utilizator',
        initials: ''
    },
    moodTrackerIndex: 0,
    moodHistory: Array(28).fill(null)
};

let currentCalendarDate = new Date();

const DOM = {
    contentBody: document.querySelector('.content-body'),
    contentHeader: document.querySelector('.content-header'),
    navItems: document.querySelectorAll('.nav-item'),
    logoutBtn: document.querySelector('.btn-logout'),
    sidebar: document.querySelector('.sidebar')
};

async function authFetch(url, options = {}) {
    const token = localStorage.getItem('cabinet_token');
    if (!token) { window.location.href = '/pages/login.html'; return null; }
    const res = await fetch(url, {
        ...options,
        headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json', ...(options.headers || {}) }
    });
    if (res.status === 401) { window.location.href = '/pages/login.html'; return null; }
    return res;
}

function getCategoryColor(category) {
    const map = {
        'Job': '#F59E0B',
        'Universitate': '#5B7FD4',
        'Health': '#10B981',
        'Personal': '#8B5CF6',
        'Sănătate': '#10B981',
        'Familie': '#EC4899',
        'Altele': '#64748B'
    };
    return map[category] || '#8B5CF6';
}

// starea rapoartelor, tinuta in memorie si sincronizata cu serverul la salvare
let taskReportsState = {};
let blockReportsState = {};
let goalReportsState = {};

// progresul si notele zilnice per scop si per bloc
let goalDailyState = {};
let blockDailyState = {};

function formatDateToISO(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

function getWeekMonday(date) {
    const d = new Date(date);
    const day = d.getDay();
    const diff = d.getDate() - day + (day === 0 ? -6 : 1);
    return new Date(d.setDate(diff));
}

function getWeekDates(date) {
    const monday = getWeekMonday(date);
    const days = [];
    for (let i = 0; i < 7; i++) {
        const d = new Date(monday);
        d.setDate(monday.getDate() + i);
        days.push(d);
    }
    return days;
}

function formatCalendarDateLabel(date, viewType) {
    const monthNames = ['Ianuarie', 'Februarie', 'Martie', 'Aprilie', 'Mai', 'Iunie', 
                        'Iulie', 'August', 'Septembrie', 'Octombrie', 'Noiembrie', 'Decembrie'];
    const dayNames = ['Duminică', 'Luni', 'Marți', 'Miercuri', 'Joi', 'Vineri', 'Sâmbătă'];
    
    if (viewType === 'zilnic') {
        const dayName = dayNames[date.getDay()];
        const dayNum = date.getDate();
        const monthName = monthNames[date.getMonth()];
        const year = date.getFullYear();
        return `${dayName}, ${dayNum} ${monthName} ${year}`;
    } else if (viewType === 'saptamanal') {
        const monday = getWeekMonday(date);
        const sunday = new Date(monday);
        sunday.setDate(monday.getDate() + 6);
        
        const startDay = monday.getDate();
        const endDay = sunday.getDate();
        const startMonthName = monthNames[monday.getMonth()];
        const endMonthName = monthNames[sunday.getMonth()];
        const year = monday.getFullYear();

        if (monday.getMonth() === sunday.getMonth()) {
            return `${startDay} - ${endDay} ${startMonthName} ${year}`;
        }
        return `${startDay} ${startMonthName} - ${endDay} ${endMonthName} ${sunday.getFullYear()}`;
    }
    
    return '';
}

function getTaskStatusInfo(status) {
    const map = {
        executat: { label: 'Executat', badgeClass: 'badge-executat' },
        in_asteptare: { label: 'În așteptare', badgeClass: 'badge-proces' },
        in_curs: { label: 'În curs', badgeClass: 'badge-proces' },
        inghetat: { label: 'Înghețat', badgeClass: 'badge-inghetat' },
        replanificare: { label: 'Replanificare', badgeClass: 'badge-replanificare' },
        esuat: { label: 'Eșuat', badgeClass: 'badge-esuat' }
    };
    return map[status] || map.in_asteptare;
}

function formatDurationMinutes(minutes) {
    if (minutes == null) return '';
    if (minutes % 60 === 0) {
        return `${minutes / 60}h`;
    }
    if (minutes > 60) {
        return `${Math.floor(minutes / 60)}h ${minutes % 60}m`;
    }
    return `${minutes} min`;
}

function getTodaysDate() {
    // folosim ora locala, nu utc, ca noaptea tarziu data sa fie corecta
    return formatDateToISO(new Date());
}

function escapeHtml(text) {
    if (text == null) return '';
    const map = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' };
    return String(text).replace(/[&<>"']/g, m => map[m]);
}

// intoarce culoarea doar daca e hex valid (#rrggbb), altfel fallback-ul
function safeHexColor(color, fallback = '#8B5CF6') {
    return /^#[0-9A-Fa-f]{6}$/.test(color) ? color : fallback;
}

// stiluri comune pentru formulare, definite aici ca sa fie disponibile in toate modulele
const inputStyle = `width:100%;background:var(--color-surface-2);border:1px solid var(--color-border);border-radius:8px;padding:10px 14px;font-size:14px;color:var(--color-text);outline:none;box-sizing:border-box;font-family:inherit;`;
const labelStyle = `display:block;font-size:13px;font-weight:500;color:var(--color-text-muted);margin-bottom:6px;`;
const fieldStyle = `margin-bottom:18px;`;

function getTasksForToday() {
    return reportsCache.tasks;
}

function getImportanceColor(importance) {
    const colorMap = {
        'urgent_important': { bg: '#EF444420', text: '#DC2626', label: 'Urgent + Important' },
        'urgent': { bg: '#F59E0B20', text: '#F59E0B', label: 'Urgent' },
        'important': { bg: '#10B98120', text: '#10B981', label: 'Important' },
        'optional': { bg: '#9CA3AF20', text: '#9CA3AF', label: 'Opțional' }
    };
    return colorMap[importance] || colorMap['optional'];
}

function getTaskStatusColor(status) {
    const colorMap = {
        'executat': { bg: '#10B98120', text: '#10B981', label: '✓ Executat', icon: '✓' },
        'in_curs': { bg: '#3B82F620', text: '#3B82F6', label: '▶ În curs', icon: '▶' },
        'in_asteptare': { bg: '#D1D5DB20', text: '#9CA3AF', label: 'Așteptare', icon: '' },
        'inghetat': { bg: '#38BDF820', text: '#38BDF8', label: 'Înghețat', icon: '' },
        'replanificare': { bg: '#A78BFA20', text: '#A78BFA', label: 'Replanificare', icon: '' },
        'esuat': { bg: '#EF444420', text: '#EF4444', label: '✗ Eșuat', icon: '✗' }
    };
    return colorMap[status] || colorMap['in_asteptare'];
}


function updateHeader(title, subtitle) {
    const headerTitle = document.querySelector('.header-title');
    const headerSubtitle = document.querySelector('.header-subtitle');

    if (headerTitle) headerTitle.textContent = title;
    if (headerSubtitle) headerSubtitle.textContent = subtitle;
}

function switchTab(tabName) {
    // daca parasesc agenda, salvez notele nesalvate inainte de navigare
    if (AppState.currentTab === 'agenda' && tabName !== 'agenda' && typeof flushAgendaAutosave === 'function') {
        flushAgendaAutosave();
    }

    AppState.currentTab = tabName;

    // inchide meniul pe mobil la selectarea unui tab
    if (DOM.sidebar) DOM.sidebar.classList.remove('open');

    if (DOM.contentBody) {
        if (tabName === 'agenda') {
            DOM.contentBody.classList.add('agenda-mode');
        } else {
            DOM.contentBody.classList.remove('agenda-mode');
        }
    }

    DOM.navItems.forEach(item => item.classList.remove('active'));

    const selectedItem = document.querySelector(
        `.nav-item[data-tab="${tabName}"]`
    );
    if (selectedItem) {
        selectedItem.classList.add('active');
    }

    switch (tabName) {
        case 'planificare':
            renderPlanificare();
            break;
        case 'executare':
            renderExecutare();
            break;
        case 'calendar':
            renderCalendar();
            break;
        case 'jurnal-emotii':
            renderEmotionJournal();
            break;
        case 'agenda':
            renderAgenda();
            break;
        case 'rapoarte':
            renderRapoarte();
            break;
        case 'profil':
            renderProfil();
            break;
        default:
            renderPlanificare();
    }
}

function handleLogout() {
    localStorage.removeItem('cabinet_token');
    localStorage.removeItem('cabinet_user');
    window.location.href = '/pages/login.html';
}

function setupEventListeners() {
    // mapam pe atributul data-tab din markup, nu pe ordinea elementelor;
    // asa navigarea nu se strica daca se reordoneaza sau se adauga un nav-item
    DOM.navItems.forEach(item => {
        const tabName = item.getAttribute('data-tab');
        if (tabName) {
            item.addEventListener('click', e => {
                e.preventDefault();
                switchTab(tabName);
            });
        }
    });

    // click pe poza de profil -> tab Profil
    const sidebarProfile = document.querySelector('.sidebar-profile');
    if (sidebarProfile) {
        sidebarProfile.addEventListener('click', () => switchTab('profil'));
    }

    if (DOM.logoutBtn) {
        DOM.logoutBtn.addEventListener('click', e => {
            e.preventDefault();
            handleLogout();
        });
    }

    // butonul hamburger: comuta .open pe sidebar si inchide la click in afara
    const mobileMenuBtn = document.getElementById('mobile-menu-btn');
    if (mobileMenuBtn && DOM.sidebar) {
        mobileMenuBtn.addEventListener('click', e => {
            e.stopPropagation();
            DOM.sidebar.classList.toggle('open');
        });
        document.addEventListener('click', e => {
            if (DOM.sidebar.classList.contains('open')
                && !DOM.sidebar.contains(e.target)
                && e.target !== mobileMenuBtn) {
                DOM.sidebar.classList.remove('open');
            }
        });
    }
}

function injectUserData() {
    const profileName = document.querySelector('.profile-info h3');
    const profileRole = document.querySelector('.profile-info p');
    const profileAvatar = document.querySelector('.profile-avatar');

    if (profileName) profileName.textContent = AppState.user.username;
    if (profileRole) profileRole.textContent = AppState.user.email || 'Utilizator';
    if (profileAvatar) profileAvatar.textContent = AppState.user.initials;
}

function initializeApp() {
    const token = localStorage.getItem('cabinet_token');
    if (!token) {
        window.location.href = '/pages/login.html';
        return;
    }

    const savedUser = localStorage.getItem('cabinet_user');
    if (savedUser) {
        try {
            const user = JSON.parse(savedUser);
            AppState.user.username = user.username || AppState.user.username;
            AppState.user.email    = user.email    || '';
            AppState.user.initials = (user.username || 'U').slice(0, 2).toUpperCase();
        } catch (e) {}
    }

    injectUserData();
    setupEventListeners();
    switchTab('planificare');
}
