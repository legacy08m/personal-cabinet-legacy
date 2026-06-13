// tab-ul executare: task-urile zilei cu progres si status

let executareDate = new Date();

async function renderExecutare() {
    updateHeader('Executare Zilnică', '');
    DOM.contentBody.innerHTML = '<p style="color:var(--color-text-muted);text-align:center;padding:40px;">Se încarcă...</p>';

    const dateStr = formatDateToISO(executareDate);
    const isToday = dateStr === formatDateToISO(new Date());

    const [resDate, resAll] = await Promise.all([
        authFetch(`/api/tasks?date=${dateStr}`),
        authFetch('/api/tasks')
    ]);
    if (!resDate || !resAll || AppState.currentTab !== 'executare') return;
    const dateTasks = (await resDate.json()).data || [];
    const allTasks  = (await resAll.json()).data || [];
    // task-urile fara data se arata mereu
    const floatingTasks = allTasks.filter(t => !t.execution_date);
    // combina listele fara duplicate
    const seen = new Set(dateTasks.map(t => t.id));
    const tasks = [...dateTasks, ...floatingTasks.filter(t => !seen.has(t.id))]
        .sort((a, b) => {
            if (a.execution_time && b.execution_time) return a.execution_time.localeCompare(b.execution_time);
            if (a.execution_time) return -1;
            if (b.execution_time) return 1;
            return (a.priority_order || 0) - (b.priority_order || 0);
        });

    const completedCount = tasks.filter(t => t.status === 'executat').length;
    const pct = tasks.length > 0 ? Math.round((completedCount / tasks.length) * 100) : 0;

    const monthNames = ['Ianuarie','Februarie','Martie','Aprilie','Mai','Iunie','Iulie','August','Septembrie','Octombrie','Noiembrie','Decembrie'];
    const dayNames   = ['Duminică','Luni','Marți','Miercuri','Joi','Vineri','Sâmbătă'];
    const dateLabel  = `${dayNames[executareDate.getDay()]}, ${executareDate.getDate()} ${monthNames[executareDate.getMonth()]} ${executareDate.getFullYear()}`;

    const html = `
        <!-- Date nav -->
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:var(--spacing-lg);">
            <button id="exec-prev" style="background:transparent;border:1px solid var(--color-border);color:var(--color-text);padding:8px 14px;border-radius:8px;cursor:pointer;font-size:14px;">←</button>
            <div style="text-align:center;">
                <p style="margin:0;font-size:15px;font-weight:600;color:var(--color-text);">${dateLabel}</p>
                ${isToday ? '<p style="margin:2px 0 0 0;font-size:12px;color:#5C8A7A;font-weight:600;">Azi</p>' : ''}
            </div>
            <div style="display:flex;gap:8px;">
                ${!isToday ? `<button id="exec-today" style="background:transparent;border:1px solid var(--color-border);color:var(--color-text-muted);padding:8px 14px;border-radius:8px;cursor:pointer;font-size:13px;">Azi</button>` : ''}
                <button id="exec-next" style="background:transparent;border:1px solid var(--color-border);color:var(--color-text);padding:8px 14px;border-radius:8px;cursor:pointer;font-size:14px;">→</button>
            </div>
        </div>

        <!-- Progress -->
        <div style="background:var(--color-surface);border:1px solid var(--color-border);border-radius:var(--radius-lg);padding:var(--spacing-lg);margin-bottom:var(--spacing-lg);">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
                <div>
                    <p style="margin:0 0 3px 0;font-size:13px;font-weight:600;color:var(--color-text);">${pct === 100 ? 'Ziua completă!' : pct > 50 ? 'Ești pe drumul cel bun!' : 'Hai să începem!'}</p>
                    <p style="margin:0;font-size:12px;color:var(--color-text-muted);">${completedCount}/${tasks.length} task-uri executate</p>
                </div>
                <span style="font-size:22px;font-weight:700;color:var(--color-primary);">${pct}%</span>
            </div>
            <div style="height:6px;background:var(--color-surface-2);border-radius:3px;overflow:hidden;">
                <div style="width:${pct}%;height:100%;background:linear-gradient(90deg,#5C8A7A,#6ba087);border-radius:3px;transition:width 0.3s;"></div>
            </div>
        </div>

        <!-- Task list -->
        <div style="background:var(--color-surface);border:1px solid var(--color-border);border-radius:var(--radius-lg);overflow:hidden;margin-bottom:var(--spacing-lg);">
            <div style="display:flex;justify-content:space-between;align-items:center;padding:var(--spacing-md);border-bottom:1px solid var(--color-border);">
                <p style="margin:0;font-size:13px;font-weight:600;color:var(--color-text);">Task-uri (${tasks.length})</p>
                <button id="exec-add-task" style="background:#5C8A7A;color:white;border:none;padding:6px 14px;border-radius:6px;cursor:pointer;font-size:13px;font-weight:600;">+ Task nou</button>
            </div>
            ${tasks.length === 0 ? `
                <div style="padding:40px;text-align:center;color:var(--color-text-muted);">
                    <p style="margin:0 0 6px 0;font-size:15px;">Niciun task pentru această zi.</p>
                    <p style="margin:0;font-size:13px;">Apasă "+ Task nou" pentru a adăuga.</p>
                </div>
            ` : tasks.map((task, idx) => {
                const ts = getTaskStatusColor(task.status);

                // culoarea vine din scopul parinte daca task-ul e legat de un scop
                const catColor = task.goal_id
                    ? getCategoryColor(task.goal_category || task.category || '')
                    : (task.category_color || getCategoryColor(task.category || ''));

                // prioritatea vine din scop daca e legat de unul, altfel din camp propriu
                const impLabels = {urgent_important:'Urgent + Important', urgent:'Urgent', important:'Important', optional:'Opțional'};
                const impColors = {urgent_important:'#EF4444', urgent:'#F59E0B', important:'#10B981', optional:'#9CA3AF'};
                const imp = task.goal_importance || task.importance;
                const impBadge = imp && impLabels[imp]
                    ? `<span style="font-size:10px;font-weight:600;color:${impColors[imp]};white-space:nowrap;">${impLabels[imp]}</span>`
                    : '';

                const timeStr = task.execution_time ? task.execution_time.slice(0,5) : '';
                const durStr  = task.duration_minutes ? formatDurationMinutes(task.duration_minutes) : '';
                const isFloat = !task.execution_date;
                return `
                    <div style="display:flex;align-items:center;gap:10px;padding:12px var(--spacing-md);border-bottom:${idx < tasks.length-1 ? '1px solid var(--color-border)' : 'none'};background:${task.status==='executat'?'rgba(16,185,129,0.04)':'transparent'};">
                        <select class="exec-task-status" data-task-id="${task.id}" style="background:${ts.bg};color:${ts.text};border:1px solid ${ts.text}40;border-radius:5px;padding:4px 6px;font-size:11px;font-weight:600;cursor:pointer;outline:none;flex-shrink:0;">
                            ${['in_asteptare','in_curs','executat','inghetat','replanificare','esuat'].map(s => {
                                const sl = {in_asteptare:'Așteptare',in_curs:'În curs',executat:'Executat',inghetat:'Înghețat',replanificare:'Replanif.',esuat:'Eșuat'};
                                return `<option value="${s}" ${task.status===s?'selected':''} style="background:var(--color-surface);color:var(--color-text);">${sl[s]}</option>`;
                            }).join('')}
                        </select>
                        ${timeStr ? `<span style="font-size:12px;color:var(--color-text-muted);white-space:nowrap;min-width:38px;">${timeStr}</span>` : ''}
                        <span style="flex:1;font-size:13px;font-weight:500;color:${task.status==='executat'?'var(--color-text-muted)':'var(--color-text)'};${task.status==='executat'?'text-decoration:line-through;':''}">${escapeHtml(task.title)}</span>
                        ${impBadge}
                        <div style="width:8px;height:8px;border-radius:50%;background:${catColor};flex-shrink:0;"></div>
                        ${durStr ? `<span style="font-size:11px;color:var(--color-text-muted);white-space:nowrap;">${durStr}</span>` : ''}
                        ${isFloat ? `<span style="font-size:10px;color:var(--color-text-muted);border:1px solid var(--color-border);padding:1px 5px;border-radius:3px;white-space:nowrap;">zilnic</span>` : ''}
                        <button class="exec-edit-btn" data-task-id="${task.id}" title="Editează" style="background:transparent;border:none;color:var(--color-text-muted);cursor:pointer;font-size:13px;padding:2px 4px;flex-shrink:0;">✎</button>
                        <button class="exec-delete-btn" data-task-id="${task.id}" title="Șterge" style="background:transparent;border:none;color:#EF4444;cursor:pointer;font-size:13px;padding:2px 4px;flex-shrink:0;">✕</button>
                    </div>
                `;
            }).join('')}
        </div>
    `;

    DOM.contentBody.innerHTML = html;

    document.getElementById('exec-prev').addEventListener('click', () => {
        executareDate.setDate(executareDate.getDate() - 1);
        renderExecutare();
    });
    document.getElementById('exec-next').addEventListener('click', () => {
        executareDate.setDate(executareDate.getDate() + 1);
        renderExecutare();
    });
    const todayBtn = document.getElementById('exec-today');
    if (todayBtn) todayBtn.addEventListener('click', () => { executareDate = new Date(); renderExecutare(); });

    document.getElementById('exec-add-task').addEventListener('click', () => openExecutareTaskModal(dateStr));

    document.querySelectorAll('.exec-task-status').forEach(sel => {
        sel.addEventListener('change', async function() {
            const res = await authFetch(`/api/tasks/${this.dataset.taskId}`, {
                method: 'PUT',
                body: JSON.stringify({ status: this.value })
            });
            if (res) renderExecutare();
        });
    });

    document.querySelectorAll('.exec-edit-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            const task = tasks.find(t => t.id === parseInt(this.dataset.taskId));
            if (task) openExecutareEditTaskModal(task);
        });
    });

    // primul click cere confirmare, al doilea sterge
    document.querySelectorAll('.exec-delete-btn').forEach(btn => {
        btn.addEventListener('click', async function() {
            if (this.dataset.confirm !== 'yes') {
                this.dataset.confirm = 'yes';
                this.textContent = '?';
                this.style.color = '#EF4444';
                this.style.fontWeight = '700';
                // daca nu confirma in 3 secunde, resetam butonul
                setTimeout(() => {
                    if (this.dataset.confirm === 'yes') {
                        this.dataset.confirm = '';
                        this.textContent = '✕';
                        this.style.fontWeight = 'normal';
                    }
                }, 3000);
                return;
            }
            const res = await authFetch(`/api/tasks/${this.dataset.taskId}`, { method: 'DELETE' });
            if (res) renderExecutare();
        });
    });
}

