const EMOTII = {
    pozitive: {
        label: "Pozitive",
        accent: "#F5C518",
        emotii: [
            { id: "seninatate",  nume: "Seninătate",   intensitate: "Atenuată",  culoare: "#FFE066" },
            { id: "acceptare",   nume: "Acceptare",    intensitate: "Atenuată",  culoare: "#A5D6A7" },
            { id: "interes",     nume: "Interes",      intensitate: "Atenuată",  culoare: "#FFD580" },
            { id: "bucurie",     nume: "Bucurie",      intensitate: "Normală",   culoare: "#FFC200" },
            { id: "incredere",   nume: "Încredere",    intensitate: "Normală",   culoare: "#4CAF50" },
            { id: "anticipatie", nume: "Anticipație",  intensitate: "Normală",   culoare: "#FFA500" },
            { id: "extaz",       nume: "Extaz",       intensitate: "Intensă",   culoare: "#FFD700" },
            { id: "admiratie",   nume: "Admirație",    intensitate: "Intensă",   culoare: "#90EE90" },
            { id: "vigilenta",   nume: "Vigilență",    intensitate: "Intensă",   culoare: "#FF8C00" },
            { id: "optimism",    nume: "Optimism",     intensitate: "Combinată", culoare: "#FFD700" },
            { id: "dragoste",    nume: "Dragoste",     intensitate: "Combinată", culoare: "#98FB98" },
            { id: "supunere",    nume: "Supunere",     intensitate: "Combinată", culoare: "#B0E0B0" }
        ]
    },
    negative_intense: {
        label: "Negative Intense",
        accent: "#E53935",
        emotii: [
            { id: "iritare",      nume: "Iritare",        intensitate: "Atenuată",  culoare: "#EF9A9A" },
            { id: "aprehensiune", nume: "Aprehensiune",   intensitate: "Atenuată",  culoare: "#F48FB1" },
            { id: "manie",        nume: "Mânie",          intensitate: "Normală",   culoare: "#E53935" },
            { id: "frica",        nume: "Frică",          intensitate: "Normală",   culoare: "#AD1457" },
            { id: "furie",        nume: "Furie",         intensitate: "Intensă",   culoare: "#D32F2F" },
            { id: "teroare",      nume: "Teroare",        intensitate: "Intensă",   culoare: "#880E4F" },
            { id: "agresivitate", nume: "Agresivitate",   intensitate: "Combinată", culoare: "#C62828" }
        ]
    },
    retragere: {
        label: "Retragere",
        accent: "#1E88E5",
        emotii: [
            { id: "distragere",  nume: "Distragere",   intensitate: "Atenuată",  culoare: "#90CAF9" },
            { id: "plictiseala", nume: "Plictiseală",  intensitate: "Atenuată",  culoare: "#80DEEA" },
            { id: "surpriza",    nume: "Surpriză",     intensitate: "Normală",   culoare: "#1E88E5" },
            { id: "tristete",    nume: "Tristețe",     intensitate: "Normală",   culoare: "#00838F" },
            { id: "uimire",      nume: "Uimire",       intensitate: "Intensă",   culoare: "#0D47A1" },
            { id: "ingandurare", nume: "Îngândurare",  intensitate: "Intensă",   culoare: "#006064" },
            { id: "dezaprobare", nume: "Dezaprobare",  intensitate: "Combinată", culoare: "#1565C0" },
            { id: "remuscare",   nume: "Remușcare",    intensitate: "Combinată", culoare: "#37474F" },
            { id: "infiorare",   nume: "Înfiorare",    intensitate: "Combinată", culoare: "#4A148C" }
        ]
    },
    respingere: {
        label: "Respingere",
        accent: "#7B1FA2",
        emotii: [
            { id: "dezgust",  nume: "Dezgust",   intensitate: "Normală",   culoare: "#7B1FA2" },
            { id: "sila",     nume: "Silă",      intensitate: "Intensă",   culoare: "#4A148C" },
            { id: "mahnire",  nume: "Mâhnire",   intensitate: "Intensă",   culoare: "#455A64" },
            { id: "dispret",  nume: "Dispreț",   intensitate: "Combinată", culoare: "#6A1B9A" }
        ]
    }
};

const EmotionJournalStep = {
    SELECT_EMOTIONS: 'select_emotions',
    SELECT_SOURCE: 'select_source',
    REFLECTION: 'reflection',
    SUMMARY: 'summary'
};

// Întrebările de reflecție adaptate în funcție de sursa emoției (persoană/grup sau eveniment)
const reflectionQuestionsBySource = {
    persoana_grup: [
        { key: 'whatHappened', label: 'Ce persoană / grup m-a făcut să simt această emoție?', placeholder: 'Descrie cine sau care grup a declanșat emoția...' },
        { key: 'whatYouThought', label: 'Scrie detaliat ce anume a provocat această emoție.', placeholder: 'Ce anume au spus sau făcut care te-a afectat...' },
        { key: 'whatYouFeltInBody', label: 'La ce încep să mă gândesc când sunt cuprins(ă) de această emoție?', placeholder: 'Gândurile care vin în minte...' },
        { key: 'whatYouWouldHaveWanted', label: 'De ce a fost provocată anume această emoție și nu alta?', placeholder: 'Rădăcinile acestei emoții specifice...' },
        { key: 'whatYouCanChange', label: 'Ce aș putea să fac eu, concret, ca să mă simt mai bine în legătură cu această situație?', placeholder: 'Acțiunile concrete pe care le poți lua...' }
    ],
    eveniment_proces_loc_obiect: [
        { key: 'whatHappened', label: 'În ce moment am început să simt această emoție?', placeholder: 'Momentul exact al declanșării emoției...' },
        { key: 'whatYouThought', label: 'Scrie detaliat ce anume a provocat această emoție.', placeholder: 'Descrierea detaliată a evenimentului...' },
        { key: 'whatYouFeltInBody', label: 'La ce încep să mă gândesc când sunt cuprins(ă) de această emoție?', placeholder: 'Gândurile care vin în minte...' },
        { key: 'whatYouWouldHaveWanted', label: 'De ce a fost provocată anume această emoție și nu alta?', placeholder: 'Rădăcinile acestei emoții specifice...' },
        { key: 'whatYouCanChange', label: 'Ce aș putea să fac eu, concret, ca să mă simt mai bine în legătură cu această situație?', placeholder: 'Acțiunile concrete pe care le poți lua...' }
    ],
    fallback: [
        { key: 'whatHappened', label: 'Ce s-a întâmplat concret?', placeholder: 'Descrie situația...' },
        { key: 'whatYouThought', label: 'Ce ai gândit în acel moment?', placeholder: 'Gândurile tale...' },
        { key: 'whatYouFeltInBody', label: 'Ce ai simțit în corp (senzații fizice)?', placeholder: 'Senzațiile fizice...' },
        { key: 'whatYouWouldHaveWanted', label: 'Ce ai fi vrut să se întâmple, de fapt?', placeholder: 'Dorințele tale...' },
        { key: 'whatYouCanChange', label: 'Ce poți schimba tu data viitoare?', placeholder: 'Schimbări pe care le poți face...' }
    ]
};

function generateSessionId() {
    return 'session_' + Date.now() + '_' + Math.random().toString(36).slice(2, 11);
}

// sesiunea curenta de jurnal — tine toate datele fluxului
let currentEmotionSession = {
    id: null,
    date: getTodaysDate(),
    selectedEmotions: [],
    sourceType: null, // 'persoana_grup' | 'eveniment_proces_loc_obiect'
    sourceDetails: {
        category: null,
        description: ''
    },
    reflectionAnswers: [],
    sessionMeta: {
        name: '',
        date: getTodaysDate()
    },
    feelsOverwhelmed: false
};

let currentEmotionJournalStep = EmotionJournalStep.SELECT_EMOTIONS;

function initializeEmotionSession() {
    currentEmotionSession = {
        id: generateSessionId(),
        date: getTodaysDate(),
        selectedEmotions: [],
        sourceType: null,
        sourceDetails: {
            category: null,
            description: ''
        },
        reflectionAnswers: [],
        emotionPageIndex: 0,
        sessionMeta: {
            name: '',
            date: getTodaysDate()
        },
        feelsOverwhelmed: false
    };
    currentEmotionJournalStep = EmotionJournalStep.SELECT_EMOTIONS;
}


const emotionTrackerState = {
    selectedEmotions: {},
    activeTab: 'pozitive'
};

function hexToRgb(hex) {
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    return result ? {
        r: parseInt(result[1], 16),
        g: parseInt(result[2], 16),
        b: parseInt(result[3], 16)
    } : { r: 92, g: 138, b: 122 };
}

function injectJurnalStyles() {
    const styleId = 'jurnal-emotions-styles';
    if (document.getElementById(styleId)) return;

    const styles = document.createElement('style');
    styles.id = styleId;
    styles.textContent = `
        .jurnal-master-wrapper {
            background-color: var(--color-surface);
            border: 1px solid var(--color-border);
            border-radius: var(--radius-lg);
            padding: var(--spacing-lg);
            max-width: 1000px;
            margin: 0 auto;
            display: flex;
            flex-direction: column;
            gap: 24px;
        }

        .jurnal-tabs-nav {
            display: flex;
            justify-content: center;
            width: 100%;
            border-bottom: 1px solid rgba(255, 255, 255, 0.08);
            padding-bottom: 0;
            gap: 8px;
        }

        .jurnal-tab-btn {
            flex: 1;
            max-width: 200px;
            text-align: center;
            padding: 14px 16px;
            font-size: 14px;
            font-weight: 600;
            background-color: transparent;
            border: none;
            color: var(--color-text);
            cursor: pointer;
            transition: all 180ms ease;
            font-family: var(--font-ui);
            white-space: nowrap;
        }

        .jurnal-tab-btn.active {
            border-bottom: 2px solid currentColor;
        }

        .jurnal-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
            justify-content: center;
            justify-items: center;
            gap: 18px;
            width: 100%;
            margin: 0 auto;
        }

        .emotion-card {
            width: 100%;
            max-width: 180px;
            min-height: 96px;
            padding: 18px 14px;
            background-color: #1A1A1E;
            border: 1px solid rgba(255, 255, 255, 0.08);
            border-radius: 12px;
            text-align: center;
            cursor: pointer;
            transition: all 180ms ease;
            position: relative;
            display: flex;
            flex-direction: column;
            justify-content: center;
            align-items: center;
        }

        .emotion-card-title {
            font-size: 15px;
            font-weight: 600;
            color: var(--color-text);
            margin-bottom: 8px;
            font-family: var(--font-ui);
        }

        .emotion-card-intensity {
            font-size: 11px;
            color: rgba(255, 255, 255, 0.35);
            font-family: var(--font-ui);
        }

        .jurnal-action-zone {
            display: flex;
            justify-content: space-between;
            align-items: center;
            margin-top: 12px;
        }

        #emotion-counter {
            font-size: 13px;
            color: var(--color-text-muted);
            opacity: 0;
            transition: opacity 200ms ease;
        }

        #emotion-continue-btn {
            padding: 12px 24px;
            background-color: #2A2A2E;
            color: rgba(255, 255, 255, 0.25);
            border: none;
            border-radius: 8px;
            font-size: 14px;
            font-weight: 600;
            cursor: not-allowed;
            transition: all 200ms ease;
            font-family: var(--font-ui);
        }
    `;
    document.head.appendChild(styles);
}

