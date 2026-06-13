// todo: export pdf sau copiere text ar fi utile

// cache pentru datele incarcate din api la deschiderea tab-ului Rapoarte
let reportsCache = { tasks: [], blocks: [], goals: [], allGoals: [], allBlocks: [] };

// scopul selectat: undefined = neinit, null = fara scop, number = goal.id
let currentReportGoalId = undefined;
let currentReportsDate = null;

async function renderRapoarte() {
    currentReportGoalId = undefined;
    currentReportsDate = getTodaysDate();
    await loadReportsForDate(currentReportsDate);
}

function formatDateRO(dateStr) {
    const months = ['ianuarie','februarie','martie','aprilie','mai','iunie','iulie','august','septembrie','octombrie','noiembrie','decembrie'];
    const parts = dateStr.split('-');
    return parseInt(parts[2]) + ' ' + months[parseInt(parts[1]) - 1] + ' ' + parts[0];
}

function shiftDate(dateStr, days) {
    // parsam in ora locala (nu UTC), ca getDate/setDate sa fie consecvente cu formatDateToISO;
    // altfel, in fusurile vest de UTC, navigarea pe zile dadea off-by-one
    const d = new Date(dateStr + 'T00:00:00');
    d.setDate(d.getDate() + days);
    return formatDateToISO(d);
}

async function loadReportsForDate(date) {
    updateHeader('Rapoarte', '');
    DOM.contentBody.innerHTML = '<p style="color:var(--color-text-muted);text-align:center;padding:40px;">Se incarca...</p>';

    const [resTasksToday, resTasksInCurs, resGoals, resBlocks, resReports] = await Promise.all([
        authFetch(`/api/tasks?date=${date}`),
        authFetch('/api/tasks?status=in_curs'),
        authFetch('/api/goals'),
        authFetch('/api/goals/all-blocks'),
        authFetch(`/api/reports?date=${date}`)
    ]);
    if (AppState.currentTab !== 'rapoarte') return;
    if (!resTasksToday || !resGoals || !resBlocks) return;

    const tasksToday   = ((await resTasksToday.json()).data || []);
    const tasksInCurs  = resTasksInCurs ? ((await resTasksInCurs.json()).data || []) : [];
    const seenIds      = new Set(tasksToday.map(t => t.id));
    // task-urile in_curs se adauga doar cand privesti ziua de azi; pe zile trecute n-au legatura cu acea zi
    const isViewingToday = date === getTodaysDate();
    reportsCache.tasks = [...tasksToday, ...(isViewingToday ? tasksInCurs.filter(t => !seenIds.has(t.id)) : [])];
    const allGoals        = ((await resGoals.json()).data  || []);
    const allBlocks       = ((await resBlocks.json()).data  || []);

    reportsCache.allGoals  = allGoals;
    reportsCache.allBlocks = allBlocks;
    reportsCache.goals     = allGoals.filter(g  => ['executat', 'inghetat', 'esuat'].includes(g.status));
    reportsCache.blocks    = allBlocks.filter(b => ['executat', 'inghetat', 'esuat'].includes(b.status));

    reportsCache.blocks.forEach(b => {
        if (b.conclusion) blockReportsState[`block_${b.id}`] = Object.assign({}, blockReportsState[`block_${b.id}`] || {}, { conclusion: b.conclusion });
    });
    reportsCache.goals.forEach(g => {
        if (g.conclusion) goalReportsState[`goal_${g.id}`] = Object.assign({}, goalReportsState[`goal_${g.id}`] || {}, { conclusion: g.conclusion });
    });

    if (resReports) {
        try {
            const savedReports = (await resReports.json()).data || [];
            savedReports.forEach(r => {
                const taskKey = `task_${r.task_id}_${date}`;
                taskReportsState[taskKey] = Object.assign({}, taskReportsState[taskKey] || {}, {
                    reportType: r.report_type || 'short',
                    answers: r.answers || {}
                });
                if (r.final_status) {
                    if (!taskReportsState[taskKey].answers) taskReportsState[taskKey].answers = {};
                    taskReportsState[taskKey].answers.finalStatus = r.final_status;
                }
                // pastram vizibile rapoartele istorice: daca task-ul are un raport pe aceasta zi dar nu
                // mai e in lista (s-a reprogramat / si-a schimbat statusul), il reconstruim din raport
                if (!reportsCache.tasks.some(t => t.id === r.task_id)) {
                    reportsCache.tasks.push({
                        id: r.task_id,
                        goal_id: r.goal_id ?? null,
                        title: r.task_title,
                        category: r.category,
                        category_color: r.category_color,
                        status: r.task_status,
                        execution_date: r.execution_date,
                        execution_time: r.execution_time,
                        duration_minutes: r.duration_minutes,
                        importance: r.importance ?? null
                    });
                }
            });
        } catch (e) {}
    }

    renderGoalReportsList();
}

function attachDateNavListeners() {
    document.getElementById('btn-prev-report-day')?.addEventListener('click', async function() {
        currentReportGoalId = undefined;
        currentReportsDate = shiftDate(currentReportsDate, -1);
        await loadReportsForDate(currentReportsDate);
    });
    document.getElementById('btn-next-report-day')?.addEventListener('click', async function() {
        if (currentReportsDate >= getTodaysDate()) return;
        currentReportGoalId = undefined;
        currentReportsDate = shiftDate(currentReportsDate, 1);
        await loadReportsForDate(currentReportsDate);
    });
    document.getElementById('btn-today-report')?.addEventListener('click', async function() {
        currentReportGoalId = undefined;
        currentReportsDate = getTodaysDate();
        await loadReportsForDate(currentReportsDate);
    });
}