// modal pentru adaugarea rapida a unui task
function openExecutareTaskModal(dateStr) {
    if (document.getElementById('exec-task-overlay')) return;
    const overlay = document.createElement('div');
    overlay.id = 'exec-task-overlay';
    overlay.className = 'modal-overlay';
    overlay.innerHTML = `
        <div style="background:var(--color-surface);border:1px solid var(--color-border);border-radius:16px;padding:32px;width:100%;max-width:460px;">
            <h2 style="margin:0 0 24px 0;font-size:18px;font-weight:700;color:var(--color-text);">Task nou</h2>
            <div id="exec-task-error" style="display:none;background:rgba(239,68,68,0.1);border:1px solid rgba(239,68,68,0.3);color:#EF4444;border-radius:8px;padding:10px 14px;font-size:13px;margin-bottom:16px;"></div>
            <div style="margin-bottom:16px;">
                <label style="${labelStyle}">Titlu *</label>
                <input id="et-title" type="text" placeholder="Ce trebuie făcut?" style="${inputStyle}">
            </div>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:16px;">
                <div>
                    <label style="${labelStyle}">Dată</label>
                    <input id="et-date" type="date" value="${dateStr}" style="${inputStyle}color-scheme:dark;">
                </div>
                <div>
                    <label style="${labelStyle}">Oră (opțional)</label>
                    <input id="et-time" type="time" style="${inputStyle}color-scheme:dark;">
                </div>
            </div>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:16px;">
                <div>
                    <label style="${labelStyle}">Categorie</label>
                    <select id="et-category" style="${inputStyle}">
                        <option value="Personal">Personal</option>
                        <option value="Job">Job</option>
                        <option value="Universitate">Universitate</option>
                        <option value="Sănătate">Sănătate</option>
                    </select>
                </div>
                <div>
                    <label style="${labelStyle}">Prioritate</label>
                    <select id="et-importance" style="${inputStyle}">
                        <option value="">— Nicio prioritate —</option>
                        <option value="urgent_important">Urgent + Important</option>
                        <option value="urgent">Urgent</option>
                        <option value="important">Important</option>
                        <option value="optional">Opțional</option>
                    </select>
                </div>
            </div>
            <div style="margin-bottom:16px;">
                <label style="${labelStyle}">Timp estimat (minute, opțional)</label>
                <input id="et-duration" type="number" min="1" placeholder="Ex: 30" style="${inputStyle}">
            </div>
            <div style="margin-bottom:24px;">
                <label style="${labelStyle}">Descriere (opțional)</label>
                <textarea id="et-description" rows="3" placeholder="Notițe, detalii..." style="${inputStyle}resize:vertical;"></textarea>
            </div>
            <div style="display:flex;gap:12px;justify-content:flex-end;">
                <button id="et-cancel" style="background:transparent;border:1px solid var(--color-border);color:var(--color-text);padding:10px 20px;border-radius:8px;cursor:pointer;font-size:14px;">Anulează</button>
                <button id="et-save" style="background:#5C8A7A;color:white;border:none;padding:10px 24px;border-radius:8px;cursor:pointer;font-size:14px;font-weight:600;">Salvează</button>
            </div>
        </div>
    `;
    document.body.appendChild(overlay);
    const close = () => overlay.remove();
    overlay.addEventListener('click', e => { if (e.target === overlay) close(); });
    document.getElementById('et-cancel').addEventListener('click', close);
    document.getElementById('et-save').addEventListener('click', async function() {
        const title = document.getElementById('et-title').value.trim();
        const errEl = document.getElementById('exec-task-error');
        if (!title) { errEl.textContent = 'Titlul este obligatoriu.'; errEl.style.display = 'block'; return; }
        errEl.style.display = 'none';
        this.disabled = true; this.textContent = 'Se salvează...';
        const category = document.getElementById('et-category').value || 'Personal';
        const res = await authFetch('/api/tasks', {
            method: 'POST',
            body: JSON.stringify({
                title,
                category,
                category_color:   getCategoryColor(category),
                execution_date:   document.getElementById('et-date').value || null,
                execution_time:   document.getElementById('et-time').value || null,
                duration_minutes: parseInt(document.getElementById('et-duration').value) || null,
                importance:       document.getElementById('et-importance').value || null,
                description:      document.getElementById('et-description').value.trim() || null,
                status: 'in_asteptare'
            })
        });
        this.disabled = false; this.textContent = 'Salvează';
        if (!res) return;
        const data = await res.json();
        if (!data.success) { errEl.textContent = data.message || 'Eroare.'; errEl.style.display = 'block'; return; }
        close();
        renderExecutare();
    });
}