function goToEmotionStep(step) {
    if (Object.values(EmotionJournalStep).includes(step)) {
        currentEmotionJournalStep = step;
        renderEmotionJournal();
    }
}

async function renderEmotionJournal() {
    injectJurnalStyles();

    switch (currentEmotionJournalStep) {
        case EmotionJournalStep.SELECT_EMOTIONS:
            await renderEmotionHomeScreen();
            break;
        case EmotionJournalStep.SELECT_SOURCE:
            renderEmotionSourceStep();
            break;
        case EmotionJournalStep.REFLECTION:
            currentEmotionSession.emotionPageIndex = 0;
            renderEmotionReflectionStep();
            break;
        case EmotionJournalStep.SUMMARY:
            renderEmotionSummaryStep();
            break;
        default:
            await renderEmotionHomeScreen();
    }
}

async function renderEmotionHomeScreen() {
    updateHeader('Jurnal Emoții', '');

    const res = await authFetch('/api/emotions');
    if (AppState.currentTab !== 'jurnal-emotii') return;
    const sessions = res ? ((await res.json()).data || []) : [];

    // grupeaza sesiunile pe session_date
    const grouped = {};
    sessions.forEach(s => {
        const key = s.session_date;
        if (!grouped[key]) grouped[key] = [];
        grouped[key].push(s);
    });
    const sortedDates = Object.keys(grouped).sort((a, b) => b.localeCompare(a));

    const sessionCard = s => {
        const emotions = (s.selected_emotions || []).map(e => e.nume || e).join(', ') || '—';
        return `
            <div style="
                background-color: rgba(92,138,122,0.08);
                border: 1px solid rgba(92,138,122,0.2);
                border-radius: 10px;
                padding: 14px 16px;
                margin-bottom: 8px;
                display: flex;
                justify-content: space-between;
                align-items: center;
                gap: 10px;
            ">
                <div style="flex:1; min-width:0;">
                    <p style="margin:0 0 3px 0; font-size:14px; font-weight:600; color:var(--color-text); white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
                        ${escapeHtml(s.name || 'Sesiune fără nume')}
                    </p>
                    <p style="margin:0; font-size:12px; color:rgba(255,255,255,0.5);">${escapeHtml(emotions)}</p>
                </div>
                <div style="display:flex;gap:6px;flex-shrink:0;">
                    <button class="btn-open-session" data-id="${s.id}" style="
                        background: rgba(92,138,122,0.15);border: 1px solid rgba(92,138,122,0.4);
                        color: #5C8A7A;border-radius: 6px;padding: 6px 10px;font-size: 12px;cursor: pointer;
                    ">Deschide</button>
                    <button class="btn-delete-session" data-id="${s.id}" style="
                        background: transparent;border: 1px solid rgba(239,68,68,0.3);
                        color: rgba(239,68,68,0.7);border-radius: 6px;padding: 6px 10px;font-size: 12px;cursor: pointer;
                    ">Șterge</button>
                </div>
            </div>
        `;
    };

    const sessionsHTML = sessions.length === 0
        ? `<p style="color:rgba(255,255,255,0.4);font-size:13px;text-align:center;padding:20px 0;">Nu ai sesiuni salvate încă.</p>`
        : sortedDates.map(dateKey => {
            const label = new Intl.DateTimeFormat('ro-RO', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(dateKey + 'T00:00:00'));
            const count = grouped[dateKey].length;
            return `
                <div style="margin-bottom:24px;">
                    <div style="display:flex;align-items:center;gap:10px;margin-bottom:10px;">
                        <span style="font-size:12px;font-weight:700;color:#5C8A7A;text-transform:capitalize;">${label}</span>
                        <span style="font-size:11px;color:rgba(255,255,255,0.3);background:rgba(255,255,255,0.05);border-radius:10px;padding:2px 8px;">${count} sesiune${count !== 1 ? 'i' : ''}</span>
                    </div>
                    ${grouped[dateKey].map(sessionCard).join('')}
                </div>
            `;
        }).join('');

    DOM.contentBody.innerHTML = `
        <div class="jurnal-master-wrapper">
            <div style="margin-bottom: 32px;">
                <h3 style="font-size:15px; font-weight:600; color:var(--color-text); margin:0 0 18px 0;">Sesiunile mele (${sessions.length})</h3>
                ${sessionsHTML}
            </div>
            <button id="btn-new-emotion-session" style="
                width: 100%;
                padding: 14px;
                background-color: #5C8A7A;
                color: #fff;
                border: none;
                border-radius: 10px;
                font-size: 14px;
                font-weight: 600;
                cursor: pointer;
                transition: background-color 200ms ease;
            ">+ Sesiune nouă</button>
        </div>
    `;

    document.getElementById('btn-new-emotion-session').addEventListener('click', function() {
        initializeEmotionSession();
        renderEmotionSelectionStep();
    });

    document.querySelectorAll('.btn-open-session').forEach(btn => {
        btn.addEventListener('click', async function() {
            const id = this.dataset.id;
            const r = await authFetch(`/api/emotions/${id}`);
            if (!r || !r.ok) return;
            const { data } = await r.json();
            renderEmotionSessionDetail(data);
        });
    });

    document.querySelectorAll('.btn-delete-session').forEach(btn => {
        btn.addEventListener('click', async function() {
            const id = this.dataset.id;
            if (!confirm('Ștergi această sesiune?')) return;
            const r = await authFetch(`/api/emotions/${id}`, { method: 'DELETE' });
            if (r && r.ok) renderEmotionJournal();
        });
    });
}