function renderGoalReportsList() {
    const today = getTodaysDate();
    const isToday = currentReportsDate === today;
    updateHeader('Rapoarte', isToday ? '' : formatDateRO(currentReportsDate));

    if (!document.getElementById('reports-readonly-styles')) {
        const s = document.createElement('style');
        s.id = 'reports-readonly-styles';
        s.textContent = `
            textarea[readonly] {
                background-color: #111113 !important;
                border: 1px dashed rgba(255,255,255,0.12) !important;
                color: rgba(255,255,255,0.55) !important;
                cursor: default !important;
                resize: none !important;
                opacity: 1 !important;
            }
            select[disabled] {
                background-color: #111113 !important;
                border: 1px dashed rgba(255,255,255,0.12) !important;
                color: rgba(255,255,255,0.55) !important;
                cursor: default !important;
                opacity: 1 !important;
                -webkit-appearance: none;
            }
            input[type="radio"][disabled] {
                opacity: 0.35 !important;
                cursor: default !important;
            }
        `;
        document.head.appendChild(s);
    }
    const allGoals = reportsCache.allGoals || [];
    const finalizedGoalIds = new Set(reportsCache.goals.map(g => g.id));
    const goalIdsWithTasksToday = new Set(reportsCache.tasks.filter(t => t.goal_id).map(t => t.goal_id));
    const tasksWithoutGoal = reportsCache.tasks.filter(t => !t.goal_id);

    const goalsToShow = allGoals.filter(g => goalIdsWithTasksToday.has(g.id) || finalizedGoalIds.has(g.id));

    const dateNavHTML = '<div id="reports-date-nav" style="display:flex;align-items:center;gap:12px;margin-bottom:24px;flex-wrap:wrap;">' +
        '<button id="btn-prev-report-day" style="background:var(--color-surface);border:1px solid var(--color-border);border-radius:8px;color:var(--color-text);padding:8px 14px;cursor:pointer;font-size:13px;">&#8592;</button>' +
        '<span style="font-size:14px;font-weight:600;color:var(--color-text);min-width:160px;text-align:center;">' + formatDateRO(currentReportsDate) + '</span>' +
        '<button id="btn-next-report-day"' + (isToday ? ' disabled style="opacity:0.3;cursor:not-allowed;"' : '') + ' style="background:var(--color-surface);border:1px solid var(--color-border);border-radius:8px;color:var(--color-text);padding:8px 14px;cursor:pointer;font-size:13px;">&#8594;</button>' +
        (!isToday ? '<button id="btn-today-report" style="background:var(--color-primary);border:none;border-radius:8px;color:#fff;padding:8px 16px;cursor:pointer;font-size:13px;font-weight:600;">Azi</button>' : '') +
        '</div>';

    if (goalsToShow.length === 0 && tasksWithoutGoal.length === 0) {
        DOM.contentBody.innerHTML = dateNavHTML + '<div style="text-align:center;padding:40px 20px;color:var(--color-text-muted);"><p style="font-size:15px;">Nu exista rapoarte pentru aceasta zi.</p></div>';
        attachDateNavListeners();
        return;
    }

    const sc = {
        'in_curs':       { bg:'rgba(245,158,11,0.12)',  border:'rgba(245,158,11,0.3)',  text:'#F59E0B', label:'În curs' },
        'executat':      { bg:'rgba(16,185,129,0.12)',  border:'rgba(16,185,129,0.3)',  text:'#10B981', label:'Executat' },
        'inghetat':      { bg:'rgba(56,189,248,0.12)',  border:'rgba(56,189,248,0.3)',  text:'#38BDF8', label:'Înghețat' },
        'esuat':         { bg:'rgba(239,68,68,0.12)',   border:'rgba(239,68,68,0.3)',   text:'#EF4444', label:'Eșuat' },
        'replanificare': { bg:'rgba(167,139,250,0.12)', border:'rgba(167,139,250,0.3)', text:'#A78BFA', label:'Replanificare' },
        'in_asteptare':  { bg:'rgba(156,163,175,0.12)', border:'rgba(156,163,175,0.3)', text:'#9CA3AF', label:'În așteptare' }
    };

    const buildReportCard = goal => {
        const statusColor = sc[goal.status] || sc['in_curs'];
        const catColor = getCategoryColor(goal.category);
        const tasksForGoal = reportsCache.tasks.filter(t => t.goal_id === goal.id);
        const finalizedBlocks = reportsCache.blocks.filter(b => b.goal_id === goal.id);
        const isFinalized = finalizedGoalIds.has(goal.id);
        const reportedCount = tasksForGoal.filter(t => {
            const k = `task_${t.id}_${currentReportsDate}`;
            return taskReportsState[k] && taskReportsState[k].reportType;
        }).length;
        const conclusionDone = isFinalized && goalReportsState[`goal_${goal.id}`] && goalReportsState[`goal_${goal.id}`].conclusion;
        return `
            <div class="report-goal-card" data-goal-id="${goal.id}" style="
                background-color:var(--color-surface);border:1px solid var(--color-border);
                border-radius:12px;padding:20px;cursor:pointer;
                transition:transform 0.2s,box-shadow 0.2s,border-color 0.2s;">
                <div style="display:flex;justify-content:space-between;align-items:start;margin-bottom:12px;">
                    <h3 style="font-size:15px;font-weight:600;color:var(--color-text);margin:0;flex:1;padding-right:10px;">${escapeHtml(goal.title)}</h3>
                    <span style="background-color:${catColor}20;color:${catColor};padding:3px 8px;border-radius:4px;font-size:11px;font-weight:600;white-space:nowrap;">${escapeHtml(goal.category)}</span>
                </div>
                <div style="margin-bottom:14px;">
                    <span style="background-color:${statusColor.bg};color:${statusColor.text};border:1px solid ${statusColor.border};padding:3px 8px;border-radius:4px;font-size:12px;font-weight:600;">${statusColor.label}</span>
                </div>
                <div style="display:flex;flex-direction:column;gap:5px;font-size:13px;color:rgba(255,255,255,0.6);">
                    ${tasksForGoal.length > 0 ? `<span>${reportedCount === tasksForGoal.length ? '\u2713' : '\u25EF'} ${reportedCount}/${tasksForGoal.length} task-uri raportate azi</span>` : ''}
                    ${finalizedBlocks.length > 0 ? `<span>\u25EF ${finalizedBlocks.length} bloc${finalizedBlocks.length > 1 ? 'uri' : ''} finalizat${finalizedBlocks.length > 1 ? 'e' : ''} de raportat</span>` : ''}
                    ${isFinalized ? `<span>${conclusionDone ? '\u2713' : '\u25EF'} Concluzie scop ${conclusionDone ? 'completat\u0103' : 'necesar\u0103'}</span>` : ''}
                </div>
                <div style="margin-top:16px;text-align:right;">
                    <span style="font-size:12px;font-weight:600;color:#5C8A7A;">\u2192 Completeaz\u0103 rapoarte</span>
                </div>
            </div>
        `;
    };

    const noGoalCardHTML = tasksWithoutGoal.length > 0 ? `
        <div class="report-goal-card" data-goal-id="__no_goal__" style="
            background-color:var(--color-surface);border:1px solid var(--color-border);
            border-radius:12px;padding:20px;cursor:pointer;
            transition:transform 0.2s,box-shadow 0.2s,border-color 0.2s;">
            <div style="display:flex;justify-content:space-between;align-items:start;margin-bottom:12px;">
                <h3 style="font-size:15px;font-weight:600;color:var(--color-text);margin:0;">Task-uri f\u0103r\u0103 scop</h3>
                <span style="background-color:rgba(156,163,175,0.15);color:#9CA3AF;padding:3px 8px;border-radius:4px;font-size:11px;font-weight:600;">General</span>
            </div>
            <div style="font-size:13px;color:rgba(255,255,255,0.6);">
                \u25EF ${tasksWithoutGoal.length} task-uri de raportat azi
            </div>
            <div style="margin-top:16px;text-align:right;">
                <span style="font-size:12px;font-weight:600;color:#5C8A7A;">\u2192 Completeaz\u0103 rapoarte</span>
            </div>
        </div>
    ` : '';

    const buildReportSection = (sectionId, label, sectionGoals, extraCards, open) => {
        const cardsHTML = sectionGoals.map(buildReportCard).join('') + extraCards;
        if (!cardsHTML.trim()) return '';
        const count = sectionGoals.length + (extraCards ? 1 : 0);
        return `
            <div style="margin-bottom:32px;">
                <div class="goals-section-header" data-target="${sectionId}" style="
                    display:flex;align-items:center;gap:10px;cursor:pointer;
                    padding:10px 0;border-bottom:1px solid rgba(255,255,255,0.08);
                    margin-bottom:16px;user-select:none;">
                    <span class="section-arrow" style="font-size:11px;color:var(--color-text-muted);transition:transform 0.2s;${open ? '' : 'transform:rotate(-90deg);'}">&#9660;</span>
                    <span style="font-size:13px;font-weight:600;color:var(--color-text-muted);">${label}</span>
                    <span style="background:rgba(255,255,255,0.08);color:var(--color-text-muted);padding:2px 8px;border-radius:10px;font-size:12px;">${count}</span>
                </div>
                <div id="${sectionId}" style="${open ? '' : 'display:none;'}">
                    <div class="grid">${cardsHTML}</div>
                </div>
            </div>
        `;
    };

    const activeGoalsForReport    = goalsToShow.filter(g => !finalizedGoalIds.has(g.id));
    const finalizedGoalsForReport = goalsToShow.filter(g =>  finalizedGoalIds.has(g.id));

    DOM.contentBody.innerHTML = dateNavHTML
        + buildReportSection('reports-active',    'În proces',  activeGoalsForReport,    noGoalCardHTML, true)
      + buildReportSection('reports-finalized', 'Finalizate', finalizedGoalsForReport, '',             false);

    document.querySelectorAll('.goals-section-header').forEach(header => {
        header.addEventListener('click', function() {
            const target = document.getElementById(this.getAttribute('data-target'));
            const arrow  = this.querySelector('.section-arrow');
            const isOpen = target.style.display !== 'none';
            target.style.display = isOpen ? 'none' : '';
            arrow.style.transform = isOpen ? 'rotate(-90deg)' : '';
        });
    });

    attachDateNavListeners();

    document.querySelectorAll('.report-goal-card').forEach(card => {
        const raw = card.getAttribute('data-goal-id');
        const goalId = raw === '__no_goal__' ? null : parseInt(raw);
        card.addEventListener('click', function() {
            currentReportGoalId = goalId;
            renderGoalReportDetail(goalId);
        });
        card.addEventListener('mouseenter', function() {
            this.style.transform = 'translateY(-4px)';
            this.style.boxShadow = '0 8px 16px rgba(0,0,0,0.3)';
            this.style.borderColor = '#5C8A7A';
        });
        card.addEventListener('mouseleave', function() {
            this.style.transform = 'translateY(0)';
            this.style.boxShadow = '';
            this.style.borderColor = 'var(--color-border)';
        });
    });
}