// modal pentru editarea unui task existent (din tab-ul Executare)
// nume distinct fata de openEditTaskModal(goalId, task) din planificare.js,
// altfel cele doua functii globale s-ar suprascrie (executare.js se incarca dupa)
function openExecutareEditTaskModal(task) {
    if (document.getElementById('exec-edit-overlay')) return;
    const overlay = document.createElement('div');
    overlay.id = 'exec-edit-overlay';
    overlay.className = 'modal-overlay';
    overlay.innerHTML = `
        <div style="background:var(--color-surface);border:1px solid var(--color-border);border-radius:16px;padding:32px;width:100%;max-width:460px;">
            <h2 style="margin:0 0 24px 0;font-size:18px;font-weight:700;color:var(--color-text);">Editează task</h2>
            <div id="exec-edit-error" style="display:none;background:rgba(239,68,68,0.1);border:1px solid rgba(239,68,68,0.3);color:#EF4444;border-radius:8px;padding:10px 14px;font-size:13px;margin-bottom:16px;"></div>
            <div style="margin-bottom:16px;">
                <label style="${labelStyle}">Titlu *</label>
                <input id="ee-title" type="text" value="${escapeHtml(task.title)}" style="${inputStyle}">
            </div>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:16px;">
                <div>
                    <label style="${labelStyle}">Dată</label>
                    <input id="ee-date" type="date" value="${task.execution_date || ''}" style="${inputStyle}color-scheme:dark;">
                </div>
                <div>
                    <label style="${labelStyle}">Oră</label>
                    <input id="ee-time" type="time" value="${task.execution_time || ''}" style="${inputStyle}color-scheme:dark;">
                </div>
            </div>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:16px;">
                <div>
                    <label style="${labelStyle}">Categorie</label>
                    <select id="ee-category" style="${inputStyle}">
                        <option value="Personal" ${(task.category||'Personal') === 'Personal' ? 'selected' : ''}>Personal</option>
                        <option value="Job" ${task.category === 'Job' ? 'selected' : ''}>Job</option>
                        <option value="Universitate" ${task.category === 'Universitate' ? 'selected' : ''}>Universitate</option>
                        <option value="Sănătate" ${task.category === 'Sănătate' ? 'selected' : ''}>Sănătate</option>
                    </select>
                </div>
                <div>
                    <label style="${labelStyle}">Prioritate</label>
                    <select id="ee-importance" style="${inputStyle}">
                        <option value="" ${!task.importance ? 'selected' : ''}>— Nicio prioritate —</option>
                        <option value="urgent_important" ${task.importance === 'urgent_important' ? 'selected' : ''}>Urgent + Important</option>
                        <option value="urgent" ${task.importance === 'urgent' ? 'selected' : ''}>Urgent</option>
                        <option value="important" ${task.importance === 'important' ? 'selected' : ''}>Important</option>
                        <option value="optional" ${task.importance === 'optional' ? 'selected' : ''}>Opțional</option>
                    </select>
                </div>
            </div>
            <div style="margin-bottom:16px;">
                <label style="${labelStyle}">Timp estimat (minute)</label>
                <input id="ee-duration" type="number" min="1" value="${task.duration_minutes || ''}" style="${inputStyle}">
            </div>
            <div style="margin-bottom:24px;">
                <label style="${labelStyle}">Descriere (opțional)</label>
                <textarea id="ee-description" rows="3" placeholder="Notițe, detalii..." style="${inputStyle}resize:vertical;">${escapeHtml(task.description || '')}</textarea>
            </div>
            <div style="display:flex;gap:12px;justify-content:flex-end;">
                <button id="ee-cancel" style="background:transparent;border:1px solid var(--color-border);color:var(--color-text);padding:10px 20px;border-radius:8px;cursor:pointer;font-size:14px;">Anulează</button>
                <button id="ee-save" style="background:#5C8A7A;color:white;border:none;padding:10px 24px;border-radius:8px;cursor:pointer;font-size:14px;font-weight:600;">Salvează</button>
            </div>
        </div>
    `;
    document.body.appendChild(overlay);
    const close = () => overlay.remove();
    overlay.addEventListener('click', e => { if (e.target === overlay) close(); });
    document.getElementById('ee-cancel').addEventListener('click', close);
    document.getElementById('ee-save').addEventListener('click', async function() {
        const title = document.getElementById('ee-title').value.trim();
        const errEl = document.getElementById('exec-edit-error');
        if (!title) { errEl.textContent = 'Titlul este obligatoriu.'; errEl.style.display = 'block'; return; }
        errEl.style.display = 'none';
        this.disabled = true; this.textContent = 'Se salvează...';
        const category = document.getElementById('ee-category').value || 'Personal';
        const res = await authFetch(`/api/tasks/${task.id}`, {
            method: 'PUT',
            body: JSON.stringify({
                title,
                category,
                category_color:   getCategoryColor(category),
                execution_date:   document.getElementById('ee-date').value || null,
                execution_time:   document.getElementById('ee-time').value || null,
                duration_minutes: parseInt(document.getElementById('ee-duration').value) || null,
                importance:       document.getElementById('ee-importance').value || null,
                description:      document.getElementById('ee-description').value.trim() || null
            })
        });
        this.disabled = false; this.textContent = 'Salvează';
        if (!res) return;
        const data = await res.json();
        if (!data.success) { errEl.textContent = data.message || 'Eroare.'; errEl.style.display = 'block'; return; }
        close();
        renderExecutare();
    });
}