function renderEmotionSessionDetail(session) {
    const createdAt = session.created_at ? new Date(session.created_at) : new Date(session.session_date + 'T00:00:00');
    const dateFormatted = new Intl.DateTimeFormat('ro-RO', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' }).format(createdAt);

    const emotions = (session.selected_emotions || []);
    const emotionsHTML = emotions.length
        ? emotions.map(e => `<span style="
            display:inline-block;
            background:rgba(92,138,122,0.12);
            border:1px solid rgba(92,138,122,0.3);
            border-radius:20px;
            padding:4px 10px;
            font-size:12px;
            color:#5C8A7A;
            margin:3px;
        ">${escapeHtml(e.nume || e)}</span>`).join('')
        : '<span style="color:rgba(255,255,255,0.4);font-size:13px;">—</span>';

    const sourceType = session.source_type;
    const sourceTypeLabel = sourceType === 'persoana_grup' ? 'Persoana / Grup'
        : sourceType === 'eveniment_proces_loc_obiect' ? 'Eveniment / Proces / Loc / Obiect'
        : '—';
    const sourceDetails = session.source_details || {};
    const reflectionAnswers = session.reflection_answers;
    // citeste si formatul nou (array) si cel vechi (obiect plat)
    var reflectionHTML = '';
    var taStyle = 'width:100%;background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.1);border-radius:6px;color:var(--color-text);font-size:13px;padding:7px 10px;outline:none;resize:vertical;font-family:var(--font-ui);box-sizing:border-box;line-height:1.5;';
    var labelStyle2 = 'margin:0 0 4px;font-size:11px;color:rgba(255,255,255,0.45);';
    var fieldStyle2 = 'margin-bottom:10px;';

    if (Array.isArray(reflectionAnswers) && reflectionAnswers.length > 0) {
        var q5Label = 'Dacă voi vorbi despre problema mea, m-aș putea simți mai bine?';
        var q7Label = 'Aș putea face EU ceva pentru a începe să mă simt mai bine?';
        var exerciseTitles = ['I. Spui tot ce simți', 'II. Exprimi regret și empatie', 'III. Îți ceri scuze / Te ierți', 'IV. Analizezi situația', 'V. Îi mulțumești', 'VI. Ieși din joc'];

        reflectionHTML = reflectionAnswers.map(function(a, emotionIdx) {
            var rows = '';

            [
                {key:'q1', label:'1. Ce a declanșat emoția'},
                {key:'q2', label:'2. Detalii'},
                {key:'q3', label:'3. Gânduri'},
                {key:'q4', label:'4. De ce această emoție'}
            ].forEach(function(f) {
                rows += '<div style="' + fieldStyle2 + '"><p style="' + labelStyle2 + '">' + f.label + '</p>'
                    + '<textarea data-emotion-idx="' + emotionIdx + '" data-key="' + f.key + '" rows="2" style="' + taStyle + '">' + escapeHtml(a[f.key] || '') + '</textarea></div>';
            });

            if (a.q5 !== undefined) {
                rows += '<div style="' + fieldStyle2 + '"><p style="' + labelStyle2 + '">5. ' + q5Label + '</p>'
                    + '<select data-emotion-idx="' + emotionIdx + '" data-key="q5" style="background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.12);border-radius:6px;color:var(--color-text);font-size:13px;padding:6px 10px;outline:none;cursor:pointer;">'
                    + '<option value="da"' + (a.q5 === 'da' ? ' selected' : '') + '>Da</option>'
                    + '<option value="nu"' + (a.q5 === 'nu' ? ' selected' : '') + '>Nu</option>'
                    + '</select></div>';

                if (a.q5 === 'nu' || a.q6 !== undefined) {
                    rows += '<div style="' + fieldStyle2 + '"><p style="' + labelStyle2 + '">6. Ce ar trebui să se întâmple</p>'
                        + '<textarea data-emotion-idx="' + emotionIdx + '" data-key="q6" rows="2" style="' + taStyle + '">' + escapeHtml(a.q6 || '') + '</textarea></div>';

                    if (a.q7 !== undefined) {
                        rows += '<div style="' + fieldStyle2 + '"><p style="' + labelStyle2 + '">7. ' + q7Label + '</p>'
                            + '<select data-emotion-idx="' + emotionIdx + '" data-key="q7" style="background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.12);border-radius:6px;color:var(--color-text);font-size:13px;padding:6px 10px;outline:none;cursor:pointer;">'
                            + '<option value="da"' + (a.q7 === 'da' ? ' selected' : '') + '>Da</option>'
                            + '<option value="nu"' + (a.q7 === 'nu' ? ' selected' : '') + '>Nu</option>'
                            + '</select></div>';

                        if (a.q7 === 'da' || a.q7how !== undefined) {
                            rows += '<div style="' + fieldStyle2 + '"><p style="' + labelStyle2 + '">Cum va face față</p>'
                                + '<textarea data-emotion-idx="' + emotionIdx + '" data-key="q7how" rows="2" style="' + taStyle + '">' + escapeHtml(a.q7how || '') + '</textarea></div>';
                        }
                        if (a.q7 === 'nu' || a.q7why !== undefined) {
                            rows += '<div style="' + fieldStyle2 + '"><p style="' + labelStyle2 + '">De ce nu poate singur</p>'
                                + '<textarea data-emotion-idx="' + emotionIdx + '" data-key="q7why" rows="2" style="' + taStyle + '">' + escapeHtml(a.q7why || '') + '</textarea></div>';
                            rows += '<div style="' + fieldStyle2 + '"><p style="' + labelStyle2 + '">Ce depinde de el/ea</p>'
                                + '<textarea data-emotion-idx="' + emotionIdx + '" data-key="q7depends" rows="2" style="' + taStyle + '">' + escapeHtml(a.q7depends || '') + '</textarea></div>';
                        }
                    }
                }
            }

            var exerciseBlock = '';
            if (Array.isArray(a.exerciseAnswers)) {
                var exRows = exerciseTitles.map(function(title, ei) {
                    return '<div style="margin-bottom:8px;"><p style="margin:0 0 3px;font-size:11px;color:rgba(92,138,122,0.7);">' + title + '</p>'
                        + '<textarea data-emotion-idx="' + emotionIdx + '" data-exercise-idx="' + ei + '" rows="2" style="' + taStyle + '">' + escapeHtml((a.exerciseAnswers[ei] || '')) + '</textarea></div>';
                }).join('');
                exerciseBlock = '<div style="margin-top:12px;padding-top:12px;border-top:1px solid rgba(255,255,255,0.06);">'
                    + '<p style="margin:0 0 8px;font-size:11px;font-weight:700;color:rgba(92,138,122,0.8);letter-spacing:0.5px;">EXERCIȚIU DE ELIBERARE</p>'
                    + exRows + '</div>';
            }

            return '<div style="background:rgba(255,255,255,0.02);border:1px solid rgba(255,255,255,0.07);border-radius:8px;padding:14px;margin-bottom:10px;">'
                + '<p style="margin:0 0 10px;font-size:12px;font-weight:700;color:#5C8A7A;">' + escapeHtml(a.emotionNume || '') + '</p>'
                + rows + exerciseBlock + '</div>';
        }).join('');
    } else if (reflectionAnswers && !Array.isArray(reflectionAnswers)) {
        // format vechi, obiect plat
        var reflQs = sourceType === 'persoana_grup' ? reflectionQuestionsBySource.persoana_grup
            : sourceType === 'eveniment_proces_loc_obiect' ? reflectionQuestionsBySource.eveniment_proces_loc_obiect
            : reflectionQuestionsBySource.fallback;
        reflectionHTML = reflQs.map(function(q) {
            var answer = reflectionAnswers[q.key] || '';
            if (!answer) return '';
            return '<div style="margin-bottom:14px;"><p style="margin:0 0 4px 0;font-size:12px;color:rgba(255,255,255,0.5);">' + q.label + '</p><p style="margin:0;font-size:13px;color:var(--color-text);line-height:1.5;">' + escapeHtml(answer) + '</p></div>';
        }).join('');
    }

    const overwhelmedBadge = session.feels_overwhelmed
        ? `<span style="display:inline-block;background:rgba(239,68,68,0.12);border:1px solid rgba(239,68,68,0.3);border-radius:20px;padding:4px 10px;font-size:12px;color:rgba(239,68,68,0.8);margin-left:8px;">Coplăşit(ă)</span>`
        : '';

    DOM.contentBody.innerHTML = `
        <div class="jurnal-master-wrapper">
            <div style="display:flex;align-items:center;gap:12px;margin-bottom:24px;">
                <button id="btn-back-sessions" style="
                    background:transparent;border:1px solid rgba(255,255,255,0.15);
                    color:rgba(255,255,255,0.6);border-radius:8px;padding:7px 12px;
                    font-size:13px;cursor:pointer;flex-shrink:0;
                ">&larr; Înapoi</button>
                <div style="flex:1;min-width:0;">
                    <input id="session-name-input" type="text" value="${escapeHtml(session.name || '')}"
                        placeholder="Adaugă un nume sesiunii..."
                        style="
                            width:100%;background:transparent;border:none;border-bottom:1px solid rgba(255,255,255,0.15);
                            color:var(--color-text);font-size:16px;font-weight:600;padding:4px 0;outline:none;
                        " />
                </div>
                <button id="btn-save-session-name" style="
                    background:#5C8A7A;border:none;color:#fff;
                    border-radius:8px;padding:7px 14px;font-size:13px;cursor:pointer;flex-shrink:0;
                ">Salvează</button>
            </div>

            <div style="margin-bottom:20px;display:flex;align-items:center;gap:12px;flex-wrap:wrap;">
                <p style="margin:0;font-size:12px;color:rgba(255,255,255,0.4);">Creat la ${dateFormatted}</p>
                ${overwhelmedBadge}
                <label style="display:inline-flex;align-items:center;gap:6px;font-size:12px;color:rgba(255,255,255,0.6);cursor:pointer;">
                    <input type="checkbox" id="session-overwhelmed" ${session.feels_overwhelmed ? 'checked' : ''} style="accent-color:#EF4444;cursor:pointer;">
                    Mă simt copleșit(ă)
                </label>
            </div>

            <div style="
                background:rgba(255,255,255,0.03);border:1px solid rgba(255,255,255,0.08);
                border-radius:10px;padding:16px;margin-bottom:14px;
            ">
                <p style="margin:0 0 10px 0;font-size:13px;font-weight:600;color:rgba(255,255,255,0.7);">Emoții selectate</p>
                <div>${emotionsHTML}</div>
            </div>

            ${sourceType ? `
            <div style="
                background:rgba(255,255,255,0.03);border:1px solid rgba(255,255,255,0.08);
                border-radius:10px;padding:16px;margin-bottom:14px;
            ">
                <p style="margin:0 0 10px 0;font-size:13px;font-weight:600;color:rgba(255,255,255,0.7);">Sursa emoției</p>
                <p style="margin:0 0 8px 0;font-size:12px;color:rgba(255,255,255,0.4);">${sourceTypeLabel}</p>
                <select id="session-source-category" style="
                    width:100%;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.12);
                    border-radius:6px;color:var(--color-text);font-size:13px;padding:7px 10px;
                    margin-bottom:10px;outline:none;cursor:pointer;
                ">
                    <option value="">— Categorie —</option>
                    ${['Universitate','Familie','Job','Relații','Sănătate','Personal'].map(c =>
                        `<option value="${c}" ${(sourceDetails.category === c) ? 'selected' : ''}>${c}</option>`
                    ).join('')}
                </select>
                <textarea id="session-source-description" rows="3" placeholder="Descrie sursa..." style="
                    width:100%;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.12);
                    border-radius:6px;color:var(--color-text);font-size:13px;padding:8px 10px;
                    outline:none;resize:vertical;font-family:var(--font-ui);box-sizing:border-box;
                ">${escapeHtml(sourceDetails.description || '')}</textarea>
            </div>` : ''}

            ${reflectionHTML ? `
            <div style="
                background:rgba(255,255,255,0.03);border:1px solid rgba(255,255,255,0.08);
                border-radius:10px;padding:16px;margin-bottom:14px;
            ">
                <p style="margin:0 0 12px 0;font-size:13px;font-weight:600;color:rgba(255,255,255,0.7);">Reflecție</p>
                ${reflectionHTML}
            </div>` : ''}
        </div>
    `;

    document.getElementById('btn-back-sessions').addEventListener('click', () => renderEmotionJournal());

    document.getElementById('btn-save-session-name').addEventListener('click', async function() {
        const name = document.getElementById('session-name-input').value.trim();
        const feelsOverwhelmed = document.getElementById('session-overwhelmed')?.checked ?? session.feels_overwhelmed;
        const payload = { name: name || null, feels_overwhelmed: feelsOverwhelmed };

        const catEl = document.getElementById('session-source-category');
        const descEl = document.getElementById('session-source-description');
        if (catEl || descEl) {
            payload.source_details = {
                ...(session.source_details || {}),
                category: catEl ? (catEl.value || null) : (session.source_details?.category || null),
                description: descEl ? descEl.value : (session.source_details?.description || '')
            };
        }

        // salveaza reflection_answers editabile (format nou — array per emotie)
        if (Array.isArray(session.reflection_answers) && session.reflection_answers.length > 0) {
            const textKeys = ['q1','q2','q3','q4','q6','q7how','q7why','q7depends'];
            payload.reflection_answers = session.reflection_answers.map(function(a, idx) {
                const updated = Object.assign({}, a);
                textKeys.forEach(function(key) {
                    const el = document.querySelector('textarea[data-emotion-idx="' + idx + '"][data-key="' + key + '"]');
                    if (el) updated[key] = el.value.trim() || null;
                });
                ['q5','q7'].forEach(function(key) {
                    const el = document.querySelector('select[data-emotion-idx="' + idx + '"][data-key="' + key + '"]');
                    if (el) updated[key] = el.value;
                });
                if (Array.isArray(a.exerciseAnswers)) {
                    updated.exerciseAnswers = a.exerciseAnswers.map(function(_, ei) {
                        const el = document.querySelector('textarea[data-emotion-idx="' + idx + '"][data-exercise-idx="' + ei + '"]');
                        return el ? el.value.trim() : _;
                    });
                }
                return updated;
            });
        }

        const r = await authFetch(`/api/emotions/${session.id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });
        if (r && r.ok) {
            this.textContent = 'Salvat!';
            setTimeout(() => { this.textContent = 'Salvează'; }, 1500);
        }
    });
}

function renderEmotionGrid(groupKey) {
    const group = EMOTII[groupKey];
    const gridContainer = document.getElementById('emotion-grid');
    
    if (!gridContainer || !group) return;
    
    const accentRGB = hexToRgb(group.accent);
    
    gridContainer.innerHTML = group.emotii.map(emotion => {
        const isSelected = emotionTrackerState.selectedEmotions[emotion.id] !== undefined;
        const borderStyle = isSelected 
            ? `2px solid ${group.accent}` 
            : '1px solid rgba(255, 255, 255, 0.08)';
        const bgStyle = isSelected
            ? `rgba(${accentRGB.r}, ${accentRGB.g}, ${accentRGB.b}, 0.12)`
            : '#1A1A1E';
        
        return `
            <div class="emotion-card" data-emotion-id="${emotion.id}" data-group="${groupKey}" style="
                background-color: ${bgStyle};
                border: ${borderStyle};
            ">
                ${isSelected ? `<span style="position: absolute; top: 8px; left: 8px; font-size: 12px; color: ${group.accent};">✓</span>` : ''}
                <span style="position: absolute; top: 8px; right: 8px; width: 8px; height: 8px; border-radius: 50%; background-color: ${emotion.culoare};"></span>
                <div class="emotion-card-title">${emotion.nume}</div>
                <div class="emotion-card-intensity">${emotion.intensitate}</div>
            </div>
        `;
    }).join('');
}

function attachEmotionTabListeners() {
    const tabs = document.querySelectorAll('.jurnal-tab-btn');
    
    tabs.forEach(tab => {
        tab.addEventListener('click', function() {
            const groupKey = this.getAttribute('data-tab');
            const group = EMOTII[groupKey];
            
            tabs.forEach(t => {
                t.classList.remove('active');
            });
            
            this.classList.add('active');
            emotionTrackerState.activeTab = groupKey;
            renderEmotionGrid(groupKey);
            attachEmotionCardListenersStep1();
        });
    });
}

function renderEmotionSelectionStep() {
    updateHeader('Cum te simți astăzi?', '');

    emotionTrackerState.selectedEmotions = {};
    emotionTrackerState.activeTab = 'pozitive';

    // restaureaza emotiile selectate anterior
    currentEmotionSession.selectedEmotions.forEach(emotion => {
        emotionTrackerState.selectedEmotions[emotion.id] = emotion;
    });
    
    const masterHTML = `
        <div class="jurnal-master-wrapper">
            <div style="position: relative; top: -8px; font-size: 12px; color: rgba(255, 255, 255, 0.5); margin-bottom: 16px;">
                Pasul 1 din 4
            </div>
            <div class="jurnal-tabs-nav">
                ${Object.entries(EMOTII).map(([key, group]) => `
                    <button class="jurnal-tab-btn emotion-tab ${key === 'pozitive' ? 'active' : ''}" data-tab="${key}" style="color: ${group.accent};">
                        ${group.label}
                    </button>
                `).join('')}
            </div>
            <div class="jurnal-grid" id="emotion-grid">
            </div>
            <div class="jurnal-action-zone">
                <span id="emotion-counter">0 emoții selectate</span>
                <button id="emotion-continue-btn">Continuă →</button>
            </div>
        </div>
    `;
    
    DOM.contentBody.innerHTML = masterHTML;

    renderEmotionGrid('pozitive');
    attachEmotionTabListeners();
    attachEmotionCardListenersStep1();

    const continueBtn = document.getElementById('emotion-continue-btn');
    if (continueBtn) {
        // click + hover se adaugă o singură dată aici, nu în attachEmotionCardListenersStep1
        continueBtn.addEventListener('click', function() {
            const selectedCount = Object.keys(emotionTrackerState.selectedEmotions).length;
            if (selectedCount > 0) {
                currentEmotionSession.selectedEmotions = Object.values(emotionTrackerState.selectedEmotions);
                goToEmotionStep(EmotionJournalStep.SELECT_SOURCE);
            }
        });
        continueBtn.addEventListener('mouseenter', function() {
            if (Object.keys(emotionTrackerState.selectedEmotions).length > 0) {
                this.style.backgroundColor = '#4A7A6A';
            }
        });
        continueBtn.addEventListener('mouseleave', function() {
            if (Object.keys(emotionTrackerState.selectedEmotions).length > 0) {
                this.style.backgroundColor = '#5C8A7A';
            }
        });
    }
}

function attachEmotionCardListenersStep1() {
    const cards = document.querySelectorAll('.emotion-card');
    const counter = document.getElementById('emotion-counter');
    const continueBtn = document.getElementById('emotion-continue-btn');
    const groupKey = emotionTrackerState.activeTab;
    const group = EMOTII[groupKey];
    
    cards.forEach(card => {
        card.addEventListener('mouseenter', function() {
            if (!emotionTrackerState.selectedEmotions[this.getAttribute('data-emotion-id')]) {
                this.style.backgroundColor = 'rgba(255, 255, 255, 0.04)';
                this.style.transform = 'translateY(-2px)';
            }
        });
        
        card.addEventListener('mouseleave', function() {
            const emotionId = this.getAttribute('data-emotion-id');
            if (!emotionTrackerState.selectedEmotions[emotionId]) {
                this.style.backgroundColor = '#1A1A1E';
                this.style.transform = 'translateY(0)';
            }
        });
        
        card.addEventListener('click', function() {
            const emotionId = this.getAttribute('data-emotion-id');
            const cardGroupKey = this.getAttribute('data-group');
            const cardGroup = EMOTII[cardGroupKey];
            const emotion = cardGroup.emotii.find(e => e.id === emotionId);
            
            if (!emotion) return;
            
            if (emotionTrackerState.selectedEmotions[emotionId]) {
                delete emotionTrackerState.selectedEmotions[emotionId];
            } else {
                emotionTrackerState.selectedEmotions[emotionId] = {
                    id: emotion.id,
                    nume: emotion.nume,
                    grupa: cardGroupKey,
                    culoare: emotion.culoare,
                    intensitate: emotion.intensitate
                };
            }
            
            renderEmotionGrid(emotionTrackerState.activeTab);
            attachEmotionCardListenersStep1();
            
            const selectedCount = Object.keys(emotionTrackerState.selectedEmotions).length;
            counter.textContent = `${selectedCount} emoții selectate`;
            counter.style.opacity = selectedCount > 0 ? '1' : '0';
            
            if (selectedCount > 0) {
                continueBtn.style.backgroundColor = '#5C8A7A';
                continueBtn.style.color = '#fff';
                continueBtn.style.cursor = 'pointer';
            } else {
                continueBtn.style.backgroundColor = '#2A2A2E';
                continueBtn.style.color = 'rgba(255, 255, 255, 0.25)';
                continueBtn.style.cursor = 'not-allowed';
            }
        });
    });
    
}

function renderEmotionSourceStep() {
    updateHeader('De unde provin emoțiile tale?', '');
    
    const categoryOptions = ['Universitate', 'Familie', 'Job', 'Relații', 'Sănătate', 'Personal'];
    const selectedCategory = currentEmotionSession.sourceDetails.category;
    const selectedSourceType = currentEmotionSession.sourceType;
    
    const sourceHTML = `
        <div class="jurnal-master-wrapper">
            <div style="position: relative; top: -8px; font-size: 12px; color: rgba(255, 255, 255, 0.5); margin-bottom: 16px;">
                Pasul 2 din 4
            </div>
            <div style="margin-bottom: 24px;">
                <h3 style="font-size: 16px; font-weight: 600; margin-bottom: 16px; color: var(--color-text);">Tipul sursei</h3>
                <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px;">
                    <button class="emotion-source-card ${selectedSourceType === 'persoana_grup' ? 'active' : ''}" data-source="persoana_grup" style="
                        padding: 20px 16px;
                        background-color: ${selectedSourceType === 'persoana_grup' ? 'rgba(92, 138, 122, 0.2)' : '#1A1A1E'};
                        border: ${selectedSourceType === 'persoana_grup' ? '2px solid #5C8A7A' : '1px solid rgba(255, 255, 255, 0.08)'};
                        border-radius: 12px;
                        color: var(--color-text);
                        font-size: 15px;
                        font-weight: 600;
                        cursor: pointer;
                        transition: all 200ms ease;
                    ">Persoană / Grup</button>
                    <button class="emotion-source-card ${selectedSourceType === 'eveniment_proces_loc_obiect' ? 'active' : ''}" data-source="eveniment_proces_loc_obiect" style="
                        padding: 20px 16px;
                        background-color: ${selectedSourceType === 'eveniment_proces_loc_obiect' ? 'rgba(92, 138, 122, 0.2)' : '#1A1A1E'};
                        border: ${selectedSourceType === 'eveniment_proces_loc_obiect' ? '2px solid #5C8A7A' : '1px solid rgba(255, 255, 255, 0.08)'};
                        border-radius: 12px;
                        color: var(--color-text);
                        font-size: 15px;
                        font-weight: 600;
                        cursor: pointer;
                        transition: all 200ms ease;
                    ">Eveniment / Proces / Loc / Obiect</button>
                </div>
            </div>
            
            <div style="margin-bottom: 24px;">
                <h3 style="font-size: 16px; font-weight: 600; margin-bottom: 12px; color: var(--color-text);">Categoria</h3>
                <select id="emotion-source-category" style="
                    width: 100%;
                    padding: 12px;
                    background-color: #1A1A1E;
                    border: 1px solid rgba(255, 255, 255, 0.08);
                    border-radius: 8px;
                    color: var(--color-text);
                    font-size: 14px;
                    font-family: var(--font-ui);
                ">
                    <option value="">-- Selectează o categorie --</option>
                    ${categoryOptions.map(cat => `<option value="${cat}" ${selectedCategory === cat ? 'selected' : ''}>${cat}</option>`).join('')}
                </select>
            </div>
            
            <div style="margin-bottom: 24px;">
                <h3 style="font-size: 16px; font-weight: 600; margin-bottom: 12px; color: var(--color-text);">Descriere scurtă</h3>
                <textarea id="emotion-source-description" placeholder="Descrie foarte pe scurt situația..." style="
                    width: 100%;
                    padding: 12px;
                    background-color: #1A1A1E;
                    border: 1px solid rgba(255, 255, 255, 0.08);
                    border-radius: 8px;
                    color: var(--color-text);
                    font-size: 14px;
                    font-family: var(--font-ui);
                    min-height: 80px;
                    resize: vertical;
                ">${escapeHtml(currentEmotionSession.sourceDetails.description || '')}</textarea>
            </div>
            
            <div class="jurnal-action-zone" style="justify-content: flex-end; gap: 12px;">
                <button id="emotion-source-back-btn" style="
                    padding: 12px 24px;
                    background-color: #2A2A2E;
                    color: var(--color-text);
                    border: 1px solid rgba(255, 255, 255, 0.08);
                    border-radius: 8px;
                    font-size: 14px;
                    font-weight: 600;
                    cursor: pointer;
                    transition: all 200ms ease;
                ">← Înapoi</button>
                <button id="emotion-source-continue-btn" style="
                    padding: 12px 24px;
                    background-color: #2A2A2E;
                    color: rgba(255, 255, 255, 0.25);
                    border: none;
                    border-radius: 8px;
                    font-size: 14px;
                    font-weight: 600;
                    cursor: not-allowed;
                    transition: all 200ms ease;
                ">Continuă →</button>
            </div>
        </div>
    `;
    
    DOM.contentBody.innerHTML = sourceHTML;
    attachEmotionSourceListeners();
}

function attachEmotionSourceListeners() {
    const sourceCards = document.querySelectorAll('.emotion-source-card');
    const categorySelect = document.getElementById('emotion-source-category');
    const descriptionTextarea = document.getElementById('emotion-source-description');
    const continueBtn = document.getElementById('emotion-source-continue-btn');
    const backBtn = document.getElementById('emotion-source-back-btn');
    
    function updateContinueButton() {
        const hasSourceType = currentEmotionSession.sourceType !== null;
        const hasCategory = currentEmotionSession.sourceDetails.category !== null && currentEmotionSession.sourceDetails.category !== '';
        const hasDescription = descriptionTextarea.value.trim() !== '';
        
        if (hasSourceType && hasCategory && hasDescription) {
            continueBtn.style.backgroundColor = '#5C8A7A';
            continueBtn.style.color = '#fff';
            continueBtn.style.cursor = 'pointer';
        } else {
            continueBtn.style.backgroundColor = '#2A2A2E';
            continueBtn.style.color = 'rgba(255, 255, 255, 0.25)';
            continueBtn.style.cursor = 'not-allowed';
        }
    }
    
    sourceCards.forEach(card => {
        card.addEventListener('click', function() {
            const source = this.getAttribute('data-source');
            currentEmotionSession.sourceType = source;

            sourceCards.forEach(c => {
                c.classList.remove('active');
                c.style.backgroundColor = '#1A1A1E';
                c.style.border = '1px solid rgba(255, 255, 255, 0.08)';
                c.style.color = 'var(--color-text)';
            });
            this.classList.add('active');
            this.style.backgroundColor = 'rgba(92, 138, 122, 0.2)';
            this.style.border = '2px solid #5C8A7A';
            this.style.color = '#5C8A7A';

            updateContinueButton();
        });
    });
    
    categorySelect.addEventListener('change', function() {
        currentEmotionSession.sourceDetails.category = this.value || null;
        updateContinueButton();
    });
    
    descriptionTextarea.addEventListener('input', function() {
        currentEmotionSession.sourceDetails.description = this.value;
        updateContinueButton();
    });
    
    continueBtn.addEventListener('click', function() {
        if (currentEmotionSession.sourceType && currentEmotionSession.sourceDetails.category && descriptionTextarea.value.trim()) {
            goToEmotionStep(EmotionJournalStep.REFLECTION);
        }
    });
    
    backBtn.addEventListener('click', function() {
        goToEmotionStep(EmotionJournalStep.SELECT_EMOTIONS);
    });
    
    updateContinueButton();
}



function getOrInitEmotionAnswer(index) {
    if (!currentEmotionSession.reflectionAnswers[index]) {
        var emotion = currentEmotionSession.selectedEmotions[index];
        currentEmotionSession.reflectionAnswers[index] = {
            emotionId: emotion.id,
            emotionNume: emotion.nume,
            q1: '', q2: '', q3: '', q4: '',
            q5: null,
            q6: '', q7: null,
            q7how: '', q7why: '', q7depends: '',
            exerciseStep: 0,
            exerciseAnswers: ['', '', '', '', '', '']
        };
    }
    return currentEmotionSession.reflectionAnswers[index];
}

function renderEmotionReflectionStep() {
    var idx     = currentEmotionSession.emotionPageIndex;
    var total   = currentEmotionSession.selectedEmotions.length;
    var emotion = currentEmotionSession.selectedEmotions[idx];
    var ans     = getOrInitEmotionAnswer(idx);
    var sourceType = currentEmotionSession.sourceType;

    var q1Label = sourceType === 'persoana_grup'
        ? 'Ce persoană / grup m-a făcut să simt această emoție?'
        : 'În ce moment am început să simt această emoție?';

    updateHeader('Reflecție ghidată', 'Emoția: ' + emotion.nume + ' — Pasul 3 din 4');

    function ynBtn(fld, val, label, ac) {
        var active = ans[fld] === val;
        return '<button class="q5-btn" data-field="' + fld + '" data-val="' + val + '" style="padding:10px 24px;border-radius:8px;font-size:14px;font-weight:600;cursor:pointer;transition:all 180ms ease;border:2px solid ' + (active ? ac : 'rgba(255,255,255,0.12)') + ';background:' + (active ? ac + '22' : 'transparent') + ';color:' + (active ? ac : 'rgba(255,255,255,0.5)') + ';">' + label + '</button>';
    }

    var q5Block =
        '<div id="q5-block" style="margin-bottom:20px;">' +
        '<label style="display:block;font-size:14px;font-weight:600;color:var(--color-text);margin-bottom:10px;">5. Dacă voi vorbi despre problema mea, m-aș putea simți mai bine?</label>' +
        '<div style="display:flex;gap:10px;">' + ynBtn('q5','da','Da','#5C8A7A') + ynBtn('q5','nu','Nu','#EF4444') + '</div>' +
        '</div>';

    var q6q7Block =
        '<div id="q6q7-block" style="display:' + (ans.q5 === 'nu' ? 'block' : 'none') + ';">' +
        '<div style="margin-bottom:20px;"><label style="display:block;font-size:14px;font-weight:600;color:var(--color-text);margin-bottom:8px;">6. Ce ar trebui să se întâmple ca să te simți mai bine?</label>' +
        '<textarea id="rf-q6" placeholder="Descrie ce ar schimba situația..." style="width:100%;padding:12px;background:#1A1A1E;border:1px solid rgba(255,255,255,0.08);border-radius:8px;color:var(--color-text);font-size:14px;font-family:var(--font-ui);min-height:70px;resize:vertical;">' + (ans.q6 || '') + '</textarea></div>' +
        '<div style="margin-bottom:20px;"><label style="display:block;font-size:14px;font-weight:600;color:var(--color-text);margin-bottom:10px;">7. Aș putea face EU ceva pentru a începe să mă simt mai bine?</label>' +
        '<div style="display:flex;gap:10px;margin-bottom:14px;">' + ynBtn('q7','da','Da','#5C8A7A') + ynBtn('q7','nu','Nu','#EF4444') + '</div>' +
        '<div id="q7-da-block" style="display:' + (ans.q7 === 'da' ? 'block' : 'none') + ';">' +
        '<label style="display:block;font-size:13px;color:rgba(255,255,255,0.6);margin-bottom:6px;">Cum?</label>' +
        '<textarea id="rf-q7how" placeholder="Descrie cum vei face față situației..." style="width:100%;padding:12px;background:#1A1A1E;border:1px solid rgba(255,255,255,0.08);border-radius:8px;color:var(--color-text);font-size:14px;font-family:var(--font-ui);min-height:60px;resize:vertical;">' + (ans.q7how || '') + '</textarea>' +
        '<button id="btn-create-goal-from-reflection" style="margin-top:10px;padding:10px 18px;background:#F59E0B;color:#000;border:none;border-radius:8px;font-size:13px;font-weight:600;cursor:pointer;">Creează un scop pentru asta</button>' +
        '</div>' +
        '<div id="q7-nu-block" style="display:' + (ans.q7 === 'nu' ? 'block' : 'none') + ';">' +
        '<label style="display:block;font-size:13px;color:rgba(255,255,255,0.6);margin-bottom:6px;">De ce?</label>' +
        '<textarea id="rf-q7why" placeholder="De ce nu ai putea rezolva singur(ă)..." style="width:100%;padding:12px;background:#1A1A1E;border:1px solid rgba(255,255,255,0.08);border-radius:8px;color:var(--color-text);font-size:14px;font-family:var(--font-ui);min-height:60px;resize:vertical;">' + (ans.q7why || '') + '</textarea>' +
        '<label style="display:block;font-size:13px;color:rgba(255,255,255,0.6);margin:12px 0 6px;">Ce depinde de mine în această situație?</label>' +
        '<textarea id="rf-q7depends" placeholder="Ce acțiuni sunt în puterea ta..." style="width:100%;padding:12px;background:#1A1A1E;border:1px solid rgba(255,255,255,0.08);border-radius:8px;color:var(--color-text);font-size:14px;font-family:var(--font-ui);min-height:60px;resize:vertical;">' + (ans.q7depends || '') + '</textarea>' +
        '<div style="background:rgba(92,138,122,0.07);border:1px solid rgba(92,138,122,0.2);border-radius:10px;padding:16px;margin-top:14px;">' +
        '<p style="margin:0 0 8px;font-size:13px;font-weight:700;color:#5C8A7A;">Reține</p>' +
        '<p style="margin:0 0 8px;font-size:13px;color:rgba(255,255,255,0.8);line-height:1.6;">Ai făcut tot ce ai putut, cum ai putut, aici și acum. Nu îți poți cere mai mult decât atât.</p>' +
        '<p style="margin:0 0 0;font-size:13px;color:rgba(255,255,255,0.75);line-height:1.6;">Dacă ai depus tot efortul posibil, nu mai are sens să îți faci griji pentru ceea ce nu poți controla.</p>' +
        '<p style="margin:10px 0 0;font-size:12px;color:rgba(255,255,255,0.45);font-style:italic;border-top:1px solid rgba(92,138,122,0.15);padding-top:10px;">&#8222;Nu suferim din cauza a ceea ce ni se întâmplă, ci din cauza modului în care privim ceea ce ni se întâmplă.&#8221; — <strong>Epictet</strong></p>' +
        '</div></div></div>' +
        '</div>';

    DOM.contentBody.innerHTML =
        '<div class="jurnal-master-wrapper">' +
        '<div style="font-size:12px;color:rgba(255,255,255,0.5);margin-bottom:16px;">Pasul 3 din 4 &nbsp;|&nbsp; Emoția ' + (idx + 1) + ' din ' + total + ': <strong style="color:' + (emotion.culoare || 'var(--color-text)') + ';">' + emotion.nume + '</strong></div>' +

        '<div style="margin-bottom:20px;"><label style="display:block;font-size:14px;font-weight:600;color:var(--color-text);margin-bottom:8px;">1. ' + q1Label + '</label>' +
        '<textarea id="rf-q1" placeholder="Descrie..." style="width:100%;padding:12px;background:#1A1A1E;border:1px solid rgba(255,255,255,0.08);border-radius:8px;color:var(--color-text);font-size:14px;font-family:var(--font-ui);min-height:70px;resize:vertical;">' + (ans.q1 || '') + '</textarea></div>' +

        '<div style="margin-bottom:20px;"><label style="display:block;font-size:14px;font-weight:600;color:var(--color-text);margin-bottom:8px;">2. Scrie detaliat ce anume a provocat această emoție:</label>' +
        '<textarea id="rf-q2" placeholder="Descriere detaliată..." style="width:100%;padding:12px;background:#1A1A1E;border:1px solid rgba(255,255,255,0.08);border-radius:8px;color:var(--color-text);font-size:14px;font-family:var(--font-ui);min-height:70px;resize:vertical;">' + (ans.q2 || '') + '</textarea></div>' +

        '<div style="margin-bottom:20px;"><label style="display:block;font-size:14px;font-weight:600;color:var(--color-text);margin-bottom:8px;">3. La ce încep să mă gândesc când sunt cuprins(ă) de această emoție?</label>' +
        '<textarea id="rf-q3" placeholder="Gândurile care apar..." style="width:100%;padding:12px;background:#1A1A1E;border:1px solid rgba(255,255,255,0.08);border-radius:8px;color:var(--color-text);font-size:14px;font-family:var(--font-ui);min-height:70px;resize:vertical;">' + (ans.q3 || '') + '</textarea></div>' +

        '<div style="margin-bottom:24px;"><label style="display:block;font-size:14px;font-weight:600;color:var(--color-text);margin-bottom:8px;">4. De ce a fost provocată anume această emoție şi nu alta?</label>' +
        '<textarea id="rf-q4" placeholder="Rădăcinile emoției..." style="width:100%;padding:12px;background:#1A1A1E;border:1px solid rgba(255,255,255,0.08);border-radius:8px;color:var(--color-text);font-size:14px;font-family:var(--font-ui);min-height:70px;resize:vertical;">' + (ans.q4 || '') + '</textarea></div>' +

        q5Block + q6q7Block +

        '<div class="jurnal-action-zone" style="justify-content:flex-end;gap:12px;margin-top:24px;">' +
        '<button id="emotion-reflection-back-btn" style="padding:12px 24px;background:#2A2A2E;color:var(--color-text);border:1px solid rgba(255,255,255,0.08);border-radius:8px;font-size:14px;font-weight:600;cursor:pointer;">← Înapoi</button>' +
        '<button id="emotion-reflection-continue-btn" style="padding:12px 24px;background:#5C8A7A;color:#fff;border:none;border-radius:8px;font-size:14px;font-weight:600;cursor:pointer;">' + (idx < total - 1 ? 'Emoția următoare →' : 'Spre sumar →') + '</button>' +
        '</div></div>';

    attachEmotionReflectionListeners();
}

function renderEmotionReflectionExercise() {
    var idx   = currentEmotionSession.emotionPageIndex;
    var total = currentEmotionSession.selectedEmotions.length;
    var ans   = getOrInitEmotionAnswer(idx);
    if (!ans.exerciseAnswers) ans.exerciseAnswers = ['', '', '', '', '', ''];
    if (ans.exerciseStep === undefined) ans.exerciseStep = 0;

    var steps = [
        {
            roman: 'I',
            title: 'Spui tot ce simți',
            instruction: 'Exprimă tot ce simți față de această situație sau persoană. Scrie fără cenzură, fără să te judeci, până când simți că nu mai ai nimic de adăugat.',
            placeholder: 'Scrie tot ce simți...',
            note: ''
        },
        {
            roman: 'II',
            title: 'Exprimi regret și empatie',
            instruction: 'Exprimă regret și empatie față de persoana implicată sau față de tine însuți. Continuă până când simți că ai secat.',
            placeholder: 'Exprimă regretul și empatia ta...',
            note: ''
        },
        {
            roman: 'III',
            title: 'Îți ceri scuze / Te ierți',
            instruction: 'Cere-ți scuze sau iartă-te pe tine însuți pentru tot ceea ce ai făcut. Continuă până când simți că ai secat.',
            placeholder: 'Scrie scuzele sau iertarea ta...',
            note: ''
        },
        {
            roman: 'IV',
            title: 'Analizezi situația',
            instruction: 'Privește situația cu ochii altei persoane sau dintr-o perspectivă generală, detașată. Ce ar vedea cineva din exterior?',
            placeholder: 'Cum ar vedea altcineva această situație?...',
            note: ''
        },
        {
            roman: 'V',
            title: 'Îi mulțumești',
            instruction: 'Mulțumește persoanei sau situației pentru experiența oferită, care te-a făcut mai puternic. Ce ai învățat din aceasta?',
            placeholder: 'Mulțumiri și lecții învățate...',
            note: 'Nu trebuie să mulțumești de fiecare dată — fă-o doar dacă simți că este autentic.'
        },
        {
            roman: 'VI',
            title: 'Ieși din joc',
            instruction: 'Izolează-te mental de această persoană sau situație. Declară că ai făcut tot ce ai putut și închide acest capitol.',
            placeholder: '"Am făcut tot ce am putut, cu ceea ce am avut, în măsura în care am știut mai bine..."',
            note: ''
        }
    ];

    var step = steps[ans.exerciseStep];
    var isLast = ans.exerciseStep === steps.length - 1;
    var isFirst = ans.exerciseStep === 0;

    updateHeader('Exercițiu de eliberare emoțională', step.roman + '. ' + step.title);

    var dotsHTML = steps.map(function(s, i) {
        var active = i === ans.exerciseStep;
        var done   = i < ans.exerciseStep;
        return '<span style="display:inline-block;width:' + (active ? '20px' : '8px') + ';height:8px;border-radius:4px;background:' +
            (active ? '#5C8A7A' : done ? 'rgba(92,138,122,0.4)' : 'rgba(255,255,255,0.15)') +
            ';margin:0 3px;transition:all 200ms ease;"></span>';
    }).join('');

    DOM.contentBody.innerHTML =
        '<div class="jurnal-master-wrapper">' +
        '<div style="font-size:12px;color:rgba(255,255,255,0.5);margin-bottom:20px;display:flex;align-items:center;justify-content:space-between;">' +
        '<span>Exercițiu · Pasul ' + (ans.exerciseStep + 1) + ' din ' + steps.length + '</span>' +
        '<div>' + dotsHTML + '</div>' +
        '</div>' +

        '<div style="background:rgba(92,138,122,0.07);border:1px solid rgba(92,138,122,0.2);border-radius:12px;padding:20px;margin-bottom:20px;">' +
        '<div style="display:flex;align-items:baseline;gap:10px;margin-bottom:10px;">' +
        '<span style="font-size:18px;font-weight:800;color:#5C8A7A;">' + step.roman + '.</span>' +
        '<span style="font-size:15px;font-weight:700;color:var(--color-text);">' + step.title + '</span>' +
        '</div>' +
        '<p style="margin:0;font-size:13px;color:rgba(255,255,255,0.75);line-height:1.65;">' + step.instruction + '</p>' +
        (step.note ? '<p style="margin:10px 0 0;font-size:12px;color:rgba(255,255,255,0.4);font-style:italic;">' + step.note + '</p>' : '') +
        '</div>' +

        '<textarea id="exercise-textarea" placeholder="' + step.placeholder + '" style="' +
        'width:100%;padding:14px;background:#1A1A1E;border:1px solid rgba(255,255,255,0.08);' +
        'border-radius:10px;color:var(--color-text);font-size:14px;font-family:var(--font-ui);' +
        'min-height:180px;resize:vertical;line-height:1.6;">' + (ans.exerciseAnswers[ans.exerciseStep] || '') + '</textarea>' +

        '<div class="jurnal-action-zone" style="justify-content:space-between;gap:12px;margin-top:20px;">' +
        '<button id="exercise-back-btn" style="padding:12px 20px;background:#2A2A2E;color:var(--color-text);border:1px solid rgba(255,255,255,0.08);border-radius:8px;font-size:14px;font-weight:600;cursor:pointer;">' +
        (isFirst ? '← Înapoi la întrebări' : '← Pasul anterior') + '</button>' +
        '<button id="exercise-continue-btn" style="padding:12px 24px;background:#5C8A7A;color:#fff;border:none;border-radius:8px;font-size:14px;font-weight:600;cursor:pointer;">' +
        (isLast ? (idx < total - 1 ? 'Emoția următoare →' : 'Spre sumar →') : 'Pasul următor →') + '</button>' +
        '</div></div>';

    var textarea = document.getElementById('exercise-textarea');
    textarea.addEventListener('input', function() {
        ans.exerciseAnswers[ans.exerciseStep] = this.value;
    });
    textarea.focus();

    document.getElementById('exercise-back-btn').addEventListener('click', function() {
        ans.exerciseAnswers[ans.exerciseStep] = textarea.value;
        if (isFirst) {
            ans.exerciseStep = 0;
            renderEmotionReflectionStep();
        } else {
            ans.exerciseStep--;
            renderEmotionReflectionExercise();
        }
    });

    document.getElementById('exercise-continue-btn').addEventListener('click', function() {
        ans.exerciseAnswers[ans.exerciseStep] = textarea.value;
        if (!isLast) {
            ans.exerciseStep++;
            renderEmotionReflectionExercise();
        } else {
            ans.exerciseStep = 0;
            if (idx < total - 1) {
                currentEmotionSession.emotionPageIndex++;
                renderEmotionReflectionStep();
            } else {
                goToEmotionStep(EmotionJournalStep.SUMMARY);
            }
        }
    });
}


function attachEmotionReflectionListeners() {
    var idx   = currentEmotionSession.emotionPageIndex;
    var total = currentEmotionSession.selectedEmotions.length;
    var ans   = currentEmotionSession.reflectionAnswers[idx];

    var textFields = [
        { id: 'rf-q1', key: 'q1' }, { id: 'rf-q2', key: 'q2' },
        { id: 'rf-q3', key: 'q3' }, { id: 'rf-q4', key: 'q4' },
        { id: 'rf-q6', key: 'q6' }, { id: 'rf-q7how', key: 'q7how' },
        { id: 'rf-q7why', key: 'q7why' }, { id: 'rf-q7depends', key: 'q7depends' }
    ];
    textFields.forEach(function(f) {
        var el = document.getElementById(f.id);
        if (el) el.addEventListener('input', function() { ans[f.key] = el.value; });
    });

    document.querySelectorAll('.q5-btn').forEach(function(btn) {
        btn.addEventListener('click', function() {
            var field = this.dataset.field;
            var val   = this.dataset.val;
            ans[field] = val;

            document.querySelectorAll('.q5-btn[data-field="' + field + '"]').forEach(function(b) {
                var ac = b.dataset.val === 'da' ? '#5C8A7A' : '#EF4444';
                var isActive = b.dataset.val === val;
                b.style.border     = isActive ? '2px solid ' + ac : '2px solid rgba(255,255,255,0.12)';
                b.style.background = isActive ? ac + '22' : 'transparent';
                b.style.color      = isActive ? ac : 'rgba(255,255,255,0.5)';
            });

            if (field === 'q5') {
                var q6q7 = document.getElementById('q6q7-block');
                if (q6q7) q6q7.style.display = val === 'nu' ? 'block' : 'none';
                if (val === 'da') renderEmotionReflectionExercise();
            }
            if (field === 'q7') {
                var daBlock = document.getElementById('q7-da-block');
                var nuBlock = document.getElementById('q7-nu-block');
                if (daBlock) daBlock.style.display = val === 'da' ? 'block' : 'none';
                if (nuBlock) nuBlock.style.display = val === 'nu' ? 'block' : 'none';
            }
        });
    });

    var createGoalBtn = document.getElementById('btn-create-goal-from-reflection');
    if (createGoalBtn) {
        createGoalBtn.addEventListener('click', function() {
            var howEl = document.getElementById('rf-q7how');
            if (howEl) ans.q7how = howEl.value.trim();
            var how = ans.q7how;
            switchTab('planificare');
            setTimeout(function() {
                var banner = document.createElement('div');
                banner.style.cssText = 'position:fixed;top:80px;left:50%;transform:translateX(-50%);background:rgba(92,138,122,0.95);color:#fff;padding:16px 24px;border-radius:10px;font-size:14px;line-height:1.5;z-index:9999;max-width:500px;text-align:center;box-shadow:0 8px 32px rgba(0,0,0,0.4);';
                banner.innerHTML = '<p style="margin:0 0 6px;font-weight:700;">Creează un scop din această reflecție</p>' +
                    '<p style="margin:0 0 10px;font-size:13px;opacity:0.9;">&#8222;' + (how || 'Planifică acțiunile descoperite în reflecție') + '&#8221;</p>' +
                    '<p style="margin:0;font-size:12px;font-style:italic;opacity:0.75;">&#8222;Suferim mai mult în mintea noastră decât în realitate.&#8221; — Seneca</p>';
                document.body.appendChild(banner);
                setTimeout(function() { banner.remove(); }, 6000);
            }, 200);
        });
    }

    var backBtn = document.getElementById('emotion-reflection-back-btn');
    var continueBtn = document.getElementById('emotion-reflection-continue-btn');
    if (backBtn) {
        backBtn.addEventListener('click', function() {
            if (idx === 0) {
                goToEmotionStep(EmotionJournalStep.SELECT_SOURCE);
            } else {
                currentEmotionSession.emotionPageIndex--;
                renderEmotionReflectionStep();
            }
        });
    }
    if (continueBtn) {
        continueBtn.addEventListener('click', function() {
            if (!ans.q5) {
                continueBtn.style.background = '#EF4444';
                setTimeout(function() { continueBtn.style.background = '#5C8A7A'; }, 1500);
                var lbl = document.getElementById('q5-block');
                if (lbl) { lbl.style.outline = '2px solid #EF4444'; lbl.style.borderRadius = '8px'; lbl.style.padding = '8px'; setTimeout(function(){ lbl.style.outline = ''; lbl.style.padding = ''; }, 1800); }
                return;
            }
            // consecvent cu click-ul direct pe „Da": raspunsul „da" duce la exercitiul de eliberare,
            // nu sare peste el cum se intampla daca te intorci la intrebari si apesi „continua"
            if (ans.q5 === 'da') { renderEmotionReflectionExercise(); return; }
            if (ans.q5 === 'nu') {
                var q6el = document.getElementById('rf-q6');
                var q6val = q6el ? q6el.value.trim() : ans.q6;
                if (!q6val) {
                    if (q6el) { q6el.style.border = '2px solid #EF4444'; q6el.style.outline = 'none'; setTimeout(function(){ q6el.style.border = '1px solid rgba(255,255,255,0.08)'; }, 1800); q6el.scrollIntoView({behavior:'smooth', block:'center'}); }
                    continueBtn.style.background = '#EF4444';
                    setTimeout(function() { continueBtn.style.background = '#5C8A7A'; }, 1500);
                    return;
                }
                if (!ans.q7) {
                    var q7block = document.getElementById('q6q7-block');
                    if (q7block) { q7block.style.outline = '2px solid #EF4444'; q7block.style.borderRadius = '8px'; setTimeout(function(){ q7block.style.outline = ''; }, 1800); }
                    continueBtn.style.background = '#EF4444';
                    setTimeout(function() { continueBtn.style.background = '#5C8A7A'; }, 1500);
                    return;
                }
            }
            function proceedToNext() {
                if (idx < total - 1) {
                    currentEmotionSession.emotionPageIndex++;
                    renderEmotionReflectionStep();
                } else {
                    goToEmotionStep(EmotionJournalStep.SUMMARY);
                }
            }

            if (ans.q5 === 'nu' && ans.q7 === 'nu') {
                var overlay = document.createElement('div');
                overlay.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.7);z-index:9998;display:flex;align-items:center;justify-content:center;padding:20px;';
                overlay.innerHTML =
                    '<div style="background:#1E1E22;border:1px solid rgba(217,119,6,0.4);border-radius:14px;padding:28px 24px;max-width:480px;width:100%;">' +
                    '<p style="margin:0 0 10px;font-size:14px;font-weight:700;color:#D97706;">Avertisment important</p>' +
                    '<p style="margin:0 0 12px;font-size:13px;color:rgba(255,255,255,0.85);line-height:1.65;">Evitarea problemelor nu este o soluție! Ea doar agravează situația.</p>' +
                    '<p style="margin:0 0 14px;font-size:13px;color:rgba(255,255,255,0.75);line-height:1.65;">Consumul de alcool, droguri, nicotină sau alte metode de desensibilizare — scufundarea în social media, pornografie etc. — nu îți vor rezolva niciodată problema și vor înrăutăți lucrurile.</p>' +
                    '<p style="margin:0 0 18px;font-size:13px;font-weight:600;color:rgba(255,255,255,0.95);">Încearcă să faci tot ce poți, cu ceea ce ai, aici și acum.</p>' +
                    '<p style="margin:0 0 20px;font-size:12px;color:rgba(255,255,255,0.45);font-style:italic;border-top:1px solid rgba(217,119,6,0.2);padding-top:12px;">&#8222;Suferim mai mult în mintea noastră decât în realitate.&#8221; — <strong>Seneca</strong></p>' +
                    '<button id="warning-confirm-btn" style="width:100%;padding:12px;background:#5C8A7A;color:#fff;border:none;border-radius:8px;font-size:14px;font-weight:600;cursor:pointer;">Am înțeles, continuă →</button>' +
                    '</div>';
                document.body.appendChild(overlay);
                document.getElementById('warning-confirm-btn').addEventListener('click', function() {
                    overlay.remove();
                    proceedToNext();
                });
                overlay.addEventListener('click', function(e) {
                    if (e.target === overlay) { overlay.remove(); proceedToNext(); }
                });
            } else {
                proceedToNext();
            }
        });
    }
}

// draft-uri de scopuri generate din sesiuni (doar in memorie, fara salvare)
let emotionGeneratedGoalsDrafts = [];

function renderEmotionSummaryStep() {
    updateHeader('Rezumat sesiunii', '');

    const emotionsList = currentEmotionSession.selectedEmotions
        .map(e => `<span style="display: inline-block; background-color: rgba(92, 138, 122, 0.2); border: 1px solid #5C8A7A; padding: 6px 12px; border-radius: 6px; margin-right: 8px; margin-bottom: 8px; font-size: 13px;">${e.nume}</span>`)
        .join('');
    
    const sourceTypeLabel = currentEmotionSession.sourceType === 'persoana_grup' ? 'Persoană / Grup' : 'Eveniment / Proces / Loc / Obiect';
    
    const getSummaryLine = (text) => {
        if (!text) return '—';
        const sentences = text.split(/[.!?]+/);
        return sentences[0].trim().substring(0, 80) + (sentences[0].trim().length > 80 ? '...' : '');
    };
    
    const dateObj = new Date(currentEmotionSession.sessionMeta.date + 'T00:00:00');
    const dateFormatted = new Intl.DateTimeFormat('ro-RO', { 
        day: 'numeric', 
        month: 'long', 
        year: 'numeric' 
    }).format(dateObj);
    
    const emotionCount = currentEmotionSession.selectedEmotions.length;
    const generatedInsight = `Ai lucrat azi cu ${emotionCount} emoți${emotionCount !== 1 ? 'i' : 'e'}, pornind de la o situație din categoria <strong>${escapeHtml(currentEmotionSession.sourceDetails.category)}</strong>.`;
    
    const warningBlock = currentEmotionSession.reflectionAnswers.some(function(a){return a.q7 === 'nu';}) ? `
        <div style="background-color: rgba(217, 119, 6, 0.12); border: 1px solid rgba(217, 119, 6, 0.3); border-radius: 12px; padding: 20px; margin-bottom: 24px;">
            <h4 style="font-size: 13px; font-weight: 700; color: #D97706; margin: 0 0 12px 0;">Avertisment ferm</h4>
            <p style="font-size: 13px; color: rgba(255, 255, 255, 0.8); margin: 0 0 12px 0; line-height: 1.6;">
                Evitarea problemelor, alcoolul, drogurile, nicotina, social media excesivă, pornografia și alte forme de „amorțire" emoțională nu rezolvă problema – o agravează. 
                <br/><br/>
                <strong>Încearcă să faci tot ce poți, cu ceea ce ai, aici și acum.</strong>
            </p>
            <p style="font-size: 12px; color: rgba(255, 255, 255, 0.7); margin: 12px 0 0 0; font-style: italic; border-top: 1px solid rgba(217, 119, 6, 0.2); padding-top: 12px;">
                „Suferim mai mult în mintea noastră decât în realitate" — <strong>Seneca</strong>
            </p>
        </div>
    ` : '';
    
    const summaryHTML = `
        <div class="jurnal-master-wrapper">
            <div style="position: relative; top: -8px; font-size: 12px; color: rgba(255, 255, 255, 0.5); margin-bottom: 16px;">
                Pasul 4 din 4
            </div>
            
            <div style="background-color: rgba(92, 138, 122, 0.08); border: 1px solid rgba(92, 138, 122, 0.2); border-radius: 12px; padding: 20px; margin-bottom: 24px;">
                <label style="display: block; font-size: 12px; font-weight: 600; color: rgba(255, 255, 255, 0.6); margin-bottom: 8px;">NUMELE SESIUNII</label>
                <input 
                    id="emotion-session-name-input" 
                    type="text" 
                    placeholder="ex: Sesiunea de seară după facultate" 
                    value="${escapeHtml(currentEmotionSession.sessionMeta.name || '')}"
                    style="
                        width: 100%;
                        padding: 10px 12px;
                        background-color: #1A1A1E;
                        border: 1px solid rgba(92, 138, 122, 0.3);
                        border-radius: 6px;
                        color: var(--color-text);
                        font-size: 13px;
                        font-family: var(--font-ui);
                        box-sizing: border-box;
                    "
                />
                <p style="font-size: 12px; color: rgba(255, 255, 255, 0.5); margin: 8px 0 0 0;">Creat pe: <strong>${dateFormatted}</strong></p>
            </div>
            
            <div style="background-color: rgba(99, 102, 241, 0.08); border: 1px solid rgba(99, 102, 241, 0.2); border-radius: 12px; padding: 16px; margin-bottom: 24px;">
                <p style="font-size: 13px; color: rgba(255, 255, 255, 0.8); margin: 0; line-height: 1.5;">
                    ${generatedInsight}
                </p>
            </div>
            
            ${warningBlock}
            
            <div style="background-color: rgba(92, 138, 122, 0.08); border: 1px solid rgba(92, 138, 122, 0.2); border-radius: 12px; padding: 20px; margin-bottom: 24px;">
                <h4 style="font-size: 14px; font-weight: 600; color: var(--color-text); margin-bottom: 12px;">Emoții selectate</h4>
                <div>${emotionsList}</div>
            </div>
            
            <div style="background-color: rgba(92, 138, 122, 0.08); border: 1px solid rgba(92, 138, 122, 0.2); border-radius: 12px; padding: 20px; margin-bottom: 24px;">
                <h4 style="font-size: 14px; font-weight: 600; color: var(--color-text); margin-bottom: 12px;">Sursa emoțiilor</h4>
                <p style="font-size: 13px; color: rgba(255, 255, 255, 0.7); margin: 0;">
                    <strong>${sourceTypeLabel}</strong> — ${escapeHtml(currentEmotionSession.sourceDetails.category)}
                </p>
                <p style="font-size: 13px; color: rgba(255, 255, 255, 0.7); margin: 8px 0 0 0;">${escapeHtml(currentEmotionSession.sourceDetails.description)}</p>
            </div>
            
            <div style="background-color: rgba(92, 138, 122, 0.08); border: 1px solid rgba(92, 138, 122, 0.2); border-radius: 12px; padding: 20px; margin-bottom: 24px;">
                <h4 style="font-size: 14px; font-weight: 600; color: var(--color-text); margin-bottom: 14px;">Reflecție per emoție</h4>
                ${(currentEmotionSession.reflectionAnswers || []).map((a, _ri) => {
                    const _last = _ri === currentEmotionSession.reflectionAnswers.length - 1;
                    return '<div style="margin-bottom:' + (_last ? '0' : '14px') + ';padding-bottom:' + (_last ? '0' : '14px') + ';border-bottom:' + (_last ? 'none' : '1px solid rgba(255,255,255,0.06)') + ';">'
                        + '<p style="margin:0 0 6px;font-size:12px;font-weight:700;color:#5C8A7A;">' + a.emotionNume + '</p>'
                        + (a.q1 ? '<p style="margin:0 0 4px;font-size:12px;color:rgba(255,255,255,0.5);">Ce a declanșat emoția</p><p style="margin:0 0 8px;font-size:13px;color:rgba(255,255,255,0.8);">' + getSummaryLine(a.q1) + '</p>' : '')
                        + (a.q2 ? '<p style="margin:0 0 4px;font-size:12px;color:rgba(255,255,255,0.5);">Detalii provocator</p><p style="margin:0 0 8px;font-size:13px;color:rgba(255,255,255,0.8);">' + getSummaryLine(a.q2) + '</p>' : '')
                        + ((a.q7 === 'da' && a.q7how) ? '<p style="margin:0 0 4px;font-size:12px;color:rgba(255,255,255,0.5);">Cum voi face față</p><p style="margin:0;font-size:13px;color:rgba(255,255,255,0.8);">' + getSummaryLine(a.q7how) + '</p>' : '')
                        + ((a.q7 === 'nu' && a.q7depends) ? '<p style="margin:0 0 4px;font-size:12px;color:rgba(255,255,255,0.5);">Ce depinde de mine</p><p style="margin:0;font-size:13px;color:rgba(255,255,255,0.8);">' + getSummaryLine(a.q7depends) + '</p>' : '')
                        + '</div>';
                }).join('')}
            </div>

            <div class="jurnal-action-zone" style="justify-content: flex-end; gap: 12px;">
                <button id="emotion-create-goal-btn" style="
                    padding: 12px 24px;
                    background-color: #F59E0B;
                    color: #000;
                    border: none;
                    border-radius: 8px;
                    font-size: 14px;
                    font-weight: 600;
                    cursor: pointer;
                    transition: all 200ms ease;
                ">Creează scop din sesiune</button>
                <button id="emotion-end-session-btn" style="
                    padding: 12px 24px;
                    background-color: #5C8A7A;
                    color: #fff;
                    border: none;
                    border-radius: 8px;
                    font-size: 14px;
                    font-weight: 600;
                    cursor: pointer;
                    transition: all 200ms ease;
                ">Încheie sesiunea</button>
            </div>
        </div>
    `;
    
    DOM.contentBody.innerHTML = summaryHTML;
    attachEmotionSummaryListeners();
}

function attachEmotionSummaryListeners() {
    const createGoalBtn = document.getElementById('emotion-create-goal-btn');
    const endSessionBtn = document.getElementById('emotion-end-session-btn');
    const sessionNameInput = document.getElementById('emotion-session-name-input');
    
    if (sessionNameInput) {
        sessionNameInput.addEventListener('input', function() {
            currentEmotionSession.sessionMeta.name = this.value;
        });
        
        sessionNameInput.addEventListener('blur', function() {
            currentEmotionSession.sessionMeta.name = this.value;
        });
    }
    
    createGoalBtn.addEventListener('click', function() {
        createGoalFromEmotionSessionDraft(currentEmotionSession);
        alert('✓ Draft de scop creat din jurnal (fără salvare permanentă încă)');
    });
    
    endSessionBtn.addEventListener('click', async function() {
        this.disabled = true;
        this.textContent = 'Se salvează...';

        const sessionName = document.getElementById('emotion-session-name-input')?.value?.trim()
            || currentEmotionSession.sessionMeta.name
            || '';

        const res = await authFetch('/api/emotions', {
            method: 'POST',
            body: JSON.stringify({
                name:                sessionName || null,
                session_date:        currentEmotionSession.sessionMeta.date,
                selected_emotions:   currentEmotionSession.selectedEmotions,
                source_type:         currentEmotionSession.sourceType,
                source_details:      currentEmotionSession.sourceDetails,
                reflection_answers:  currentEmotionSession.reflectionAnswers,
                feels_overwhelmed:   currentEmotionSession.reflectionAnswers.some(function(a){return a.q7 === 'nu';})
            })
        });

        if (res && res.ok) {
            initializeEmotionSession();
            await renderEmotionHomeScreen();
        } else {
            this.disabled = false;
            this.textContent = 'Încheie sesiunea';
            alert('Eroare la salvarea sesiunii. Încearcă din nou.');
        }
    });
    
    createGoalBtn.addEventListener('mouseenter', function() {
        this.style.backgroundColor = '#E5960E';
    });
    createGoalBtn.addEventListener('mouseleave', function() {
        this.style.backgroundColor = '#F59E0B';
    });
    
    endSessionBtn.addEventListener('mouseenter', function() {
        this.style.backgroundColor = '#4A7A6A';
    });
    endSessionBtn.addEventListener('mouseleave', function() {
        this.style.backgroundColor = '#5C8A7A';
    });
}

// creeaza un draft de scop dintr-o sesiune, doar in memorie
function createGoalFromEmotionSessionDraft(session) {
    const goalDraft = {
        id: 'goal_' + Date.now(),
        sourceSessionId: session.id,
        title: `Scop din jurnal: ${session.selectedEmotions.map(e => e.nume).join(', ')}`,
        description: `Creat din reflexie asupra emoțiilor și situației din categoria "${session.sourceDetails.category}"`,
        actionableInsight: (session.reflectionAnswers || []).map(function(a){return a.q7how || a.q7depends || '';}).filter(Boolean).join('; ') || 'A se implementa actiunile descoperite',
        createdAt: new Date().toISOString()
    };
    
    emotionGeneratedGoalsDrafts.push(goalDraft);
}