async function renderGoalReportDetail(goalId) {
    const goal = goalId !== null ? (reportsCache.allGoals || []).find(g => g.id === goalId) : null;
    const goalTitle = goal ? goal.title : 'Task-uri fără scop';
    const isFinalized = goal && ['executat', 'inghetat', 'esuat'].includes(goal.status);
    const isEditable = currentReportsDate === getTodaysDate();
    const date = currentReportsDate || getTodaysDate();

    updateHeader('Rapoarte', goalTitle);

    // Încarcă evaluarea zilnică din DB
    if (goalId !== null) {
        const [grRes, ...blockResArr] = await Promise.all([
            authFetch(`/api/reports/goal?goal_id=${goalId}&date=${date}`),
            ...(reportsCache.allBlocks || [])
                .filter(b => b.goal_id === goalId)
                .map(b => authFetch(`/api/reports/block?block_id=${b.id}&date=${date}`))
        ]);
        if (AppState.currentTab !== 'rapoarte') return;
        if (grRes && grRes.ok) {
            const { data } = await grRes.json();
            if (data) goalDailyState[`goal_${goalId}_${date}`] = { progress: data.progress, notes: data.notes || '' };
        }
        const goalBlocks = (reportsCache.allBlocks || []).filter(b => b.goal_id === goalId);
        for (let i = 0; i < goalBlocks.length; i++) {
            if (blockResArr[i] && blockResArr[i].ok) {
                const { data } = await blockResArr[i].json();
                if (data) blockDailyState[`block_${goalBlocks[i].id}_${date}`] = { notes: data.notes || '' };
            }
        }
    }

    const tasksForGoal = reportsCache.tasks.filter(t => goalId !== null ? t.goal_id === goalId : !t.goal_id);
    // blocurile finalizate se pot raporta indiferent de statusul scopului (cardul deja le promite);
    // gruparea e pe finalizarea blocului, nu pe a scopului
    const blocksForGoal = goalId !== null ? reportsCache.blocks.filter(b => b.goal_id === goalId) : [];
    const hasSomethingToSave = tasksForGoal.length > 0 || blocksForGoal.length > 0 || isFinalized || goalId !== null;

    DOM.contentBody.innerHTML = `
        <div style="max-width:100%;">
            <button id="btn-back-to-reports-list" style="
                display:inline-flex;align-items:center;gap:8px;
                padding:8px 16px;
                background:transparent;
                border:1px solid var(--color-border);
                border-radius:8px;
                color:var(--color-text-muted);
                font-size:13px;cursor:pointer;
                transition:all 0.2s;margin-bottom:24px;
            ">← Înapoi la scopuri</button>

            ${renderTaskReportsSectionForGoal(goalId)}
            ${goalId !== null ? renderDailyEvaluationSection(goalId, isEditable) : ''}
            ${goalId !== null ? renderBlockReportsSectionForGoal(goalId) : ''}
            ${isFinalized ? renderGoalConclusionSection(goal) : ''}

            ${hasSomethingToSave && isEditable ? `
                <div style="margin-top:32px;padding-top:24px;border-top:1px solid rgba(255,255,255,0.08);">
                    <button id="save-all-reports-btn" style="
                        padding:12px 32px;background-color:#5C8A7A;color:#fff;
                        border:none;border-radius:8px;font-size:14px;font-weight:600;
                        cursor:pointer;transition:all 200ms ease;
                    ">Salvează rapoartele</button>
                </div>
            ` : ''}
        </div>
    `;

    attachReportsListeners(goalId);
}

