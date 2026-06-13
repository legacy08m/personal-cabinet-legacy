// todo: drag & drop intre zile ar fi util

// filtru activ; array gol = arata tot
let calendarCategoryFilter = [];
let calendarImportanceFilter = [];

async function renderCalendar() {
    updateHeader('Calendar', '');

    const navigationHTML = `
        <div style="
            display: flex;
            align-items: center;
            gap: 16px;
            margin-bottom: 24px;
            background-color: var(--color-surface-2);
            border: 1px solid rgba(255,255,255,0.08);
            border-radius: var(--radius-md);
            padding: 12px 16px;
        ">
            <button id="cal-prev-btn" style="
                background-color: rgba(255,255,255,0.06);
                border: 1px solid rgba(255,255,255,0.12);
                color: var(--color-text);
                width: 32px;
                height: 32px;
                border-radius: 6px;
                font-size: 14px;
                font-weight: 600;
                cursor: pointer;
                transition: all 200ms ease;
                font-family: var(--font-ui);
                display: flex;
                align-items: center;
                justify-content: center;
            "
            >
                ←
            </button>

            <button id="cal-today-btn" style="
                background-color: rgba(92, 138, 122, 0.2);
                border: 1px solid rgba(92, 138, 122, 0.3);
                color: var(--color-primary);
                padding: 8px 16px;
                border-radius: 6px;
                font-size: 12px;
                font-weight: 600;
                cursor: pointer;
                transition: all 200ms ease;
                font-family: var(--font-ui);
            "
            >
                Azi
            </button>
            
            <span id="cal-current-range-label" style="
                flex: 1;
                text-align: center;
                font-size: 12px;
                font-weight: 600;
                color: var(--color-text);
                font-family: var(--font-ui);
            ">
                ${formatCalendarDateLabel(currentCalendarDate, AppState.calendarView)}
            </span>
            
            <button id="cal-next-btn" style="
                background-color: rgba(255,255,255,0.06);
                border: 1px solid rgba(255,255,255,0.12);
                color: var(--color-text);
                width: 32px;
                height: 32px;
                border-radius: 6px;
                font-size: 14px;
                font-weight: 600;
                cursor: pointer;
                transition: all 200ms ease;
                font-family: var(--font-ui);
                display: flex;
                align-items: center;
                justify-content: center;
            "
            >
                →
            </button>
        </div>
    `;

    const toggleHTML = `
        <div style="
            display: flex;
            gap: 12px;
            margin-bottom: 20px;
            border-bottom: 1px solid rgba(255,255,255,0.04);
            padding-bottom: 12px;
        ">
            <button class="calendar-view-toggle" data-view="zilnic" style="
                padding: 8px 16px;
                background-color: transparent;
                border: none;
                color: ${AppState.calendarView === 'zilnic' ? 'var(--color-primary)' : 'var(--color-text-muted)'};
                font-size: 13px;
                font-weight: ${AppState.calendarView === 'zilnic' ? '600' : '500'};
                cursor: pointer;
                transition: all 200ms ease;
                border-bottom: ${AppState.calendarView === 'zilnic' ? '2px solid var(--color-primary)' : 'none'};
                font-family: var(--font-ui);
            ">
                Zilnic
            </button>
            <button class="calendar-view-toggle" data-view="saptamanal" style="
                padding: 8px 16px;
                background-color: transparent;
                border: none;
                color: ${AppState.calendarView === 'saptamanal' ? 'var(--color-primary)' : 'var(--color-text-muted)'};
                font-size: 13px;
                font-weight: ${AppState.calendarView === 'saptamanal' ? '600' : '500'};
                cursor: pointer;
                transition: all 200ms ease;
                border-bottom: ${AppState.calendarView === 'saptamanal' ? '2px solid var(--color-primary)' : 'none'};
                font-family: var(--font-ui);
            ">
                Săptămânal
            </button>
        </div>
    `;

    let contentHTML = '';

    if (AppState.calendarView === 'zilnic') {
        const currentDateISO = formatDateToISO(currentCalendarDate);
        const _res = await authFetch(`/api/tasks?date=${currentDateISO}`);
        if (!_res || AppState.currentTab !== 'calendar') return;
        const _apiDay = await _res.json();
        calendarTasksCache = (_apiDay.data || []).map(t => ({
            ...t,
            category: t.goal_id ? (t.goal_category || t.category) : t.category,
            categoryColor: t.goal_id
                ? getCategoryColor(t.goal_category || t.category || '')
                : (t.category_color || getCategoryColor(t.category || ''))
        }));

        const visibleDaily = calendarTasksCache.filter(t => {
            const catOk = calendarCategoryFilter.length === 0 || calendarCategoryFilter.includes(t.category);
            const impVal = t.goal_importance || t.importance;
            const impOk = calendarImportanceFilter.length === 0 || calendarImportanceFilter.includes(impVal);
            return catOk && impOk;
        });

        const filteredDailyTasks = [...visibleDaily].sort((a, b) => {
            if (!a.execution_time) return 1;
            if (!b.execution_time) return -1;
            return a.execution_time.localeCompare(b.execution_time);
        });
        
        // configuratia axei de timp
        const HOUR_START_D = 6;
        const HOUR_END_D   = 23;
        const SLOT_H_D     = 60;
        const TOTAL_H_D    = (HOUR_END_D - HOUR_START_D) * SLOT_H_D;
        const hoursD = Array.from({ length: HOUR_END_D - HOUR_START_D }, (_, i) => HOUR_START_D + i);

        function taskTopPxD(timeStr) {
            const [hh, mm] = timeStr.split(':').map(Number);
            return (hh - HOUR_START_D) * SLOT_H_D + Math.round((mm / 60) * SLOT_H_D);
        }

        const timeAxisHTMLD = hoursD.map(h => `
            <div style="position:absolute;top:${(h - HOUR_START_D) * SLOT_H_D + 2}px;right:6px;font-size:10px;color:var(--color-text-muted);user-select:none;">
                ${String(h).padStart(2, '0')}:00
            </div>
        `).join('');

        const hourLinesHTMLD = hoursD.map(h => `
            <div style="position:absolute;top:${(h - HOUR_START_D) * SLOT_H_D}px;left:0;right:0;border-top:1px solid var(--color-border);opacity:0.35;pointer-events:none;"></div>
        `).join('');

        const timedDaily   = filteredDailyTasks.filter(t => t.execution_time);
        const untimedDaily = filteredDailyTasks.filter(t => !t.execution_time);

        const dailyTimedCardsHTML = timedDaily.map(task => {
            const height = task.duration_minutes ? Math.max(task.duration_minutes, 54) : 54;
            // clamp in interiorul grilei: un task la 05:30 sau 23:30 ramane vizibil la margine, nu dispare
            const top    = Math.max(0, Math.min(taskTopPxD(task.execution_time), TOTAL_H_D - height));
            const color  = task.categoryColor || task.category_color || '#8B5CF6';
            const statusInfo = getTaskStatusInfo(task.status);
            const statusColor = statusInfo.badgeClass === 'badge-esuat' ? '#EF4444'
                : statusInfo.badgeClass === 'badge-inghetat' ? '#22D3EE'
                : statusInfo.badgeClass === 'badge-replanificare' ? '#A855F7'
                : statusInfo.badgeClass === 'badge-proces' ? '#F59E0B' : '#10B981';
            return `
                <div class="calendar-event-card" data-task-id="${task.id}" style="
                    position:absolute;top:${top}px;left:4px;right:4px;height:${height}px;
                    background:var(--color-surface-2);
                    border:1px solid var(--color-border);border-left:4px solid ${color};
                    border-radius:6px;padding:6px 10px;overflow:hidden;cursor:pointer;z-index:1;
                ">
                    <p style="margin:0 0 3px 0;font-size:12px;font-weight:700;color:var(--color-text);overflow:hidden;white-space:nowrap;text-overflow:ellipsis;">
                        ${escapeHtml(task.title)}
                    </p>
                    <p style="margin:0;font-size:11px;color:var(--color-text-muted);">
                        ${task.execution_time.slice(0,5)}${task.duration_minutes ? ' · ' + formatDurationMinutes(task.duration_minutes) : ''}
                        · <span style="color:${statusColor};font-weight:600;">${statusInfo.label}</span>
                    </p>
                </div>`;
        }).join('');

        contentHTML = `
            <div style="background:var(--color-surface);border:1px solid var(--color-border);border-radius:var(--radius-lg);overflow:hidden;">

                ${untimedDaily.length > 0 ? `
                <div style="display:flex;border-bottom:1px solid var(--color-border);">
                    <div style="width:48px;flex-shrink:0;display:flex;align-items:center;justify-content:flex-end;padding-right:6px;">
                        <span style="font-size:9px;color:var(--color-text-muted);">fără<br>oră</span>
                    </div>
                    <div style="flex:1;border-left:1px solid var(--color-border);padding:6px;display:flex;flex-direction:column;gap:4px;">
                        ${untimedDaily.map(task => {
                            const color = task.categoryColor || task.category_color || '#8B5CF6';
                            return `<div class="calendar-event-card" data-task-id="${task.id}" style="
                                background:${color}20;border:1px solid ${color}40;border-radius:4px;
                                padding:4px 8px;font-size:11px;font-weight:500;color:var(--color-text);cursor:pointer;">
                                ${escapeHtml(task.title)}
                            </div>`;
                        }).join('')}
                    </div>
                </div>` : ''}

                <div style="display:flex;overflow-y:auto;max-height:580px;">
                    <!-- Axa de timp -->
                    <div style="width:48px;flex-shrink:0;position:relative;height:${TOTAL_H_D}px;">
                        ${timeAxisHTMLD}
                    </div>
                    <!-- Coloana zilei -->
                    <div style="flex:1;border-left:1px solid var(--color-border);position:relative;height:${TOTAL_H_D}px;">
                        ${hourLinesHTMLD}
                        ${dailyTimedCardsHTML}
                        ${timedDaily.length === 0 && untimedDaily.length === 0 ? `
                            <div style="position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);text-align:center;color:var(--color-text-muted);font-size:13px;">
                                Nu sunt task-uri pentru această zi.
                            </div>` : ''}
                    </div>
                </div>
            </div>
        `;
    } else if (AppState.calendarView === 'saptamanal') {
        const _weekDatesPreload = getWeekDates(currentCalendarDate);
        const _weekStart = formatDateToISO(_weekDatesPreload[0]);
        const _weekEnd   = formatDateToISO(_weekDatesPreload[6]);
        const _resW = await authFetch(`/api/tasks?start_date=${_weekStart}&end_date=${_weekEnd}`);
        if (!_resW || AppState.currentTab !== 'calendar') return;
        const _apiWeek = await _resW.json();
        const _weeklyMap = {};
        const allWeekTasks = (_apiWeek.data || []).map(t => ({
            ...t,
            category: t.goal_id ? (t.goal_category || t.category) : t.category,
            categoryColor: t.goal_id
                ? getCategoryColor(t.goal_category || t.category || '')
                : (t.category_color || getCategoryColor(t.category || ''))
        }));
        const visibleWeekTasks = allWeekTasks.filter(t => {
            const catOk = calendarCategoryFilter.length === 0 || calendarCategoryFilter.includes(t.category);
            const impVal = t.goal_importance || t.importance;
            const impOk = calendarImportanceFilter.length === 0 || calendarImportanceFilter.includes(impVal);
            return catOk && impOk;
        });
        visibleWeekTasks.forEach(t => {
            if (t.execution_date) {
                if (!_weeklyMap[t.execution_date]) _weeklyMap[t.execution_date] = [];
                _weeklyMap[t.execution_date].push(t);
            }
        });
        // cache-ul tine TOATE task-urile (nefiltrate) ca sa poata fi deschis panoul la click
        calendarTasksCache = allWeekTasks;

        const weekDates = getWeekDates(currentCalendarDate);
        const dayNames = ['Luni', 'Marți', 'Miercuri', 'Joi', 'Vineri', 'Sâmbătă', 'Duminică'];

        // Configurația axei de timp
        const HOUR_START = 6;
        const HOUR_END   = 23;
        const SLOT_H     = 60; // pixeli per oră
        const TOTAL_H    = (HOUR_END - HOUR_START) * SLOT_H;
        const hours = Array.from({ length: HOUR_END - HOUR_START }, (_, i) => HOUR_START + i);

        function taskTopPx(timeStr) {
            const [hh, mm] = timeStr.split(':').map(Number);
            return (hh - HOUR_START) * SLOT_H + Math.round((mm / 60) * SLOT_H);
        }

        const timeAxisHTML = hours.map(h => `
            <div style="position:absolute;top:${(h - HOUR_START) * SLOT_H + 2}px;right:6px;font-size:10px;color:var(--color-text-muted);user-select:none;">
                ${String(h).padStart(2, '0')}:00
            </div>
        `).join('');

        const hourLinesHTML = hours.map(h => `
            <div style="position:absolute;top:${(h - HOUR_START) * SLOT_H}px;left:0;right:0;border-top:1px solid var(--color-border);opacity:0.35;pointer-events:none;"></div>
        `).join('');

        contentHTML = `
            <div style="background:var(--color-surface);border:1px solid var(--color-border);border-radius:var(--radius-lg);overflow:hidden;">

                <!-- Header: spatiu gol pentru axa de timp + antetele zilelor -->
                <div style="display:flex;border-bottom:1px solid var(--color-border);">
                    <div style="width:48px;flex-shrink:0;"></div>
                    ${weekDates.map((dateObj, dayIndex) => {
                        const isToday = formatDateToISO(dateObj) === formatDateToISO(new Date());
                        return `
                        <div style="flex:1;padding:10px 4px;text-align:center;border-left:1px solid var(--color-border);background:${isToday ? 'rgba(92,138,122,0.08)' : 'transparent'};">
                            <p style="margin:0 0 2px 0;font-size:12px;font-weight:600;color:${isToday ? 'var(--color-primary)' : 'var(--color-text)'};">
                                ${dayNames[dayIndex]}
                            </p>
                            <p style="margin:0;font-size:11px;color:var(--color-text-muted);">
                                ${dateObj.getDate()}
                            </p>
                        </div>`;
                    }).join('')}
                </div>

                <!-- Rand "fara ora": task-uri fara ora de executare, comun tuturor zilelor -->
                ${(() => {
                    const hasAnyUntimed = weekDates.some(d => (_weeklyMap[formatDateToISO(d)] || []).some(t => !t.execution_time));
                    if (!hasAnyUntimed) return '';
                    return `
                    <div style="display:flex;border-bottom:1px solid var(--color-border);">
                        <div style="width:48px;flex-shrink:0;display:flex;align-items:center;justify-content:flex-end;padding-right:6px;">
                            <span style="font-size:9px;color:var(--color-text-muted);">fără<br>oră</span>
                        </div>
                        ${weekDates.map(dateObj => {
                            const untimedTasks = (_weeklyMap[formatDateToISO(dateObj)] || []).filter(t => !t.execution_time);
                            return `
                            <div style="flex:1;border-left:1px solid var(--color-border);padding:3px;min-height:28px;display:flex;flex-direction:column;gap:2px;">
                                ${untimedTasks.map(task => {
                                    const color = task.categoryColor || task.category_color || '#8B5CF6';
                                    return `<div class="calendar-event-card" data-task-id="${task.id}" style="
                                        background:${color}20;border:1px solid ${color}40;border-radius:3px;
                                        padding:2px 4px;font-size:9px;color:var(--color-text);cursor:pointer;
                                        overflow:hidden;white-space:nowrap;text-overflow:ellipsis;">
                                        ${escapeHtml(task.title)}
                                    </div>`;
                                }).join('')}
                            </div>`;
                        }).join('')}
                    </div>`;
                })()}

                <!-- Corp: axa de timp + coloanele zilelor (toate aliniate) -->
                <div style="display:flex;overflow-y:auto;max-height:560px;">

                    <!-- Axa de timp (stanga) -->
                    <div style="width:48px;flex-shrink:0;position:relative;height:${TOTAL_H}px;">
                        ${timeAxisHTML}
                    </div>

                    <!-- Coloanele celor 7 zile — toate la aceeasi inaltime, fara elemente extra -->
                    ${weekDates.map((dateObj) => {
                        const dateISO = formatDateToISO(dateObj);
                        const timedTasks = (_weeklyMap[dateISO] || []).filter(t => t.execution_time);

                        const timedCardsHTML = timedTasks.map(task => {
                            const height = task.duration_minutes ? Math.max(task.duration_minutes, 40) : 40;
                            // clamp in interiorul grilei, ca task-urile foarte devreme/tarziu sa nu iasa din coloana
                            const top    = Math.max(0, Math.min(taskTopPx(task.execution_time), TOTAL_H - height));
                            const color  = task.categoryColor || task.category_color || '#8B5CF6';
                            return `
                                <div class="calendar-event-card" data-task-id="${task.id}" style="
                                    position:absolute;top:${top}px;left:2px;right:2px;height:${height}px;
                                    background:var(--color-surface-2);
                                    border:1px solid var(--color-border);border-left:3px solid ${color};
                                    border-radius:4px;padding:3px 6px;overflow:hidden;cursor:pointer;z-index:1;
                                ">
                                    <p style="margin:0;font-size:10px;font-weight:700;color:var(--color-text);line-height:1.2;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;">
                                        ${escapeHtml(task.title)}
                                    </p>
                                    <p style="margin:0;font-size:9px;color:var(--color-text-muted);">
                                        ${task.execution_time.slice(0,5)}${task.duration_minutes ? ' · ' + formatDurationMinutes(task.duration_minutes) : ''}
                                    </p>
                                </div>`;
                        }).join('');

                        return `
                        <div style="flex:1;border-left:1px solid var(--color-border);position:relative;height:${TOTAL_H}px;flex-shrink:0;">
                            ${hourLinesHTML}
                            ${timedCardsHTML}
                        </div>`;
                    }).join('')}
                </div>
            </div>
        `;

    }

    // categoriile standard apar mereu; cele extra din task-uri se adauga dupa
    const STANDARD_CATS = ['Personal', 'Job', 'Universitate', 'Sănătate'];
    const extraCats = [...new Set(calendarTasksCache.map(t => t.category).filter(c => c && !STANDARD_CATS.includes(c)))];
    const uniqueCategories = [...STANDARD_CATS, ...extraCats];

    const impDefs = [
        { v: 'urgent_important', l: 'Urgent + Important', c: '#EF4444' },
        { v: 'urgent',           l: 'Urgent',             c: '#F59E0B' },
        { v: 'important',        l: 'Important',          c: '#10B981' },
        { v: 'optional',         l: 'Opțional',           c: '#9CA3AF' }
    ];

    const filterHTML = `
        <div style="display:flex;flex-direction:column;gap:8px;margin-bottom:16px;">

            ${uniqueCategories.length > 0 ? `
            <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                <span style="font-size:10px;color:var(--color-text-muted);font-weight:600;min-width:60px;">CATEGORIE:</span>
                <button class="cal-cat-chip" data-category="" style="
                    padding:3px 10px;border-radius:20px;border:1px solid var(--color-border);
                    background:${calendarCategoryFilter.length === 0 ? 'var(--color-primary)' : 'transparent'};
                    color:${calendarCategoryFilter.length === 0 ? '#fff' : 'var(--color-text-muted)'};
                    font-size:11px;font-weight:600;cursor:pointer;">Toate</button>
                ${uniqueCategories.map(cat => {
                    const color = getCategoryColor(cat);
                    const active = calendarCategoryFilter.includes(cat);
                    return `<button class="cal-cat-chip" data-category="${escapeHtml(cat)}" style="
                        padding:3px 10px;border-radius:20px;
                        border:1px solid ${active ? color : 'var(--color-border)'};
                        background:${active ? color + '25' : 'transparent'};
                        color:${active ? color : 'var(--color-text-muted)'};
                        font-size:11px;font-weight:600;cursor:pointer;">${escapeHtml(cat)}</button>`;
                }).join('')}
            </div>` : ''}

            <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                <span style="font-size:10px;color:var(--color-text-muted);font-weight:600;min-width:60px;">PRIORITATE:</span>
                <button class="cal-imp-chip" data-imp="" style="
                    padding:3px 10px;border-radius:20px;border:1px solid var(--color-border);
                    background:${calendarImportanceFilter.length === 0 ? 'var(--color-primary)' : 'transparent'};
                    color:${calendarImportanceFilter.length === 0 ? '#fff' : 'var(--color-text-muted)'};
                    font-size:11px;font-weight:600;cursor:pointer;">Toate</button>
                ${impDefs.map(({ v, l, c }) => {
                    const active = calendarImportanceFilter.includes(v);
                    return `<button class="cal-imp-chip" data-imp="${v}" style="
                        padding:3px 10px;border-radius:20px;
                        border:1px solid ${active ? c : 'var(--color-border)'};
                        background:${active ? c + '25' : 'transparent'};
                        color:${active ? c : 'var(--color-text-muted)'};
                        font-size:11px;font-weight:600;cursor:pointer;">${l}</button>`;
                }).join('')}
            </div>
        </div>
    `;

    DOM.contentBody.innerHTML = navigationHTML + toggleHTML + filterHTML + contentHTML;
    attachCalendarToggleListeners();
    attachCalendarNavigationListeners();
    attachCalendarCardListeners();

    document.querySelectorAll('.cal-cat-chip').forEach(btn => {
        btn.addEventListener('click', function() {
            const cat = this.dataset.category;
            if (!cat) { calendarCategoryFilter = []; }
            else if (calendarCategoryFilter.includes(cat)) { calendarCategoryFilter = calendarCategoryFilter.filter(c => c !== cat); }
            else { calendarCategoryFilter.push(cat); }
            renderCalendar();
        });
    });

    document.querySelectorAll('.cal-imp-chip').forEach(btn => {
        btn.addEventListener('click', function() {
            const imp = this.dataset.imp;
            if (!imp) { calendarImportanceFilter = []; }
            else if (calendarImportanceFilter.includes(imp)) { calendarImportanceFilter = calendarImportanceFilter.filter(i => i !== imp); }
            else { calendarImportanceFilter.push(imp); }
            renderCalendar();
        });
    });
}

function attachCalendarToggleListeners() {
    const toggleButtons = document.querySelectorAll('.calendar-view-toggle');
    
    toggleButtons.forEach(btn => {
        btn.addEventListener('click', function() {
            const viewType = this.getAttribute('data-view');
            AppState.calendarView = viewType;
            renderCalendar();
        });
    });
}

function attachCalendarNavigationListeners() {
    const prevBtn = document.getElementById('cal-prev-btn');
    const nextBtn = document.getElementById('cal-next-btn');
    const todayBtn = document.getElementById('cal-today-btn');

    if (prevBtn) {
        prevBtn.addEventListener('click', function() {
            const daysToSubtract = AppState.calendarView === 'zilnic' ? 1 : 7;
            currentCalendarDate.setDate(currentCalendarDate.getDate() - daysToSubtract);
            renderCalendar();
        });
        prevBtn.addEventListener('mouseenter', function() {
            this.style.backgroundColor = 'rgba(255,255,255,0.12)';
            this.style.borderColor = 'rgba(255,255,255,0.2)';
        });
        prevBtn.addEventListener('mouseleave', function() {
            this.style.backgroundColor = 'rgba(255,255,255,0.06)';
            this.style.borderColor = 'rgba(255,255,255,0.12)';
        });
    }

    if (nextBtn) {
        nextBtn.addEventListener('click', function() {
            const daysToAdd = AppState.calendarView === 'zilnic' ? 1 : 7;
            currentCalendarDate.setDate(currentCalendarDate.getDate() + daysToAdd);
            renderCalendar();
        });
        nextBtn.addEventListener('mouseenter', function() {
            this.style.backgroundColor = 'rgba(255,255,255,0.12)';
            this.style.borderColor = 'rgba(255,255,255,0.2)';
        });
        nextBtn.addEventListener('mouseleave', function() {
            this.style.backgroundColor = 'rgba(255,255,255,0.06)';
            this.style.borderColor = 'rgba(255,255,255,0.12)';
        });
    }

    if (todayBtn) {
        todayBtn.addEventListener('click', function() {
            currentCalendarDate = new Date();
            renderCalendar();
        });
        todayBtn.addEventListener('mouseenter', function() {
            this.style.backgroundColor = 'rgba(92, 138, 122, 0.3)';
        });
        todayBtn.addEventListener('mouseleave', function() {
            this.style.backgroundColor = 'rgba(92, 138, 122, 0.2)';
        });
    }
}

function injectCalendarPanelStyles() {
    const styleId = 'calendar-panel-styles';
    if (document.getElementById(styleId)) return;

    const styles = document.createElement('style');
    styles.id = styleId;
    styles.textContent = `
        .calendar-side-panel {
            position: fixed;
            top: 0;
            right: -400px;
            width: 380px;
            height: 100%;
            background: #1A1A1E;
            border-left: 1px solid rgba(255,255,255,0.08);
            transition: right 300ms cubic-bezier(0.16, 1, 0.3, 1);
            z-index: 9999;
            padding: 32px 24px;
            box-sizing: border-box;
            overflow-y: auto;
        }

        .calendar-side-panel.open {
            right: 0;
        }

        .panel-close-btn {
            position: absolute;
            top: 24px;
            right: 24px;
            background: transparent;
            border: none;
            color: #8A8A96;
            font-size: 20px;
            cursor: pointer;
            transition: color 200ms ease;
            font-family: var(--font-ui);
        }

        .panel-close-btn:hover {
            color: #E8E8EA;
        }

        .panel-title {
            font-size: 20px;
            font-weight: 600;
            color: var(--color-text);
            margin-bottom: 16px;
            margin-top: 32px;
        }

        .panel-row {
            display: flex;
            align-items: center;
            gap: 8px;
            margin-bottom: 12px;
        }

        .btn-teal {
            background-color: #5C8A7A;
            color: #fff;
            border: none;
            padding: 10px 16px;
            border-radius: 6px;
            font-size: 12px;
            font-weight: 600;
            cursor: pointer;
            transition: all 200ms ease;
            font-family: var(--font-ui);
        }

        .btn-teal:hover {
            background-color: #4A7A6A;
        }

        .btn-secondary {
            background-color: #2A2A2E;
            color: var(--color-text-muted);
            border: none;
            padding: 10px 16px;
            border-radius: 6px;
            font-size: 12px;
            font-weight: 600;
            cursor: pointer;
            transition: all 200ms ease;
            font-family: var(--font-ui);
        }

        .btn-secondary:hover {
            background-color: #3A3A3E;
            color: var(--color-text);
        }

        .btn-destructive {
            background-color: rgba(239, 68, 68, 0.1);
            color: #EF4444;
            border: none;
            padding: 10px 16px;
            border-radius: 6px;
            font-size: 12px;
            font-weight: 600;
            cursor: pointer;
            transition: all 200ms ease;
            font-family: var(--font-ui);
        }

        .btn-destructive:hover {
            background-color: rgba(239, 68, 68, 0.2);
        }

        .badge-executat {
            display: inline-block;
            background-color: rgba(16, 185, 129, 0.15);
            color: #10B981;
            padding: 4px 10px;
            border-radius: 4px;
            font-size: 11px;
            font-weight: 600;
            font-family: var(--font-ui);
        }

        .badge-proces {
            display: inline-block;
            background-color: rgba(245, 158, 11, 0.15);
            color: #F59E0B;
            padding: 4px 10px;
            border-radius: 4px;
            font-size: 11px;
            font-weight: 600;
            font-family: var(--font-ui);
        }

        .badge-esuat {
            display: inline-block;
            background-color: rgba(239, 68, 68, 0.15);
            color: #EF4444;
            padding: 4px 10px;
            border-radius: 4px;
            font-size: 11px;
            font-weight: 600;
            font-family: var(--font-ui);
        }

        .badge-inghetat {
            display: inline-block;
            background-color: rgba(34, 211, 238, 0.15);
            color: #22D3EE;
            padding: 4px 10px;
            border-radius: 4px;
            font-size: 11px;
            font-weight: 600;
            font-family: var(--font-ui);
        }

        .badge-replanificare {
            display: inline-block;
            background-color: rgba(168, 85, 247, 0.15);
            color: #A855F7;
            padding: 4px 10px;
            border-radius: 4px;
            font-size: 11px;
            font-weight: 600;
            font-family: var(--font-ui);
        }

        .panel-input option {
            background: #26262B;
            color: #E8E8EA;
            padding: 8px;
        }

        .confirm-box {
            background: rgba(239, 68, 68, 0.08);
            border: 1px solid rgba(239, 68, 68, 0.2);
            padding: 16px;
            border-radius: 8px;
            margin-top: 12px;
        }
    `;
    document.head.appendChild(styles);
}

function initializeCalendarPanelDOM() {
    if (document.getElementById('calendar-detail-panel')) return;

    const panelDiv = document.createElement('div');
    panelDiv.id = 'calendar-detail-panel';
    panelDiv.className = 'calendar-side-panel';
    document.body.appendChild(panelDiv);

    injectCalendarPanelStyles();
}

function attachCalendarCardListeners() {
    initializeCalendarPanelDOM();

    const calendarCards = document.querySelectorAll('.calendar-event-card');

    calendarCards.forEach(card => {
        // culoarea reală a categoriei vine din cache (după task-id); atributul data-category-color
        // nu e setat pe casete, așa că fără asta hover-ul cădea mereu pe violetul implicit
        const taskId = parseInt(card.getAttribute('data-task-id'));
        const cachedTask = calendarTasksCache.find(t => t.id === taskId);
        const color = (cachedTask && (cachedTask.categoryColor || cachedTask.category_color))
            || card.getAttribute('data-category-color') || '#8B5CF6';

        // retin stilul inline initial ca sa-l restaurez exact dupa hover; altfel cardurile cu ora
        // (care pornesc de la surface-2) ramaneau cu un gradient colorat ce nu revenea la starea initiala
        const origCssText = card.style.cssText;

        card.addEventListener('click', function(e) {
            e.preventDefault();
            e.stopPropagation();
            const taskId = parseInt(this.getAttribute('data-task-id'));
            openTaskDetailsPanel(taskId);
        });
        card.addEventListener('mouseenter', function() {
            this.style.background = `linear-gradient(135deg, ${color}25, ${color}15)`;
            this.style.borderColor = `${color}50`;
        });
        card.addEventListener('mouseleave', function() {
            this.style.cssText = origCssText;
        });
    });
}

let panelEditModeActive = false;
let panelCurrentTaskId = null;
let calendarTasksCache = [];

function openTaskDetailsPanel(taskId) {
    const task = calendarTasksCache.find(t => t.id === taskId);
    if (!task) return;
    
    const panel = document.getElementById('calendar-detail-panel');
    if (!panel) return;
    
    panelCurrentTaskId = taskId;
    panelEditModeActive = false;
    
    renderPanelContent(task, panel);
}

function renderPanelContent(eventData, panel) {
    const statusMap = {
        'executat':      { label: 'Executat',      badgeClass: 'badge-executat' },
        'in_asteptare':  { label: 'În așteptare',  badgeClass: 'badge-proces' },
        'in_curs':       { label: 'În curs',        badgeClass: 'badge-proces' },
        'inghetat':      { label: 'Înghețat',       badgeClass: 'badge-inghetat' },
        'replanificare': { label: 'Replanificare',  badgeClass: 'badge-replanificare' },
        'esuat':         { label: 'Eșuat',          badgeClass: 'badge-esuat' }
    };

    const taskStatus = eventData.status || 'in_asteptare';
    const statusInfo = statusMap[taskStatus] || statusMap['in_asteptare'];
    const statusBadge = `<span class="${statusInfo.badgeClass}">${statusInfo.label}</span>`;
    
    let panelHTML = `
        <button class="panel-close-btn" id="panel-close-x">✕</button>
    `;
    
    if (panelEditModeActive) {
        panelHTML += `
            <h2 class="panel-title">Editează detaliile</h2>
            
            <div style="display: flex; flex-direction: column; gap: 16px; margin-top: 24px;">
                <div style="display: flex; flex-direction: column; gap: 6px;">
                    <label style="
                        font-size: 11px;
                        font-weight: 600;
                        color: var(--color-text-muted);
                        text-transform: uppercase;
                    ">
                        Titlu activitate
                    </label>
                    <input type="text" id="edit-panel-title" value="${escapeHtml(eventData.title)}" style="
                        background-color: rgba(255,255,255,0.04);
                        border: 1px solid rgba(255,255,255,0.08);
                        border-radius: 6px;
                        padding: 10px 12px;
                        color: var(--color-text);
                        font-size: 13px;
                        font-family: var(--font-ui);
                    " />
                </div>
                
                <div style="display: flex; flex-direction: column; gap: 6px;">
                    <label style="
                        font-size: 11px;
                        font-weight: 600;
                        color: var(--color-text-muted);
                        text-transform: uppercase;
                    ">
                        Data
                    </label>
                    <input type="date" id="edit-panel-date" value="${escapeHtml(eventData.execution_date || '')}" style="
                        background-color: rgba(255,255,255,0.04);
                        border: 1px solid rgba(255,255,255,0.08);
                        border-radius: 6px;
                        padding: 10px 12px;
                        color: var(--color-text);
                        font-size: 13px;
                        font-family: var(--font-ui);
                    " />
                </div>

                <div style="display: flex; flex-direction: column; gap: 6px;">
                    <label style="
                        font-size: 11px;
                        font-weight: 600;
                        color: var(--color-text-muted);
                        text-transform: uppercase;
                    ">
                        Timp
                    </label>
                    <input type="time" id="edit-panel-time" value="${escapeHtml(eventData.execution_time || '')}" style="
                        background-color: rgba(255,255,255,0.04);
                        border: 1px solid rgba(255,255,255,0.08);
                        border-radius: 6px;
                        padding: 10px 12px;
                        color: var(--color-text);
                        font-size: 13px;
                        font-family: var(--font-ui);
                    " />
                </div>
                
                <div style="display: flex; flex-direction: column; gap: 6px;">
                    <label style="
                        font-size: 11px;
                        font-weight: 600;
                        color: var(--color-text-muted);
                        text-transform: uppercase;
                    ">
                        Durată (minute)
                    </label>
                    <input type="number" id="edit-panel-duration" value="${eventData.duration_minutes || ''}" style="
                        background-color: rgba(255,255,255,0.04);
                        border: 1px solid rgba(255,255,255,0.08);
                        border-radius: 6px;
                        padding: 10px 12px;
                        color: var(--color-text);
                        font-size: 13px;
                        font-family: var(--font-ui);
                    " />
                </div>
                
                <div style="display: flex; flex-direction: column; gap: 6px;">
                    <label style="
                        font-size: 11px;
                        font-weight: 600;
                        color: var(--color-text-muted);
                        text-transform: uppercase;
                    ">
                        Stare
                    </label>
                    <select id="edit-panel-status" class="panel-input" style="
                        background-color: rgba(255,255,255,0.04);
                        border: 1px solid rgba(255,255,255,0.08);
                        border-radius: 6px;
                        padding: 10px 12px;
                        color: var(--color-text);
                        font-size: 13px;
                        font-family: var(--font-ui);
                    ">
                        <option value="in_asteptare" ${taskStatus==='in_asteptare'?'selected':''}>În așteptare</option>
                        <option value="in_curs" ${taskStatus==='in_curs'?'selected':''}>În curs</option>
                        <option value="executat" ${taskStatus==='executat'?'selected':''}>Executat</option>
                        <option value="inghetat" ${taskStatus==='inghetat'?'selected':''}>Înghețat</option>
                        <option value="replanificare" ${taskStatus==='replanificare'?'selected':''}>Replanificare</option>
                        <option value="esuat" ${taskStatus==='esuat'?'selected':''}>Eșuat</option>
                    </select>
                </div>
            </div>
            
            <div style="display: flex; flex-direction: column; gap: 6px; margin-top: 16px;">
                <label style="font-size:11px;font-weight:600;color:var(--color-text-muted);text-transform:uppercase;">
                    Descriere
                </label>
                <textarea id="edit-panel-description" rows="3" placeholder="Notițe, detalii..." style="
                    background-color: rgba(255,255,255,0.04);
                    border: 1px solid rgba(255,255,255,0.08);
                    border-radius: 6px;
                    padding: 10px 12px;
                    color: var(--color-text);
                    font-size: 13px;
                    font-family: var(--font-ui);
                    resize: vertical;
                    width: 100%;
                    box-sizing: border-box;
                ">${escapeHtml(eventData.description || '')}</textarea>
            </div>

            <div id="panel-buttons-container" style="
                display: flex;
                flex-direction: column;
                gap: 10px;
                margin-top: 20px;
            ">
                <button class="btn-teal" id="panel-save-trigger" style="width: 100%;">
                    Salvează modificările
                </button>
                <button class="btn-secondary" id="panel-cancel-edit" style="width: 100%;">
                    Anulează
                </button>
            </div>
        `;
    } else {
        panelHTML += `
            <h2 class="panel-title">${escapeHtml(eventData.title)}</h2>
            
            <div class="panel-row" style="margin-bottom: 16px;">
                <span style="
                    width: 8px;
                    height: 8px;
                    border-radius: 50%;
                    background-color: ${eventData.categoryColor};
                    flex-shrink: 0;
                "></span>
                <span style="
                    font-size: 12px;
                    color: var(--color-text-muted);
                ">
                    ${escapeHtml(eventData.category)}
                </span>
            </div>
            
            <div style="
                font-size: 13px;
                color: var(--color-text);
                line-height: 1.6;
                margin-bottom: 12px;
            ">
                <p style="margin: 0 0 4px 0;">
                    <strong>Data:</strong> ${escapeHtml(eventData.execution_date || '—')}
                </p>
                <p style="margin: 0 0 4px 0;">
                    <strong>Timp:</strong> ${escapeHtml(eventData.execution_time || '—')}
                </p>
                <p style="margin: 0;">
                    <strong>Durată:</strong> ${formatDurationMinutes(eventData.duration_minutes)}
                </p>
            </div>
            
            <div style="margin-bottom: 16px;">
                ${statusBadge}
            </div>
            
            <hr class="panel-separator" style="
                border: none;
                border-top: 1px solid rgba(255,255,255,0.08);
                margin: 24px 0;
            " />
            
            <div id="panel-buttons-container" style="
                display: flex;
                flex-direction: column;
                gap: 10px;
            ">
                ${eventData.goal_id ? `<button class="btn-teal" id="panel-open-goal" data-goal-id="${eventData.goal_id}" style="width: 100%;">Deschide scopul</button>` : ''}
                <button class="btn-secondary" id="panel-edit-trigger" style="width: 100%;">
                    Editează datele
                </button>
                <button class="btn-destructive" id="panel-delete-trigger" style="width: 100%;">
                    Șterge
                </button>
            </div>
        `;
    }
    
    panel.innerHTML = panelHTML;
    panel.classList.add('open');
    
    const closeBtn = document.getElementById('panel-close-x');
    if (closeBtn) {
        closeBtn.addEventListener('click', function() {
            panel.classList.remove('open');
            panelEditModeActive = false;
        });
    }
    
    if (panelEditModeActive) {
        const saveBtn = document.getElementById('panel-save-trigger');
        const cancelBtn = document.getElementById('panel-cancel-edit');
        
        if (saveBtn) {
            saveBtn.addEventListener('click', function() {
                handlePanelSaveEdit(eventData);
            });
        }
        
        if (cancelBtn) {
            cancelBtn.addEventListener('click', function() {
                panelEditModeActive = false;
                renderPanelContent(eventData, panel);
            });
        }
    } else {
        const editBtn = document.getElementById('panel-edit-trigger');
        const deleteBtn = document.getElementById('panel-delete-trigger');
        const openGoalBtn = document.getElementById('panel-open-goal');

        if (openGoalBtn) {
            openGoalBtn.addEventListener('click', function() {
                const goalId = parseInt(this.dataset.goalId);
                currentGoalDetailId = goalId;
                switchTab('planificare');
            });
        }

        if (editBtn) {
            editBtn.addEventListener('click', function() {
                panelEditModeActive = true;
                renderPanelContent(eventData, panel);
            });
        }

        if (deleteBtn) {
            deleteBtn.addEventListener('click', function() {
                showDeleteConfirmation(eventData);
            });
        }
    }
}

function showDeleteConfirmation(eventData) {
    const panel = document.getElementById('calendar-detail-panel');
    if (!panel) return;
    
    const buttonContainer = document.getElementById('panel-buttons-container');
    if (!buttonContainer) return;
    
    const confirmHTML = `
        <div class="confirm-box" style="
            background: rgba(239, 68, 68, 0.08);
            border: 1px solid rgba(239, 68, 68, 0.2);
            padding: 16px;
            border-radius: 8px;
            margin-top: 12px;
        ">
            <p style="
                font-size: 12px;
                color: var(--color-text);
                margin-bottom: 16px;
                line-height: 1.5;
            ">
                Ești sigur? Această acțiune nu poate fi anulată.
            </p>
            <div style="
                display: flex;
                gap: 10px;
                flex-direction: column;
            ">
                <button class="btn-destructive" id="panel-delete-confirm" style="width: 100%;">
                    Șterge definitiv
                </button>
                <button class="btn-secondary" id="panel-delete-cancel" style="width: 100%;">
                    Anulează
                </button>
            </div>
        </div>
    `;
    
    buttonContainer.innerHTML = confirmHTML;
    
    const confirmBtn = document.getElementById('panel-delete-confirm');
    const cancelBtn = document.getElementById('panel-delete-cancel');
    
    if (confirmBtn) {
        confirmBtn.addEventListener('click', function() {
            handlePanelDelete(eventData);
        });
    }
    
    if (cancelBtn) {
        cancelBtn.addEventListener('click', function() {
            renderPanelContent(eventData, panel);
        });
    }
}

async function handlePanelSaveEdit(eventData) {
    const titleInput    = document.getElementById('edit-panel-title');
    const timeInput     = document.getElementById('edit-panel-time');
    const durationInput = document.getElementById('edit-panel-duration');
    const dateInput     = document.getElementById('edit-panel-date');
    const statusSelect  = document.getElementById('edit-panel-status');

    if (!titleInput || !dateInput || !timeInput || !durationInput || !statusSelect) return;

    const saveBtn = document.getElementById('panel-save-trigger');
    if (saveBtn) { saveBtn.disabled = true; saveBtn.textContent = 'Se salvează...'; }

    const descriptionInput = document.getElementById('edit-panel-description');
    const res = await authFetch(`/api/tasks/${panelCurrentTaskId}`, {
        method: 'PUT',
        body: JSON.stringify({
            title:            titleInput.value.trim() || eventData.title,
            execution_date:   dateInput.value || null,
            execution_time:   timeInput.value || null,
            duration_minutes: parseInt(durationInput.value) || null,
            status:           statusSelect.value,
            description:      descriptionInput ? (descriptionInput.value.trim() || null) : undefined
        })
    });

    if (!res) { if (saveBtn) { saveBtn.disabled = false; saveBtn.textContent = 'Salvează modificările'; } return; }
    const data = await res.json();
    if (!data.success) { if (saveBtn) { saveBtn.disabled = false; saveBtn.textContent = 'Salvează modificările'; } return; }

    panelEditModeActive = false;
    await renderCalendar();
    // redeschide panoul cu datele actualizate; daca task-ul a fost mutat in afara intervalului
    // afisat (alta zi/saptamana) nu mai e in cache -> inchidem panoul in loc sa-l lasam pe editare veche
    const updated = calendarTasksCache.find(t => t.id === panelCurrentTaskId);
    const panel = document.getElementById('calendar-detail-panel');
    if (updated) {
        if (panel) renderPanelContent(updated, panel);
    } else {
        if (panel) panel.classList.remove('open');
        panelCurrentTaskId = null;
    }
}

async function handlePanelDelete(eventData) {
    const confirmBtn = document.getElementById('panel-delete-confirm');
    if (confirmBtn) { confirmBtn.disabled = true; confirmBtn.textContent = 'Se șterge...'; }

    const res = await authFetch(`/api/tasks/${panelCurrentTaskId}`, { method: 'DELETE' });
    if (!res) { if (confirmBtn) { confirmBtn.disabled = false; confirmBtn.textContent = 'Șterge definitiv'; } return; }

    const panel = document.getElementById('calendar-detail-panel');
    if (panel) panel.classList.remove('open');

    panelEditModeActive = false;
    panelCurrentTaskId = null;

    renderCalendar();
}