function renderDailyEvaluationSection(goalId, isEditable) {
    // starea zilnica e cheiata cu data, ca progresul/notele unei zile sa nu se scurga in alta zi
    const date = currentReportsDate || getTodaysDate();
    const dailyGoal = goalDailyState[`goal_${goalId}_${date}`] || { progress: null, notes: '' };
    const goalBlocks = (reportsCache.allBlocks || []).filter(b => b.goal_id === goalId);
    const roAttr = isEditable ? '' : 'readonly';
    const roStyle = isEditable ? '' : 'background-color:#111113;border:1px dashed rgba(255,255,255,0.12);color:rgba(255,255,255,0.55);cursor:default;resize:none;';
    const disabledAttr = isEditable ? '' : 'disabled';

    const progressVal = dailyGoal.progress !== null && dailyGoal.progress !== undefined ? dailyGoal.progress : '';

    const blocksHTML = goalBlocks.length > 0 ? goalBlocks.map(block => {
        const bState = blockDailyState[`block_${block.id}_${date}`] || { notes: '' };
        return `
            <div style="margin-top:16px;">
                <label style="display:block;font-size:12px;font-weight:600;color:rgba(255,255,255,0.5);margin-bottom:6px;text-transform:uppercase;letter-spacing:0.04em;">${escapeHtml(block.title)}</label>
                <textarea
                    id="block-daily-notes-${block.id}"
                    class="block-daily-notes-textarea"
                    data-block-id="${block.id}"
                    ${roAttr}
                    placeholder="Note pentru acest bloc azi..."
                    style="width:100%;padding:10px 12px;background-color:#1A1A1E;border:1px solid rgba(255,255,255,0.08);border-radius:6px;color:var(--color-text);font-size:13px;font-family:var(--font-ui);min-height:70px;resize:vertical;${roStyle}"
                >${escapeHtml(bState.notes || '')}</textarea>
            </div>
        `;
    }).join('') : '';

    const visLabel = !isEditable ? '<span style="font-size:11px;font-weight:500;color:#F59E0B;background:rgba(245,158,11,0.1);border:1px solid rgba(245,158,11,0.3);padding:2px 8px;border-radius:4px;margin-left:10px;">Vizualizare</span>' : '';

    return `
        <div style="background-color:rgba(92,138,122,0.08);border:1px solid rgba(92,138,122,0.2);border-radius:12px;padding:20px;margin-bottom:32px;">
            <h3 style="font-size:16px;font-weight:600;margin:0 0 4px 0;color:var(--color-text);">Evaluare zilnică${visLabel}</h3>
            <p style="color:rgba(255,255,255,0.5);font-size:13px;margin:0 0 20px 0;">Cât ai avansat azi spre acest scop și ce observi.</p>

            <label style="display:block;font-size:13px;font-weight:600;color:rgba(255,255,255,0.7);margin-bottom:8px;">Progres scop (%)</label>
            <div style="display:flex;align-items:center;gap:12px;margin-bottom:20px;">
                <input type="range" id="goal-progress-range-${goalId}" min="0" max="100"
                    value="${progressVal !== '' ? progressVal : 0}"
                    ${disabledAttr}
                    style="flex:1;accent-color:#5C8A7A;${!isEditable ? 'opacity:0.4;cursor:default;' : ''}"
                />
                <input type="number" id="goal-progress-number-${goalId}" min="0" max="100"
                    value="${progressVal}"
                    ${disabledAttr}
                    placeholder="—"
                    style="width:64px;padding:8px;background-color:${isEditable ? '#1A1A1E' : '#111113'};border:1px ${isEditable ? 'solid rgba(255,255,255,0.08)' : 'dashed rgba(255,255,255,0.12)'};border-radius:6px;color:${isEditable ? 'var(--color-text)' : 'rgba(255,255,255,0.55)'};font-size:14px;font-weight:600;text-align:center;"
                />
                <span style="font-size:14px;color:rgba(255,255,255,0.5);">%</span>
            </div>

            <label style="display:block;font-size:13px;font-weight:600;color:rgba(255,255,255,0.7);margin-bottom:8px;">Note zilnice scop</label>
            <textarea
                id="goal-daily-notes-${goalId}"
                class="goal-daily-notes-textarea"
                data-goal-id="${goalId}"
                ${roAttr}
                placeholder="Ce ai observat azi în relație cu acest scop?"
                style="width:100%;padding:12px;background-color:#1A1A1E;border:1px solid rgba(255,255,255,0.08);border-radius:6px;color:var(--color-text);font-size:13px;font-family:var(--font-ui);min-height:90px;resize:vertical;${roStyle}"
            >${escapeHtml(dailyGoal.notes || '')}</textarea>

            ${goalBlocks.length > 0 ? `
                <div style="margin-top:20px;padding-top:16px;border-top:1px solid rgba(255,255,255,0.06);">
                    <label style="display:block;font-size:13px;font-weight:600;color:rgba(255,255,255,0.7);margin-bottom:4px;">Note per bloc</label>
                    ${blocksHTML}
                </div>
            ` : ''}
        </div>
    `;
}

function renderTaskReportsSectionForGoal(goalId) {
    const tasksToday = reportsCache.tasks.filter(t => goalId !== null ? t.goal_id === goalId : !t.goal_id);
    const today = currentReportsDate || getTodaysDate();
    const isEditable = currentReportsDate === getTodaysDate();

    if (tasksToday.length === 0) {
        return `
            <div style="background-color: rgba(92, 138, 122, 0.08); border: 1px solid rgba(92, 138, 122, 0.2); border-radius: 12px; padding: 24px; margin-bottom: 32px;">
                <h3 style="font-size: 16px; font-weight: 600; margin-bottom: 8px; color: var(--color-text);">Raport per Task</h3>${!isEditable ? '<span style="font-size:11px;font-weight:500;color:#F59E0B;background:rgba(245,158,11,0.1);border:1px solid rgba(245,158,11,0.3);padding:2px 8px;border-radius:4px;margin-left:10px;">Vizualizare</span>' : ''}
                <p style="color: rgba(255, 255, 255, 0.6); font-size: 13px;">Nu sunt task-uri planificate azi pentru acest scop.</p>
            </div>
        `;
    }

    const taskCardsHTML = tasksToday.map(task => {
        const taskKey = `task_${task.id}_${today}`;
        const currentReport = taskReportsState[taskKey] || {};
        
        return `
            <div id="task-card-${task.id}" style="
                background-color: rgba(92, 138, 122, 0.08);
                border: 1px solid rgba(92, 138, 122, 0.2);
                border-radius: 12px;
                padding: 20px;
                margin-bottom: 20px;
            ">
                <!-- TASK HEADER -->
                <div style="display: flex; justify-content: space-between; align-items: start; margin-bottom: 16px;">
                    <div>
                        <h4 style="font-size: 14px; font-weight: 600; color: var(--color-text); margin: 0 0 6px 0;">${escapeHtml(task.title)}</h4>
                        <p style="font-size: 12px; color: rgba(255, 255, 255, 0.5); margin: 0;">
                            <strong>${escapeHtml(task.category)}</strong>${task.execution_time ? ' • ' + escapeHtml(task.execution_time) : ''}${task.duration_minutes ? ' • ' + task.duration_minutes + ' min' : ''}
                        </p>
                    </div>
                    <span style="
                        display: inline-block;
                        padding: 4px 8px;
                        background-color: ${safeHexColor(task.category_color)}33;
                        border-radius: 4px;
                        font-size: 11px;
                        font-weight: 600;
                        color: ${safeHexColor(task.category_color)};
                    ">${task.status === 'executat' ? '✓ Executat' : '◯ În curs'}</span>
                </div>
                
                <!-- REPORT TYPE SELECTOR -->
                <div style="display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 10px; margin-bottom: 20px;">
                    <label style="display: flex; align-items: center; cursor: pointer; gap: 8px;">
                        <input 
                            type="radio" 
                            name="report-type-${task.id}" 
                            value="full"
                            ${currentReport.reportType === 'full' ? 'checked' : ''}
                            ${!isEditable ? 'disabled' : ''} class="task-report-type-radio"
                            data-task-id="${task.id}"
                            style="width: 16px; height: 16px; accent-color: #5C8A7A;"
                        />
                        <span style="font-size: 13px; color: var(--color-text);">Raport complet</span>
                    </label>
                    <label style="display: flex; align-items: center; cursor: pointer; gap: 8px;">
                        <input 
                            type="radio" 
                            name="report-type-${task.id}" 
                            value="short"
                            ${currentReport.reportType === 'short' ? 'checked' : ''}
                            ${!isEditable ? 'disabled' : ''} class="task-report-type-radio"
                            data-task-id="${task.id}"
                            style="width: 16px; height: 16px; accent-color: #5C8A7A;"
                        />
                        <span style="font-size: 13px; color: var(--color-text);">Raport scurt</span>
                    </label>
                    <label style="display: flex; align-items: center; cursor: pointer; gap: 8px;">
                        <input 
                            type="radio" 
                            name="report-type-${task.id}" 
                            value="skipped"
                            ${currentReport.reportType === 'skipped' ? 'checked' : ''}
                            ${!isEditable ? 'disabled' : ''} class="task-report-type-radio"
                            data-task-id="${task.id}"
                            style="width: 16px; height: 16px; accent-color: #5C8A7A;"
                        />
                        <span style="font-size: 13px; color: var(--color-text);">Scutire</span>
                    </label>
                </div>
                
                <!-- DYNAMIC FORM BASED ON REPORT TYPE -->
                <div id="report-form-${task.id}">
                    ${renderTaskReportForm(task, currentReport)}
                </div>
            </div>
        `;
    }).join('');
    
    return `
        <div style="margin-bottom: 40px;">
            <h3 style="font-size: 16px; font-weight: 600; margin-bottom: 8px; color: var(--color-text);">Raport per Task</h3>
            <p style="color: rgba(255, 255, 255, 0.6); font-size: 13px; margin-bottom: 20px;">Completează rapoartele pentru ${tasksToday.length} task-uri de azi.</p>
            <div>
                ${taskCardsHTML}
            </div>
        </div>
    `;
}

// formular de raport: complet (status + intrebari), scurt (status + text), sau scutire
function renderTaskReportForm(task, currentReport) {
    const reportType = currentReport.reportType;
    const taskKey = `task_${task.id}_${currentReportsDate || getTodaysDate()}`;
    const isEditable = currentReportsDate === getTodaysDate();
    const answers = currentReport.answers || {};
    
    if (!reportType || reportType === 'skipped') {
        if (reportType === 'skipped') {
            return `
                <div style="
                    background-color: rgba(139, 92, 246, 0.08);
                    border: 1px solid rgba(139, 92, 246, 0.2);
                    border-radius: 8px;
                    padding: 12px;
                    font-size: 13px;
                    color: rgba(255, 255, 255, 0.7);
                ">
                    ✓ Acest task este marcat ca raportat fără conținut pentru ziua de azi.
                </div>
            `;
        }
        return '';
    }
    
    if (reportType === 'short') {
        return `
            <div style="display: grid; grid-template-columns: 1fr auto; gap: 16px; align-items: start;">
                <div>
                    <label style="display: block; font-size: 13px; font-weight: 600; color: rgba(255, 255, 255, 0.7); margin-bottom: 8px;">Status final</label>
                    <select ${!isEditable ? 'disabled' : ''} id="short-status-${task.id}" class="short-report-status" data-task-id="${task.id}" style="
                        width: 100%;
                        padding: 10px;
                        background-color: #1A1A1E;
                        border: 1px solid rgba(255, 255, 255, 0.08);
                        border-radius: 6px;
                        color: var(--color-text);
                        font-size: 13px;
                    ">
                        <option value="">-- Selectează --</option>
                        <option value="executat" ${answers.finalStatus === 'executat' ? 'selected' : ''}>Executat</option>
                        <option value="in_curs" ${answers.finalStatus === 'in_curs' ? 'selected' : ''}>În proces</option>
                        <option value="replanificare" ${answers.finalStatus === 'replanificare' ? 'selected' : ''}>Replanificare</option>
                        <option value="inghetat" ${answers.finalStatus === 'inghetat' ? 'selected' : ''}>Înghețat</option>
                        <option value="esuat" ${answers.finalStatus === 'esuat' ? 'selected' : ''}>Eșuat</option>
                    </select>
                </div>
            </div>
            <textarea
                id="short-text-${task.id}"
                class="short-report-textarea"
                data-task-id="${task.id}"
                ${!isEditable ? 'readonly' : ''}
                placeholder="Scrie pe scurt cum a fost ziua în raport cu acest task..."
                style="
                    width: 100%;
                    margin-top: 16px;
                    padding: 12px;
                    background-color: #1A1A1E;
                    border: 1px solid rgba(255, 255, 255, 0.08);
                    border-radius: 6px;
                    color: var(--color-text);
                    font-size: 13px;
                    font-family: var(--font-ui);
                    min-height: 100px;
                    resize: vertical;
                    ${!isEditable ? 'opacity:0.7;cursor:default;' : ''}
                ">${escapeHtml(answers.shortText || '')}</textarea>
        `;
    }
    
    if (reportType === 'full') {
        const finalStatus = answers.finalStatus || '';
        
        if (finalStatus === 'executat') {
            return `
                <div>
                    <label style="display: block; font-size: 13px; font-weight: 600; color: rgba(255, 255, 255, 0.7); margin-bottom: 8px;">Status final</label>
                    <select ${!isEditable ? 'disabled' : ''} id="full-status-${task.id}" class="full-report-status" data-task-id="${task.id}" style="
                        width: 100%;
                        padding: 10px;
                        margin-bottom: 16px;
                        background-color: #1A1A1E;
                        border: 1px solid rgba(255, 255, 255, 0.08);
                        border-radius: 6px;
                        color: var(--color-text);
                        font-size: 13px;
                    ">
                        <option value="">-- Selectează --</option>
                        <option value="executat" selected>Executat</option>
                        <option value="in_curs">În proces</option>
                        <option value="replanificare">Replanificare</option>
                        <option value="inghetat">Înghețat</option>
                        <option value="esuat">Eșuat</option>
                    </select>
                    <label style="display: block; font-size: 13px; font-weight: 600; color: rgba(255, 255, 255, 0.7); margin-bottom: 8px;">Cum am îndeplinit task-ul?</label>
                    <textarea 
                        id="full-how-executed-${task.id}"
                        ${!isEditable ? 'readonly style="opacity:0.7;cursor:default;"' : ''}
                        class="full-report-answer"
                        data-task-id="${task.id}"
                        data-field="howExecuted"
                        placeholder="Descrie cum ai executat perfect acest task..."
                        style="
                            width: 100%;
                            padding: 12px;
                            background-color: #1A1A1E;
                            border: 1px solid rgba(255, 255, 255, 0.08);
                            border-radius: 6px;
                            color: var(--color-text);
                            font-size: 13px;
                            font-family: var(--font-ui);
                            min-height: 100px;
                            resize: vertical;
                        ">${escapeHtml(answers.howExecuted || '')}</textarea>
                </div>
            `;
        } else if (finalStatus) {
            return `
                <div>
                    <label style="display: block; font-size: 13px; font-weight: 600; color: rgba(255, 255, 255, 0.7); margin-bottom: 8px;">Status final</label>
                    <select ${!isEditable ? 'disabled' : ''} id="full-status-${task.id}" class="full-report-status" data-task-id="${task.id}" style="
                        width: 100%;
                        padding: 10px;
                        margin-bottom: 16px;
                        background-color: #1A1A1E;
                        border: 1px solid rgba(255, 255, 255, 0.08);
                        border-radius: 6px;
                        color: var(--color-text);
                        font-size: 13px;
                    ">
                        <option value="">-- Selectează --</option>
                        <option value="executat">Executat</option>
                        <option value="in_curs" ${finalStatus === 'in_curs' ? 'selected' : ''}>În proces</option>
                        <option value="replanificare" ${finalStatus === 'replanificare' ? 'selected' : ''}>Replanificare</option>
                        <option value="inghetat" ${finalStatus === 'inghetat' ? 'selected' : ''}>Înghețat</option>
                        <option value="esuat" ${finalStatus === 'esuat' ? 'selected' : ''}>Eșuat</option>
                    </select>
                    
                    <div style="display: grid; gap: 16px;">
                        <div>
                            <label style="display: block; font-size: 13px; font-weight: 600; color: rgba(255, 255, 255, 0.7); margin-bottom: 8px;">Ce am făcut astăzi pentru îndeplinirea task-ului?</label>
                            <textarea
                                id="full-what-did-${task.id}"
                                class="full-report-answer"
                                data-task-id="${task.id}"
                                data-field="whatDidIDo"
                                ${!isEditable ? 'readonly' : ''}
                                placeholder="Descrie acțiunile pe care le-ai luat..."
                                style="
                                    width: 100%;
                                    padding: 12px;
                                    background-color: #1A1A1E;
                                    border: 1px solid rgba(255, 255, 255, 0.08);
                                    border-radius: 6px;
                                    color: var(--color-text);
                                    font-size: 13px;
                                    font-family: var(--font-ui);
                                    min-height: 80px;
                                    resize: vertical;
                            ">${escapeHtml(answers.whatDidIDo || '')}</textarea>
                        </div>
                        <div>
                            <label style="display: block; font-size: 13px; font-weight: 600; color: rgba(255, 255, 255, 0.7); margin-bottom: 8px;">Dacă am făcut greșeli, unde?</label>
                            <textarea
                                id="full-mistakes-${task.id}"
                                class="full-report-answer"
                                data-task-id="${task.id}"
                                data-field="whereMistakes"
                                ${!isEditable ? 'readonly' : ''}
                                placeholder="Analizează eventualele greșeli..."
                                style="
                                    width: 100%;
                                    padding: 12px;
                                    background-color: #1A1A1E;
                                    border: 1px solid rgba(255, 255, 255, 0.08);
                                    border-radius: 6px;
                                    color: var(--color-text);
                                    font-size: 13px;
                                    font-family: var(--font-ui);
                                    min-height: 80px;
                                    resize: vertical;
                            ">${escapeHtml(answers.whereMistakes || '')}</textarea>
                        </div>
                        <div>
                            <label style="display: block; font-size: 13px; font-weight: 600; color: rgba(255, 255, 255, 0.7); margin-bottom: 8px;">Cum aș putea evita aceste greșeli în viitor?</label>
                            <textarea
                                id="full-avoid-${task.id}"
                                class="full-report-answer"
                                data-task-id="${task.id}"
                                data-field="howToAvoid"
                                ${!isEditable ? 'readonly' : ''}
                                placeholder="Strategii de evitare în viitor..."
                                style="
                                    width: 100%;
                                    padding: 12px;
                                    background-color: #1A1A1E;
                                    border: 1px solid rgba(255, 255, 255, 0.08);
                                    border-radius: 6px;
                                    color: var(--color-text);
                                    font-size: 13px;
                                    font-family: var(--font-ui);
                                    min-height: 80px;
                                    resize: vertical;
                            ">${escapeHtml(answers.howToAvoid || '')}</textarea>
                        </div>
                        <div>
                            <label style="display: block; font-size: 13px; font-weight: 600; color: rgba(255, 255, 255, 0.7); margin-bottom: 8px;">Dacă aș rezolva din nou același task, cum l-aș face ca să fie perfect?</label>
                            <textarea
                                id="full-perfect-${task.id}"
                                class="full-report-answer"
                                data-task-id="${task.id}"
                                data-field="perfectVersion"
                                ${!isEditable ? 'readonly' : ''}
                                placeholder="Versiunea perfectă a task-ului..."
                                style="
                                    width: 100%;
                                    padding: 12px;
                                    background-color: #1A1A1E;
                                    border: 1px solid rgba(255, 255, 255, 0.08);
                                    border-radius: 6px;
                                    color: var(--color-text);
                                    font-size: 13px;
                                    font-family: var(--font-ui);
                                    min-height: 80px;
                                    resize: vertical;
                            ">${escapeHtml(answers.perfectVersion || '')}</textarea>
                        </div>
                    </div>
                </div>
            `;
        } else {
            return `
                <label style="display: block; font-size: 13px; font-weight: 600; color: rgba(255, 255, 255, 0.7); margin-bottom: 8px;">Status final (selectează pentru a continua)</label>
                <select ${!isEditable ? 'disabled' : ''} id="full-status-${task.id}" class="full-report-status" data-task-id="${task.id}" style="
                    width: 100%;
                    padding: 10px;
                    background-color: #1A1A1E;
                    border: 1px solid rgba(255, 255, 255, 0.08);
                    border-radius: 6px;
                    color: var(--color-text);
                    font-size: 13px;
                ">
                    <option value="">-- Selectează --</option>
                    <option value="executat">Executat</option>
                    <option value="in_curs">În proces</option>
                    <option value="replanificare">Replanificare</option>
                    <option value="inghetat">Înghețat</option>
                    <option value="esuat">Eșuat</option>
                </select>
            `;
        }
    }
    
    return '';
}

// rapoarte per bloc; doar blocurile finalizate ale scopului
function renderBlockReportsSectionForGoal(goalId) {
    const finalizedBlocks = reportsCache.blocks.filter(b => b.goal_id === goalId);

    if (finalizedBlocks.length === 0) return '';

    // pe zile trecute concluziile sunt doar de vizualizare (nu exista buton de salvare acolo)
    const isEditable = currentReportsDate === getTodaysDate();

    const blockCardsHTML = finalizedBlocks.map(block => {
        const currentReport = blockReportsState[`block_${block.id}`] || {};
        const statusLabel = block.status === 'executat' ? '✓ Finalizat' : block.status === 'inghetat' ? 'Înghețat' : 'Eșuat';

        return `
            <div id="block-card-${block.id}" style="
                background-color: rgba(99, 102, 241, 0.08);
                border: 1px solid rgba(99, 102, 241, 0.2);
                border-radius: 12px;
                padding: 20px;
                margin-bottom: 20px;
            ">
                <div style="display: flex; justify-content: space-between; align-items: start; margin-bottom: 12px;">
                    <h4 style="font-size: 14px; font-weight: 600; color: var(--color-text); margin: 0;">${escapeHtml(block.title)}</h4>
                    <span style="padding: 4px 8px; background-color: rgba(99, 102, 241, 0.3); border-radius: 4px; font-size: 11px; font-weight: 600; color: rgba(99, 102, 241, 1);">${statusLabel}</span>
                </div>
                <label style="display: block; font-size: 13px; font-weight: 600; color: rgba(255, 255, 255, 0.7); margin-bottom: 8px;">Concluzia mea despre acest bloc / ce am învățat.</label>
                <textarea
                    id="block-conclusion-${block.id}"
                    class="block-report-textarea"
                    data-block-id="${block.id}"
                    ${isEditable ? '' : 'readonly'}
                    placeholder="Scrie concluziile și lecțiile învățate din acest bloc..."
                    style="width:100%;padding:12px;background-color:#1A1A1E;border:1px solid rgba(255,255,255,0.08);border-radius:6px;color:var(--color-text);font-size:13px;font-family:var(--font-ui);min-height:100px;resize:vertical;"
                >${escapeHtml(currentReport.conclusion || '')}</textarea>
            </div>
        `;
    }).join('');

    return `
        <div style="margin-bottom: 40px;">
            <h3 style="font-size: 16px; font-weight: 600; margin-bottom: 8px; color: var(--color-text);">Raport per Bloc</h3>
            <p style="color: rgba(255, 255, 255, 0.6); font-size: 13px; margin-bottom: 20px;">Reflectează la blocurile finalizate și concluziile tale.</p>
            <div>${blockCardsHTML}</div>
        </div>
    `;
}

// concluzie scop; disponibila doar pentru scopuri finalizate
function renderGoalConclusionSection(goal) {
    const currentReport = goalReportsState[`goal_${goal.id}`] || {};
    const statusLabels = { executat: 'Executat', inghetat: 'Înghețat', esuat: 'Eșuat' };
    // pe zile trecute concluzia e doar de vizualizare (nu exista buton de salvare acolo)
    const isEditable = currentReportsDate === getTodaysDate();

    return `
        <div style="margin-bottom: 40px;">
            <h3 style="font-size: 16px; font-weight: 600; margin-bottom: 8px; color: var(--color-text);">Raport Scop</h3>
            <p style="color: rgba(255, 255, 255, 0.6); font-size: 13px; margin-bottom: 20px;">Scrie concluzia finală pentru acest scop.</p>
            <div style="background-color: rgba(168, 85, 247, 0.08); border: 1px solid rgba(168, 85, 247, 0.2); border-radius: 12px; padding: 20px;">
                <div style="display:flex;justify-content:space-between;align-items:start;margin-bottom:14px;">
                    <h4 style="font-size:14px;font-weight:600;color:var(--color-text);margin:0;">${escapeHtml(goal.title)}</h4>
                    <span style="padding:4px 8px;background-color:rgba(168,85,247,0.3);border-radius:4px;font-size:11px;font-weight:600;color:rgba(168,85,247,1);">${statusLabels[goal.status] || goal.status}</span>
                </div>
                <label style="display:block;font-size:13px;font-weight:600;color:rgba(255,255,255,0.7);margin-bottom:8px;">Concluzia mea despre acest scop / ce am învățat.</label>
                <textarea
                    id="goal-conclusion-${goal.id}"
                    class="goal-report-textarea"
                    data-goal-id="${goal.id}"
                    ${isEditable ? '' : 'readonly'}
                    placeholder="Scrie concluziile și lecțiile învățate din parcursul acestui scop..."
                    style="width:100%;padding:12px;background-color:#1A1A1E;border:1px solid rgba(255,255,255,0.08);border-radius:6px;color:var(--color-text);font-size:13px;font-family:var(--font-ui);min-height:120px;resize:vertical;"
                >${escapeHtml(currentReport.conclusion || '')}</textarea>
            </div>
        </div>
    `;
}


function attachReportsListeners(goalId) {
    const today = currentReportsDate || getTodaysDate();

    const backBtn = document.getElementById('btn-back-to-reports-list');
    if (backBtn) {
        backBtn.addEventListener('click', function() {
            currentReportGoalId = undefined;
            renderGoalReportsList();
        });
        backBtn.addEventListener('mouseenter', function() { this.style.borderColor = '#5C8A7A'; this.style.color = 'var(--color-text)'; });
        backBtn.addEventListener('mouseleave', function() { this.style.borderColor = 'var(--color-border)'; this.style.color = 'var(--color-text-muted)'; });
    }

    document.querySelectorAll('.task-report-type-radio').forEach(radio => {
        radio.addEventListener('change', function() {
            const taskId = this.getAttribute('data-task-id');
            const taskKey = `task_${taskId}_${today}`;
            if (!taskReportsState[taskKey]) taskReportsState[taskKey] = {};
            taskReportsState[taskKey].reportType = this.value;
            const formContainer = document.getElementById(`report-form-${taskId}`);
            const task = reportsCache.tasks.find(t => t.id == taskId);
            if (formContainer && task) {
                formContainer.innerHTML = renderTaskReportForm(task, taskReportsState[taskKey]);
                attachTaskFormListeners(taskId);
            }
        });
    });

    document.querySelectorAll('.full-report-status').forEach(select => {
        select.addEventListener('change', function() {
            const taskId = this.getAttribute('data-task-id');
            const taskKey = `task_${taskId}_${today}`;
            if (!taskReportsState[taskKey]) taskReportsState[taskKey] = {};
            if (!taskReportsState[taskKey].answers) taskReportsState[taskKey].answers = {};
            taskReportsState[taskKey].answers.finalStatus = this.value;
            const formContainer = document.getElementById(`report-form-${taskId}`);
            const task = reportsCache.tasks.find(t => t.id == taskId);
            if (formContainer && task) {
                formContainer.innerHTML = renderTaskReportForm(task, taskReportsState[taskKey]);
                attachTaskFormListeners(taskId);
            }
        });
    });

    document.querySelectorAll('.short-report-status').forEach(select => {
        select.addEventListener('change', function() {
            const taskId = this.getAttribute('data-task-id');
            const taskKey = `task_${taskId}_${today}`;
            if (!taskReportsState[taskKey]) taskReportsState[taskKey] = {};
            if (!taskReportsState[taskKey].answers) taskReportsState[taskKey].answers = {};
            taskReportsState[taskKey].answers.finalStatus = this.value;
        });
    });

    document.querySelectorAll('.full-report-answer').forEach(textarea => {
        textarea.addEventListener('input', function() {
            const taskId = this.getAttribute('data-task-id');
            const fieldName = this.getAttribute('data-field');
            const taskKey = `task_${taskId}_${today}`;
            if (!taskReportsState[taskKey]) taskReportsState[taskKey] = {};
            if (!taskReportsState[taskKey].answers) taskReportsState[taskKey].answers = {};
            taskReportsState[taskKey].answers[fieldName] = this.value;
        });
    });

    document.querySelectorAll('.short-report-textarea').forEach(textarea => {
        textarea.addEventListener('input', function() {
            const taskId = this.getAttribute('data-task-id');
            const taskKey = `task_${taskId}_${today}`;
            if (!taskReportsState[taskKey]) taskReportsState[taskKey] = {};
            if (!taskReportsState[taskKey].answers) taskReportsState[taskKey].answers = {};
            taskReportsState[taskKey].answers.shortText = this.value;
        });
    });

    document.querySelectorAll('.block-report-textarea').forEach(textarea => {
        textarea.addEventListener('input', function() {
            const blockId = this.getAttribute('data-block-id');
            if (!blockReportsState[`block_${blockId}`]) blockReportsState[`block_${blockId}`] = {};
            blockReportsState[`block_${blockId}`].conclusion = this.value;
        });
    });

    document.querySelectorAll('.goal-report-textarea').forEach(textarea => {
        textarea.addEventListener('input', function() {
            const gId = this.getAttribute('data-goal-id');
            if (!goalReportsState[`goal_${gId}`]) goalReportsState[`goal_${gId}`] = {};
            goalReportsState[`goal_${gId}`].conclusion = this.value;
        });
    });

    // sincronizare range si number la evaluarea zilnica
    if (goalId !== null) {
        const rangeEl  = document.getElementById(`goal-progress-range-${goalId}`);
        const numberEl = document.getElementById(`goal-progress-number-${goalId}`);
        if (rangeEl && numberEl) {
            rangeEl.addEventListener('input', function() {
                numberEl.value = this.value;
                if (!goalDailyState[`goal_${goalId}_${today}`]) goalDailyState[`goal_${goalId}_${today}`] = {};
                goalDailyState[`goal_${goalId}_${today}`].progress = parseInt(this.value);
            });
            numberEl.addEventListener('input', function() {
                const v = Math.min(100, Math.max(0, parseInt(this.value) || 0));
                this.value = v;
                rangeEl.value = v;
                if (!goalDailyState[`goal_${goalId}_${today}`]) goalDailyState[`goal_${goalId}_${today}`] = {};
                goalDailyState[`goal_${goalId}_${today}`].progress = v;
            });
        }
    }

    document.querySelectorAll('.goal-daily-notes-textarea').forEach(el => {
        el.addEventListener('input', function() {
            const gId = this.getAttribute('data-goal-id');
            if (!goalDailyState[`goal_${gId}_${today}`]) goalDailyState[`goal_${gId}_${today}`] = {};
            goalDailyState[`goal_${gId}_${today}`].notes = this.value;
        });
    });

    document.querySelectorAll('.block-daily-notes-textarea').forEach(el => {
        el.addEventListener('input', function() {
            const bId = this.getAttribute('data-block-id');
            if (!blockDailyState[`block_${bId}_${today}`]) blockDailyState[`block_${bId}_${today}`] = {};
            blockDailyState[`block_${bId}_${today}`].notes = this.value;
        });
    });

    const saveBtn = document.getElementById('save-all-reports-btn');
    if (saveBtn) {
        saveBtn.addEventListener('click', async function() {
            this.disabled = true;
            this.textContent = 'Se salveaza...';
            try {
                const todayKey = currentReportsDate || getTodaysDate();
                const tasksForGoal = reportsCache.tasks.filter(t => goalId !== null ? t.goal_id === goalId : !t.goal_id);
                for (const task of tasksForGoal) {
                    const taskKey = `task_${task.id}_${todayKey}`;
                    const report = taskReportsState[taskKey];
                    if (!report || !report.reportType) continue;
                    // la „scutire" nu trimitem status final: un finalStatus ramas de la un tip de raport
                    // anterior nu trebuie sa schimbe statusul real al task-ului
                    const finalStatus = report.reportType !== 'skipped'
                        ? (report.answers && report.answers.finalStatus)
                        : null;
                    const answers = Object.assign({}, report.answers || {});
                    delete answers.finalStatus;
                    // pastram doar campurile relevante tipului/statusului curent, ca sa nu salvam
                    // date moarte ramase de la un status anterior (ex: whatDidIDo dupa trecerea pe „executat")
                    const allowedFields = report.reportType === 'short'
                        ? ['shortText']
                        : report.reportType === 'full'
                            ? (finalStatus === 'executat' ? ['howExecuted'] : ['whatDidIDo', 'whereMistakes', 'howToAvoid', 'perfectVersion'])
                            : [];
                    Object.keys(answers).forEach(k => { if (!allowedFields.includes(k)) delete answers[k]; });
                    await authFetch('/api/reports', {
                        method: 'POST',
                        body: JSON.stringify({
                            task_id: task.id,
                            report_date: todayKey,
                            report_type: report.reportType,
                            final_status: finalStatus || null,
                            answers: answers
                        })
                    });
                    // backend-ul scrie final_status si in tasks.status; tin cache-ul sincronizat
                    // ca badge-urile si contoarele sa nu ramana pe valoarea veche pana la o reincarcare
                    if (finalStatus) {
                        const cached = reportsCache.tasks.find(t => t.id === task.id);
                        if (cached) cached.status = finalStatus;
                    }
                }
                if (goalId !== null) {
                    const blocksForGoal = reportsCache.blocks.filter(b => b.goal_id === goalId);
                    for (const block of blocksForGoal) {
                        const blockReport = blockReportsState[`block_${block.id}`];
                        if (blockReport && blockReport.conclusion !== undefined) {
                            await authFetch(`/api/goals/${block.goal_id}/blocks/${block.id}`, {
                                method: 'PUT',
                                body: JSON.stringify({ conclusion: blockReport.conclusion })
                            });
                        }
                    }
                    const goalReport = goalReportsState[`goal_${goalId}`];
                    if (goalReport && goalReport.conclusion !== undefined) {
                        await authFetch(`/api/goals/${goalId}`, {
                            method: 'PUT',
                            body: JSON.stringify({ conclusion: goalReport.conclusion })
                        });
                    }
                }

                // salveaza evaluarea zilnica (goal_reports + block_reports)
                if (goalId !== null) {
                    const gDaily = goalDailyState[`goal_${goalId}_${todayKey}`];
                    if (gDaily && (gDaily.progress !== undefined || gDaily.notes !== undefined)) {
                        await authFetch('/api/reports/goal', {
                            method: 'POST',
                            body: JSON.stringify({ goal_id: goalId, report_date: todayKey, progress: gDaily.progress ?? null, notes: gDaily.notes || null })
                        });
                    }
                    const goalBlocks = (reportsCache.allBlocks || []).filter(b => b.goal_id === goalId);
                    for (const block of goalBlocks) {
                        const bDaily = blockDailyState[`block_${block.id}_${todayKey}`];
                        if (bDaily && bDaily.notes !== undefined) {
                            await authFetch('/api/reports/block', {
                                method: 'POST',
                                body: JSON.stringify({ block_id: block.id, report_date: todayKey, notes: bDaily.notes || null })
                            });
                        }
                    }
                }

                this.textContent = '✓ Salvat';
                this.style.backgroundColor = '#10B981';
                setTimeout(() => {
                    this.textContent = 'Salveaza rapoartele';
                    this.style.backgroundColor = '#5C8A7A';
                    this.disabled = false;
                }, 2000);
            } catch (e) {
                console.error('Eroare la salvarea rapoartelor:', e);
                this.textContent = '✗ Eroare';
                this.style.backgroundColor = '#EF4444';
                setTimeout(() => {
                    this.textContent = 'Salveaza rapoartele';
                    this.style.backgroundColor = '#5C8A7A';
                    this.disabled = false;
                }, 2000);
            }
        });
        saveBtn.addEventListener('mouseenter', function() { this.style.backgroundColor = '#4A7A6A'; });
        saveBtn.addEventListener('mouseleave', function() { this.style.backgroundColor = '#5C8A7A'; });
    }
}

function attachTaskFormListeners(taskId) {
    const today = currentReportsDate || getTodaysDate();
    
    const fullStatus = document.getElementById(`full-status-${taskId}`);
    if (fullStatus) {
        fullStatus.addEventListener('change', function() {
            const taskKey = `task_${taskId}_${today}`;
            if (!taskReportsState[taskKey]) taskReportsState[taskKey] = {};
            if (!taskReportsState[taskKey].answers) taskReportsState[taskKey].answers = {};
            taskReportsState[taskKey].answers.finalStatus = this.value;
            
            const formContainer = document.getElementById(`report-form-${taskId}`);
            const task = reportsCache.tasks.find(t => t.id == taskId);
            if (formContainer && task) {
                formContainer.innerHTML = renderTaskReportForm(task, taskReportsState[taskKey]);
                attachTaskFormListeners(taskId);
            }
        });
    }
    
    const shortStatus = document.getElementById(`short-status-${taskId}`);
    if (shortStatus) {
        shortStatus.addEventListener('change', function() {
            const taskKey = `task_${taskId}_${today}`;
            if (!taskReportsState[taskKey]) taskReportsState[taskKey] = {};
            if (!taskReportsState[taskKey].answers) taskReportsState[taskKey].answers = {};
            taskReportsState[taskKey].answers.finalStatus = this.value;
        });
    }
    
    document.querySelectorAll(`#report-form-${taskId} .full-report-answer`).forEach(textarea => {
        textarea.addEventListener('input', function() {
            const fieldName = this.getAttribute('data-field');
            const taskKey = `task_${taskId}_${today}`;
            if (!taskReportsState[taskKey]) taskReportsState[taskKey] = {};
            if (!taskReportsState[taskKey].answers) taskReportsState[taskKey].answers = {};
            taskReportsState[taskKey].answers[fieldName] = this.value;
        });
    });
    
    const shortTextarea = document.getElementById(`short-text-${taskId}`);
    if (shortTextarea) {
        shortTextarea.addEventListener('input', function() {
            const taskKey = `task_${taskId}_${today}`;
            if (!taskReportsState[taskKey]) taskReportsState[taskKey] = {};
            if (!taskReportsState[taskKey].answers) taskReportsState[taskKey].answers = {};
            taskReportsState[taskKey].answers.shortText = this.value;
        });
    }
}


