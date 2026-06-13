// todo: ar prinde bine filtrare dupa categorie sau status
// scopul deschis in vizualizarea detaliata (null = lista de scopuri)
let currentGoalDetailId = null;

async function renderPlanificare() {
    if (currentGoalDetailId !== null) {
        return renderGoalDetails(currentGoalDetailId);
    }

    updateHeader('Planificare', '');
    DOM.contentBody.innerHTML = '<p style="color: var(--color-text-muted); text-align: center; padding: 40px;">Se încarcă...</p>';

    const res = await authFetch('/api/goals');
    if (!res || AppState.currentTab !== 'planificare') return;
    const data = await res.json();
    if (!data.success) {
        DOM.contentBody.innerHTML = '<p style="color: var(--color-error); text-align: center; padding: 40px;">Eroare la încărcarea scopurilor.</p>';
        return;
    }
    const goals = data.data;

    const addBtn = `
        <div style="display: flex; justify-content: flex-end; margin-bottom: var(--spacing-lg);">
            <button id="btn-add-goal" style="
                background-color: #5C8A7A; color: white; border: none;
                padding: 10px 20px; border-radius: 8px; cursor: pointer;
                font-weight: 600; font-size: 14px; transition: background 0.2s;
            ">+ Scop nou</button>
        </div>
    `;

    if (goals.length === 0) {
        DOM.contentBody.innerHTML = addBtn + `
            <div style="text-align: center; padding: 60px 20px; color: var(--color-text-muted);">
                <p style="font-size: 16px; margin-bottom: 8px;">Nu ai niciun scop creat încă.</p>
                <p style="font-size: 14px;">Apasă "+ Scop nou" pentru a adăuga primul scop.</p>
            </div>
        `;
        document.getElementById('btn-add-goal').addEventListener('click', openCreateGoalModal);
        return;
    }

    const statusColors = {
        'in_curs':       { bg: '#F59E0B20', text: '#F59E0B', label: 'În curs' },
        'executat':      { bg: '#10B98120', text: '#10B981', label: 'Executat' },
        'inghetat':      { bg: '#38BDF820', text: '#38BDF8', label: 'Înghețat' },
        'esuat':         { bg: '#EF444420', text: '#EF4444', label: 'Eșuat' },
        'replanificare': { bg: '#A78BFA20', text: '#A78BFA', label: 'Replanificare' },
        'in_asteptare':  { bg: '#9CA3AF20', text: '#9CA3AF', label: 'În așteptare' }
    };

    const buildGoalCard = goal => {
        const taskCount = goal.total_tasks || 0;
        const completedCount = goal.completed_tasks || 0;
        const progress = taskCount > 0 ? Math.round((completedCount / taskCount) * 100) : 0;
        const catColor = getCategoryColor(goal.category);
        const statusColor = statusColors[goal.status] || statusColors['in_curs'];
        const countdown = goal.end_date ? formatCountdownToDeadline(goal.end_date) : null;
        const isOverdue = countdown && countdown.includes('Dep\u0103\u015fit');
        const impColor = getImportanceColor(goal.importance);
        let motivatie = '';
        try {
            const wArr = JSON.parse(goal.why_chain);
            motivatie = Array.isArray(wArr) ? (wArr.find(w => w) || '') : (goal.why_chain || '');
        } catch(e) { motivatie = goal.why_chain || goal.description || ''; }
        return `
            <div class="goal-card" data-goal-id="${goal.id}" style="cursor:pointer;transition:transform 0.2s,box-shadow 0.2s;position:relative;">
                <div class="goal-card-actions" style="position:absolute;top:var(--spacing-md);right:var(--spacing-md);display:flex;gap:6px;opacity:0;transition:opacity 0.2s;z-index:2;">
                    <button class="btn-edit-goal" data-goal-id="${goal.id}" title="Editeaz\u0103" style="background:var(--color-surface-2);border:1px solid var(--color-border);color:var(--color-text-muted);width:28px;height:28px;border-radius:6px;cursor:pointer;font-size:13px;display:flex;align-items:center;justify-content:center;">\u270E</button>
                    <button class="btn-delete-goal" data-goal-id="${goal.id}" title="\u015Eterge" style="background:var(--color-surface-2);border:1px solid var(--color-border);color:#EF4444;width:28px;height:28px;border-radius:6px;cursor:pointer;font-size:13px;display:flex;align-items:center;justify-content:center;">\u2715</button>
                </div>
                <div style="display:flex;justify-content:space-between;align-items:start;margin-bottom:var(--spacing-md);padding-right:72px;">
                    <h3 class="card-title" style="margin:0;flex:1;">${escapeHtml(goal.title)}</h3>
                    <div style="display:flex;gap:6px;flex-shrink:0;margin-left:8px;">
                        ${impColor ? `<span style="background-color:${impColor.bg};color:${impColor.text};padding:4px 8px;border-radius:4px;font-size:12px;font-weight:600;white-space:nowrap;">${impColor.label}</span>` : ''}
                        <span style="background-color:${catColor}20;color:${catColor};padding:4px 8px;border-radius:4px;font-size:12px;font-weight:600;white-space:nowrap;">${escapeHtml(goal.category)}</span>
                    </div>
                </div>
                ${motivatie ? `<p style="margin:0 0 12px 0;font-size:13px;color:var(--color-text-muted);line-height:1.5;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;">${escapeHtml(motivatie)}</p>` : ''}
                <div style="margin-bottom:var(--spacing-md);">
                    <div style="background-color:var(--color-border);height:6px;border-radius:3px;overflow:hidden;margin-bottom:6px;">
                        <div style="background-color:#5C8A7A;height:100%;width:${progress}%;transition:width 0.3s;"></div>
                    </div>
                    <p style="margin:0;font-size:12px;color:var(--color-text-muted);">${completedCount}/${taskCount} tasks \u00b7 ${progress}%</p>
                </div>
                <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
                    <span style="background-color:${statusColor.bg};color:${statusColor.text};padding:4px 8px;border-radius:4px;font-size:12px;font-weight:600;">${statusColor.label}</span>
                    ${countdown ? `<span style="background-color:${isOverdue?'#EF444420':'var(--color-surface-2)'};color:${isOverdue?'#EF4444':'var(--color-text-muted)'};border:1px solid ${isOverdue?'#EF444440':'var(--color-border)'};padding:4px 8px;border-radius:4px;font-size:12px;font-weight:600;">${isOverdue?countdown:'\u23f1 '+countdown}</span>` : ''}
                </div>
            </div>
        `;
    };

    const buildGoalSection = (sectionId, label, sectionGoals, open) => {
        if (sectionGoals.length === 0) return '';
        return `
            <div style="margin-bottom:32px;">
                <div class="goals-section-header" data-target="${sectionId}" style="
                    display:flex;align-items:center;gap:10px;cursor:pointer;
                    padding:10px 0;border-bottom:1px solid rgba(255,255,255,0.08);
                    margin-bottom:16px;user-select:none;">
                    <span class="section-arrow" style="font-size:11px;color:var(--color-text-muted);transition:transform 0.2s;${open ? '' : 'transform:rotate(-90deg);'}">&#9660;</span>
                    <span style="font-size:13px;font-weight:600;color:var(--color-text-muted);">${label}</span>
                    <span style="background:rgba(255,255,255,0.08);color:var(--color-text-muted);padding:2px 8px;border-radius:10px;font-size:12px;">${sectionGoals.length}</span>
                </div>
                <div id="${sectionId}" style="${open ? '' : 'display:none;'}">
                    <div class="grid">${sectionGoals.map(buildGoalCard).join('')}</div>
                </div>
            </div>
        `;
    };

    const activeGoals    = goals.filter(g => ['in_curs','in_asteptare','replanificare'].includes(g.status));
    const finalizedGoals = goals.filter(g => ['executat','inghetat','esuat'].includes(g.status));

    DOM.contentBody.innerHTML = addBtn
        + buildGoalSection('goals-active',    'În proces',  activeGoals,    true)
        + buildGoalSection('goals-finalized', 'Finalizate', finalizedGoals, false);

    document.getElementById('btn-add-goal').addEventListener('click', openCreateGoalModal);

    document.querySelectorAll('.goals-section-header').forEach(header => {
        header.addEventListener('click', function() {
            const target = document.getElementById(this.getAttribute('data-target'));
            const arrow  = this.querySelector('.section-arrow');
            const isOpen = target.style.display !== 'none';
            target.style.display = isOpen ? 'none' : '';
            arrow.style.transform = isOpen ? 'rotate(-90deg)' : '';
        });
    });

    attachGoalsListListeners();
}

function attachGoalsListListeners() {
    const goalCards = document.querySelectorAll('.goal-card');
    goalCards.forEach(card => {
        const goalId = parseInt(card.dataset.goalId);
        const actions = card.querySelector('.goal-card-actions');

        card.addEventListener('click', function(e) {
            if (e.target.closest('.goal-card-actions')) return;
            goToGoalDetails(goalId);
        });
        card.addEventListener('mouseover', function() {
            this.style.transform = 'translateY(-4px)';
            this.style.boxShadow = '0 8px 16px rgba(0,0,0,0.3)';
            if (actions) actions.style.opacity = '1';
        });
        card.addEventListener('mouseout', function() {
            this.style.transform = 'translateY(0)';
            this.style.boxShadow = '';
            if (actions) actions.style.opacity = '0';
        });
    });

    document.querySelectorAll('.btn-edit-goal').forEach(btn => {
        btn.addEventListener('click', async function(e) {
            e.stopPropagation();
            const goalId = parseInt(this.dataset.goalId);
            const res = await authFetch(`/api/goals/${goalId}`);
            if (!res) return;
            const data = await res.json();
            if (data.success) openEditGoalModal(data.data);
        });
    });

    document.querySelectorAll('.btn-delete-goal').forEach(btn => {
        btn.addEventListener('click', async function(e) {
            e.stopPropagation();
            if (!confirm('Ștergi scopul? Toate blocurile și task-urile lui vor fi șterse.')) return;
            const goalId = this.dataset.goalId;
            const res = await authFetch(`/api/goals/${goalId}`, { method: 'DELETE' });
            if (res) renderPlanificare();
        });
    });
}

const wizardData = {};
let wizardStep = 1;
const WIZARD_TOTAL = 5;

// inputStyle / labelStyle / fieldStyle sunt definite in core.js si disponibile global

function openCreateGoalModal() {
    if (document.getElementById('goal-wizard-overlay')) return;
    Object.keys(wizardData).forEach(k => delete wizardData[k]);
    wizardStep = 1;

    const overlay = document.createElement('div');
    overlay.id = 'goal-wizard-overlay';
    overlay.className = 'modal-overlay';

    overlay.innerHTML = `
        <div id="goal-wizard-card" style="background:var(--color-surface);border:1px solid var(--color-border);border-radius:16px;padding:32px;width:100%;max-width:560px;max-height:90vh;display:flex;flex-direction:column;">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:24px;">
                <h2 id="wizard-title" style="margin:0;font-size:18px;font-weight:700;color:var(--color-text);"></h2>
                <span style="font-size:13px;color:var(--color-text-muted);" id="wizard-step-label"></span>
            </div>
            <div id="wizard-steps-bar" style="display:flex;gap:6px;margin-bottom:28px;">
                ${[1,2,3,4,5].map(i => `<div class="wstep" data-step="${i}" style="flex:1;height:3px;border-radius:2px;background:var(--color-border);transition:background 0.3s;"></div>`).join('')}
            </div>
            <div id="wizard-error" style="display:none;background:rgba(239,68,68,0.1);border:1px solid rgba(239,68,68,0.3);color:#EF4444;border-radius:8px;padding:10px 14px;font-size:13px;margin-bottom:16px;"></div>
            <div id="wizard-body" style="flex:1;overflow-y:auto;padding-right:4px;"></div>
            <div style="display:flex;gap:12px;justify-content:flex-end;margin-top:24px;padding-top:16px;border-top:1px solid var(--color-border);">
                <button id="wizard-cancel" style="background:transparent;border:1px solid var(--color-border);color:var(--color-text);padding:10px 20px;border-radius:8px;cursor:pointer;font-size:14px;">Anulează</button>
                <button id="wizard-back" style="display:none;background:transparent;border:1px solid var(--color-border);color:var(--color-text);padding:10px 20px;border-radius:8px;cursor:pointer;font-size:14px;">← Înapoi</button>
                <button id="wizard-next" style="background:#5C8A7A;color:white;border:none;padding:10px 24px;border-radius:8px;cursor:pointer;font-size:14px;font-weight:600;">Continuă →</button>
            </div>
        </div>
    `;

    document.body.appendChild(overlay);
    renderWizardStep();

    document.getElementById('wizard-cancel').addEventListener('click', () => overlay.remove());
    document.getElementById('wizard-back').addEventListener('click', () => { wizardStep--; renderWizardStep(); });
    document.getElementById('wizard-next').addEventListener('click', wizardNext);
}

function renderWizardStep() {
    const titles = ['Date de bază', 'Cei 5× „De ce?"', 'Pătratul lui Descartes', 'Standard de succes', 'Resurse necesare'];
    document.getElementById('wizard-title').textContent = titles[wizardStep - 1];
    document.getElementById('wizard-step-label').textContent = `Pasul ${wizardStep} din ${WIZARD_TOTAL}`;
    document.getElementById('wizard-error').style.display = 'none';

    document.querySelectorAll('.wstep').forEach(el => {
        el.style.background = parseInt(el.dataset.step) <= wizardStep ? '#5C8A7A' : 'var(--color-border)';
    });

    document.getElementById('wizard-back').style.display = wizardStep > 1 ? 'block' : 'none';
    document.getElementById('wizard-next').textContent = wizardStep === WIZARD_TOTAL ? 'Salvează' : 'Continuă →';

    const body = document.getElementById('wizard-body');

    if (wizardStep === 1) {
        body.innerHTML = `
            <div style="${fieldStyle}">
                <label style="${labelStyle}">Titlu *</label>
                <input id="w-title" type="text" placeholder='Ex: „Termin licența cu nota 9+"' style="${inputStyle}" value="${escapeHtml(wizardData.title || '')}">
            </div>
            <div style="${fieldStyle}">
                <label style="${labelStyle}">Categorie *</label>
                <select id="w-category" style="${inputStyle}cursor:pointer;">
                    ${['Universitate','Personal','Job','Familie','Sănătate','Altele'].map(c => `<option ${wizardData.category === c ? 'selected' : ''}>${c}</option>`).join('')}
                </select>
            </div>
            <div style="${fieldStyle}">
                <label style="${labelStyle}">Importanță / Prioritate *</label>
                <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
                    ${[
                        {v:'urgent_important', l:'Urgent + Important', c:'#EF4444'},
                        {v:'urgent',           l:'Urgent',             c:'#F59E0B'},
                        {v:'important',        l:'Important',          c:'#10B981'},
                        {v:'optional',         l:'Opțional',           c:'#9CA3AF'}
                    ].map(({v,l,c}) => `
                        <button class="imp-btn" data-val="${v}" style="
                            padding:10px;border-radius:8px;cursor:pointer;font-size:13px;font-weight:600;
                            border:2px solid ${wizardData.importance === v ? c : 'var(--color-border)'};
                            background:${wizardData.importance === v ? c+'20' : 'var(--color-surface-2)'};
                            color:${wizardData.importance === v ? c : 'var(--color-text-muted)'};
                            transition:all 0.15s;
                        ">${l}</button>
                    `).join('')}
                </div>
            </div>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;">
                <div>
                    <label style="${labelStyle}">Data start</label>
                    <input id="w-start" type="date" style="${inputStyle}color-scheme:dark;" value="${wizardData.start_date || ''}">
                </div>
                <div>
                    <label style="${labelStyle}">Deadline (opțional)</label>
                    <input id="w-end" type="date" style="${inputStyle}color-scheme:dark;" value="${wizardData.end_date || ''}">
                </div>
            </div>
        `;

        const impColors = {urgent_important:'#EF4444', urgent:'#F59E0B', important:'#10B981', optional:'#9CA3AF'};
        body.querySelectorAll('.imp-btn').forEach(btn => {
            btn.addEventListener('click', function() {
                wizardData.importance = this.dataset.val;
                body.querySelectorAll('.imp-btn').forEach(b => {
                    const c = impColors[b.dataset.val];
                    const active = b.dataset.val === wizardData.importance;
                    b.style.borderColor = active ? c : 'var(--color-border)';
                    b.style.background = active ? c + '20' : 'var(--color-surface-2)';
                    b.style.color = active ? c : 'var(--color-text-muted)';
                });
            });
        });
    }

    else if (wizardStep === 2) {
        const whys = wizardData.why_chain || ['','','','',''];
        body.innerHTML = `
            <p style="margin:0 0 20px 0;font-size:13px;color:var(--color-text-muted);line-height:1.6;">
                Răspunde la fiecare întrebare pentru a descoperi motivația profundă din spatele scopului tău.
                Fiecare răspuns devine baza întrebării următoare.
            </p>
            <div id="why-chain-container">
                ${whys.map((w, i) => `
                    <div style="${fieldStyle}">
                        <label id="why-label-${i}" style="${labelStyle}color:var(--color-text);">${escapeHtml(getWhyQuestion(i, whys))}</label>
                        <textarea id="why-${i}" placeholder="scrie ceva..." style="${inputStyle}resize:vertical;min-height:64px;">${escapeHtml(w)}</textarea>
                    </div>
                `).join('')}
            </div>
        `;
        for (let i = 0; i < 4; i++) {
            document.getElementById(`why-${i}`).addEventListener('input', function() {
                for (let j = i + 1; j < 5; j++) {
                    const vals = [0,1,2,3,4].map(k => (document.getElementById(`why-${k}`) || {}).value || '');
                    document.getElementById(`why-label-${j}`).textContent = getWhyQuestion(j, vals);
                }
            });
        }
    }

    else if (wizardStep === 3) {
        const d = wizardData.decart || {};
        const questions = [
            {k:'q1', q:'Ce se va întâmpla dacă voi îndeplini scopul?'},
            {k:'q2', q:'Ce se va întâmpla dacă NU voi îndeplini scopul?'},
            {k:'q3', q:'Ce NU se va mai întâmpla dacă voi îndeplini scopul?'},
            {k:'q4', q:'Ce NU se va mai întâmpla dacă NU voi îndeplini scopul?'}
        ];
        body.innerHTML = `
            <p style="margin:0 0 20px 0;font-size:13px;color:var(--color-text-muted);line-height:1.6;">
                Pătratul lui Descartes te ajută să privești scopul din 4 perspective diferite.
            </p>
            ${questions.map(({k, q}) => `
                <div style="${fieldStyle}">
                    <label style="${labelStyle}color:var(--color-text);">${q}</label>
                    <textarea id="dec-${k}" placeholder="Răspunsul tău..." style="${inputStyle}resize:vertical;min-height:72px;">${escapeHtml(d[k] || '')}</textarea>
                </div>
            `).join('')}
        `;
    }

    else if (wizardStep === 4) {
        body.innerHTML = `
            <p style="margin:0 0 20px 0;font-size:13px;color:var(--color-text-muted);line-height:1.6;">
                Scrie condiția exactă și măsurabilă în care vei considera scopul îndeplinit.
            </p>
            <div style="${fieldStyle}">
                <label style="${labelStyle}color:var(--color-text);">Standard de succes *</label>
                <textarea id="w-success" placeholder='Ex: „Am susținut licența și am primit nota minimă 9."' style="${inputStyle}resize:vertical;min-height:100px;">${escapeHtml(wizardData.success_standard || '')}</textarea>
            </div>
        `;
    }

    else if (wizardStep === 5) {
        const r = wizardData.resources || {};
        const fields = [
            {k:'bani',       l:'Bani',        p:'Câți bani sunt necesari aproximativ?'},
            {k:'timp',       l:'Timp',         p:'Cât timp estimez că va dura?'},
            {k:'informatii', l:'Informații',   p:'Ce informații trebuie să cunosc?'},
            {k:'abilitati',  l:'Abilități',    p:'Ce abilități trebuie să am sau să dobândesc?'},
            {k:'oameni',     l:'Oameni',       p:'Ce persoane sau ajutor extern am nevoie?'}
        ];
        body.innerHTML = fields.map(({k, l, p}) => `
            <div style="${fieldStyle}">
                <label style="${labelStyle}"><strong style="color:var(--color-text);">${l}</strong> — <span style="font-weight:400;">${p}</span></label>
                <input id="res-${k}" type="text" placeholder="..." style="${inputStyle}" value="${escapeHtml(r[k] || '')}">
            </div>
        `).join('');
    }
}

// intoarce text simplu; la innerHTML se inveleste in escapeHtml, la textContent se lasa asa
function getWhyQuestion(index, vals) {
    if (index === 0) return 'De ce vrei să atingi acest scop?';
    const prev = (vals[index - 1] || '').trim();
    return prev ? `De ce "${prev}"?` : `De ce? (răspunde la întrebarea ${index + 1})`;
}

async function wizardNext() {
    const errEl = document.getElementById('wizard-error');
    errEl.style.display = 'none';

    if (wizardStep === 1) {
        wizardData.title    = (document.getElementById('w-title').value || '').trim();
        wizardData.category = document.getElementById('w-category').value;
        wizardData.start_date = document.getElementById('w-start').value;
        wizardData.end_date   = document.getElementById('w-end').value;
        if (!wizardData.title) { errEl.textContent = 'Titlul este obligatoriu.'; errEl.style.display = 'block'; return; }
        if (!wizardData.importance) { errEl.textContent = 'Selectează importanța scopului.'; errEl.style.display = 'block'; return; }
    }

    else if (wizardStep === 2) {
        wizardData.why_chain = [0,1,2,3,4].map(i => (document.getElementById(`why-${i}`).value || '').trim());
        if (!wizardData.why_chain[0]) { errEl.textContent = 'Completează cel puțin primul răspuns.'; errEl.style.display = 'block'; return; }
    }

    else if (wizardStep === 3) {
        wizardData.decart = {
            q1: (document.getElementById('dec-q1').value || '').trim(),
            q2: (document.getElementById('dec-q2').value || '').trim(),
            q3: (document.getElementById('dec-q3').value || '').trim(),
            q4: (document.getElementById('dec-q4').value || '').trim()
        };
    }

    else if (wizardStep === 4) {
        wizardData.success_standard = (document.getElementById('w-success').value || '').trim();
        if (!wizardData.success_standard) { errEl.textContent = 'Standardul de succes este obligatoriu.'; errEl.style.display = 'block'; return; }
    }

    else if (wizardStep === 5) {
        wizardData.resources = {
            bani:       (document.getElementById('res-bani').value || '').trim(),
            timp:       (document.getElementById('res-timp').value || '').trim(),
            informatii: (document.getElementById('res-informatii').value || '').trim(),
            abilitati:  (document.getElementById('res-abilitati').value || '').trim(),
            oameni:     (document.getElementById('res-oameni').value || '').trim()
        };
        const btn = document.getElementById('wizard-next');
        btn.disabled = true; btn.textContent = 'Se salvează...';
        const res = await authFetch('/api/goals', {
            method: 'POST',
            body: JSON.stringify({
                title:            wizardData.title,
                category:         wizardData.category,
                importance:       wizardData.importance,
                why_chain:        wizardData.why_chain,
                decart:           wizardData.decart,
                success_standard: wizardData.success_standard,
                resources:        wizardData.resources,
                start_date:       wizardData.start_date,
                end_date:         wizardData.end_date
            })
        });
        btn.disabled = false; btn.textContent = 'Salvează';
        if (!res) return;
        const data = await res.json();
        if (!data.success) { errEl.textContent = data.message || 'Eroare la salvare.'; errEl.style.display = 'block'; return; }
        document.getElementById('goal-wizard-overlay').remove();
        renderPlanificare();
        return;
    }

    wizardStep++;
    renderWizardStep();
}

function goToGoalDetails(goalId) {
    currentGoalDetailId = goalId;
    renderPlanificare();
}

function goBackToGoalsList() {
    currentGoalDetailId = null;
    renderPlanificare();
}


function formatCountdownToDeadline(deadlineStr) {
    const deadline = new Date(deadlineStr + 'T23:59:59');
    const now = new Date();
    
    if (now > deadline) {
        const diffMs = now - deadline;
        const days = Math.floor(diffMs / (1000 * 60 * 60 * 24));
        return `Depășit cu ${days} ${days === 1 ? 'zi' : 'zile'}`;
    }

    const diffMs = deadline - now;
    const days = Math.floor(diffMs / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diffMs % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));

    return `${days} ${days === 1 ? 'zi' : 'zile'} ${hours} or${hours === 1 ? 'ă' : 'e'}`;
}

async function renderGoalDetails(goalId) {
    DOM.contentBody.innerHTML = '<p style="color: var(--color-text-muted); text-align: center; padding: 40px;">Se încarcă...</p>';

    const res = await authFetch(`/api/goals/${goalId}`);
    if (!res || AppState.currentTab !== 'planificare') return;
    const data = await res.json();
    if (!data.success) { goBackToGoalsList(); return; }
    const goal = data.data;
    const goalTasks = goal.tasks || [];
    const goalBlocks = goal.blocks || [];

    updateHeader(goal.title, `${goal.category}`);

    const taskCount = goalTasks.length;
    const completedCount = goalTasks.filter(t => t.status === 'executat').length;
    const progress = taskCount > 0 ? Math.round((completedCount / taskCount) * 100) : 0;
    const catColor = getCategoryColor(goal.category);
    const countdown = goal.end_date ? formatCountdownToDeadline(goal.end_date) : '—';

    const statusLabels = { in_curs:'În curs', executat:'Executat', inghetat:'Înghețat', esuat:'Eșuat', replanificare:'Replanificare', in_asteptare:'Așteptare' };

    // parseaza campurile json cu protectie la erori
    const whyChain = (() => { try { const v = JSON.parse(goal.why_chain); return Array.isArray(v) ? v : null; } catch(e) { return goal.why_chain ? [goal.why_chain] : null; } })();
    const decart   = (() => { try { return JSON.parse(goal.decart); } catch(e) { return null; } })();
    const resources= (() => { try { return JSON.parse(goal.resources); } catch(e) { return null; } })();
    const impColor = getImportanceColor(goal.importance);

    const whyChainHTML = whyChain && whyChain.some(w => w) ? `
        <div style="margin-bottom:var(--spacing-lg);">
            <p style="margin:0 0 12px 0;font-size:12px;font-weight:600;color:var(--color-text-muted);text-transform:uppercase;letter-spacing:0.05em;">Cei 5× De ce?</p>
            <div style="display:flex;flex-direction:column;gap:0;border:1px solid var(--color-border);border-radius:8px;overflow:hidden;">
                ${whyChain.filter(w => w).map((w, i) => `
                    <div style="padding:10px 14px;${i > 0 ? 'border-top:1px solid var(--color-border);' : ''}background:${i%2===0?'var(--color-bg)':'transparent'};">
                        <p style="margin:0 0 3px 0;font-size:11px;font-weight:600;color:var(--color-text-muted);">${i===0?'De ce vrei să atingi acest scop?':`De ce "${escapeHtml(whyChain[i-1])}"?`}</p>
                        <p style="margin:0;font-size:13px;color:var(--color-text);">${escapeHtml(w)}</p>
                    </div>
                `).join('')}
            </div>
        </div>
    ` : '';

    const decartHTML = decart && Object.values(decart).some(v => v) ? `
        <div style="margin-bottom:var(--spacing-lg);">
            <p style="margin:0 0 12px 0;font-size:12px;font-weight:600;color:var(--color-text-muted);text-transform:uppercase;letter-spacing:0.05em;">Pătratul lui Descartes</p>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
                ${[
                    {k:'q1', q:'Ce se va întâmpla dacă îl îndeplinesc?',     c:'#10B981'},
                    {k:'q2', q:'Ce se va întâmpla dacă NU îl îndeplinesc?',  c:'#EF4444'},
                    {k:'q3', q:'Ce NU se va mai întâmpla dacă îl îndeplinesc?', c:'#F59E0B'},
                    {k:'q4', q:'Ce NU se va mai întâmpla dacă NU îl îndeplinesc?', c:'#8B5CF6'}
                ].map(({k,q,c}) => decart[k] ? `
                    <div style="background:var(--color-bg);border:1px solid var(--color-border);border-left:3px solid ${c};border-radius:6px;padding:10px 12px;">
                        <p style="margin:0 0 6px 0;font-size:11px;font-weight:600;color:${c};">${q}</p>
                        <p style="margin:0;font-size:13px;color:var(--color-text);line-height:1.5;">${escapeHtml(decart[k])}</p>
                    </div>
                ` : '').join('')}
            </div>
        </div>
    ` : '';

    const resourcesHTML = resources && Object.values(resources).some(v => v) ? `
        <div style="margin-bottom:var(--spacing-lg);">
            <p style="margin:0 0 12px 0;font-size:12px;font-weight:600;color:var(--color-text-muted);text-transform:uppercase;letter-spacing:0.05em;">Resurse necesare</p>
            <div style="display:flex;flex-direction:column;gap:0;border:1px solid var(--color-border);border-radius:8px;overflow:hidden;">
                ${[
                    {k:'bani', l:'Bani'},
                    {k:'timp', l:'Timp'},
                    {k:'informatii', l:'Informații'},
                    {k:'abilitati', l:'Abilități'},
                    {k:'oameni', l:'Oameni'}
                ].filter(({k}) => resources[k]).map(({k,l}, i) => `
                    <div style="display:flex;gap:12px;align-items:flex-start;padding:10px 14px;${i > 0 ? 'border-top:1px solid var(--color-border);' : ''}">
                        <div>
                            <span style="font-size:11px;font-weight:600;color:var(--color-text-muted);">${l}</span>
                            <p style="margin:2px 0 0 0;font-size:13px;color:var(--color-text);">${escapeHtml(resources[k])}</p>
                        </div>
                    </div>
                `).join('')}
            </div>
        </div>
    ` : '';

    // task-uri orfane: aveau un bloc care a fost sters (block_id devine NULL prin ON DELETE SET NULL).
    // raman legate de scop, dar gruparea pe blocuri le facea invizibile; le aratam intr-o sectiune separata
    // ca utilizatorul sa le poata gestiona (status / editare / stergere).
    const orphanTasks = goalTasks.filter(t => !t.block_id)
        .sort((a,b) => (a.priority_order||0)-(b.priority_order||0));
    const orphanCompleted = orphanTasks.filter(t => t.status === 'executat').length;

    const orphanSectionHTML = orphanTasks.length === 0 ? '' : `
        <div style="background:var(--color-surface-2);border:1px solid var(--color-border);border-radius:var(--radius-md);overflow:hidden;margin-top:var(--spacing-sm);">
            <div style="padding:var(--spacing-md);">
                <h5 style="margin:0 0 6px 0;font-size:14px;font-weight:600;color:var(--color-text);">Task-uri fără bloc</h5>
                <span style="font-size:11px;color:var(--color-text-muted);">Blocul acestor task-uri a fost șters. Mută-le într-un bloc nou sau șterge-le.</span>
                <p style="margin:8px 0 0 0;font-size:11px;color:var(--color-text-muted);">${orphanCompleted}/${orphanTasks.length} task-uri completate</p>
            </div>
            <div style="border-top:1px solid var(--color-border);">
                ${orphanTasks.map((task, idx) => {
                    const ts = getTaskStatusColor(task.status);
                    const timeStr = task.execution_date ? `${task.execution_date}${task.execution_time ? ' ' + task.execution_time : ''}` : '';
                    const durStr = task.duration_minutes ? formatDurationMinutes(task.duration_minutes) : '';
                    return `
                        <div style="display:flex;align-items:center;gap:10px;padding:10px var(--spacing-md);border-bottom:${idx < orphanTasks.length-1 ? '1px solid var(--color-border)' : 'none'};background:${task.status==='executat'?'rgba(16,185,129,0.04)':'transparent'};">
                            <span style="font-size:12px;color:var(--color-text-muted);font-weight:600;min-width:18px;text-align:center;">${task.priority_order||idx+1}</span>
                            <select class="task-status-select" data-task-id="${task.id}" data-goal-id="${goalId}" style="background:${ts.bg};color:${ts.text};border:1px solid ${ts.text}40;border-radius:4px;padding:2px 6px;font-size:11px;font-weight:600;cursor:pointer;outline:none;flex-shrink:0;">
                                ${['in_asteptare','in_curs','executat','inghetat','replanificare','esuat'].map(s => {
                                    const sl = {in_asteptare:'Așteptare',in_curs:'În curs',executat:'Executat',inghetat:'Înghețat',replanificare:'Replanificare',esuat:'Eșuat'};
                                    return `<option value="${s}" ${task.status===s?'selected':''} style="background:var(--color-surface);color:var(--color-text);">${sl[s]}</option>`;
                                }).join('')}
                            </select>
                            <span style="flex:1;font-size:13px;color:${task.status==='executat'?'var(--color-text-muted)':'var(--color-text)'};${task.status==='executat'?'text-decoration:line-through;':''}">${escapeHtml(task.title)}</span>
                            ${timeStr ? `<span style="font-size:11px;color:var(--color-text-muted);white-space:nowrap;">${timeStr}</span>` : ''}
                            ${durStr ? `<span style="font-size:11px;color:var(--color-text-muted);white-space:nowrap;">${durStr}</span>` : ''}
                            <button class="btn-edit-task" data-task-id="${task.id}" data-goal-id="${goalId}" title="Editează task" style="background:transparent;color:var(--color-text-muted);border:none;cursor:pointer;font-size:12px;padding:2px 6px;opacity:0.6;">✎</button>
                            <button class="btn-delete-task" data-task-id="${task.id}" data-goal-id="${goalId}" style="background:transparent;color:var(--color-text-muted);border:none;cursor:pointer;font-size:12px;padding:2px 6px;opacity:0.6;">✕</button>
                        </div>
                    `;
                }).join('')}
            </div>
        </div>
    `;

    const blocksListHTML = `
        <div style="margin-bottom: var(--spacing-lg);">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:var(--spacing-md);">
                <h4 style="margin:0;font-size:16px;font-weight:600;color:var(--color-text);">Blocuri de lucru</h4>
                <button id="btn-add-block" data-goal-id="${goalId}" style="background:#5C8A7A;color:white;border:none;padding:7px 14px;border-radius:7px;cursor:pointer;font-size:13px;font-weight:600;">+ Bloc nou</button>
            </div>
            ${goalBlocks.length === 0 ? `
                <p style="color:var(--color-text-muted);font-size:14px;text-align:center;padding:24px 0;">Nu există blocuri. Adaugă primul bloc pentru a organiza task-urile.</p>
            ` : `
                <div style="display:flex;flex-direction:column;gap:var(--spacing-sm);">
                    ${goalBlocks.sort((a,b) => (a.order_index||0)-(b.order_index||0)).map(block => {
                        const blockTasks = goalTasks.filter(t => t.block_id === block.id)
                            .sort((a,b) => (a.priority_order||0)-(b.priority_order||0));
                        const blockCompleted = blockTasks.filter(t => t.status === 'executat').length;
                        const blockProgress = blockTasks.length > 0 ? Math.round((blockCompleted / blockTasks.length) * 100) : 0;
                        const bStatus = block.status || 'in_asteptare';
                        const bsc = getTaskStatusColor(bStatus);
                        return `
                            <div style="background:var(--color-surface-2);border:1px solid var(--color-border);border-radius:var(--radius-md);overflow:hidden;">
                                <div style="padding:var(--spacing-md);">
                                    <div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:10px;">
                                        <div style="flex:1;min-width:0;">
                                            <h5 style="margin:0 0 6px 0;font-size:14px;font-weight:600;color:var(--color-text);">${escapeHtml(block.title)}</h5>
                                            ${block.deadline ? `<span style="font-size:11px;color:var(--color-text-muted);">Deadline: ${block.deadline}</span>` : ''}
                                        </div>
                                        <div style="display:flex;align-items:center;gap:8px;flex-shrink:0;margin-left:12px;">
                                            <select class="block-status-select" data-goal-id="${goalId}" data-block-id="${block.id}" style="
                                                background:${bsc.bg};color:${bsc.text};border:1px solid ${bsc.text}40;
                                                border-radius:5px;padding:4px 8px;font-size:12px;font-weight:600;cursor:pointer;outline:none;
                                            ">
                                                ${['in_asteptare','in_curs','executat','inghetat','replanificare','esuat'].map(s => `
                                                    <option value="${s}" ${bStatus===s?'selected':''} style="background:var(--color-surface);color:var(--color-text);">${statusLabels[s]||s}</option>
                                                `).join('')}
                                            </select>
                                            <button class="btn-add-task" data-goal-id="${goalId}" data-block-id="${block.id}" style="background:#5C8A7A;color:white;border:none;padding:5px 10px;border-radius:5px;cursor:pointer;font-size:12px;font-weight:600;white-space:nowrap;">+ Task</button>
                                            <button class="btn-edit-block" data-goal-id="${goalId}" data-block-id="${block.id}" title="Editează bloc" style="background:transparent;color:var(--color-text-muted);border:1px solid var(--color-border);padding:5px 8px;border-radius:5px;cursor:pointer;font-size:12px;">✎</button>
                                            <button class="btn-delete-block" data-goal-id="${goalId}" data-block-id="${block.id}" style="background:transparent;color:var(--color-text-muted);border:1px solid var(--color-border);padding:5px 8px;border-radius:5px;cursor:pointer;font-size:12px;">✕</button>
                                        </div>
                                    </div>
                                    <div style="background:var(--color-border);height:4px;border-radius:2px;overflow:hidden;">
                                        <div style="background:#5C8A7A;height:100%;width:${blockProgress}%;transition:width 0.3s;"></div>
                                    </div>
                                    <p style="margin:4px 0 0 0;font-size:11px;color:var(--color-text-muted);">${blockCompleted}/${blockTasks.length} task-uri completate (${blockProgress}%)</p>
                                </div>
                                ${blockTasks.length > 0 ? `
                                    <div style="border-top:1px solid var(--color-border);">
                                        ${blockTasks.map((task, idx) => {
                                            const ts = getTaskStatusColor(task.status);
                                            const timeStr = task.execution_date ? `${task.execution_date}${task.execution_time ? ' ' + task.execution_time : ''}` : '';
                                            const durStr = task.duration_minutes ? formatDurationMinutes(task.duration_minutes) : '';
                                            return `
                                                <div style="display:flex;align-items:center;gap:10px;padding:10px var(--spacing-md);border-bottom:${idx < blockTasks.length-1 ? '1px solid var(--color-border)' : 'none'};background:${task.status==='executat'?'rgba(16,185,129,0.04)':'transparent'};">
                                                    <span style="font-size:12px;color:var(--color-text-muted);font-weight:600;min-width:18px;text-align:center;">${task.priority_order||idx+1}</span>
                                                    <select class="task-status-select" data-task-id="${task.id}" data-goal-id="${goalId}" style="background:${ts.bg};color:${ts.text};border:1px solid ${ts.text}40;border-radius:4px;padding:2px 6px;font-size:11px;font-weight:600;cursor:pointer;outline:none;flex-shrink:0;">
                                                        ${['in_asteptare','in_curs','executat','inghetat','replanificare','esuat'].map(s => {
                                                            const sl = {in_asteptare:'Așteptare',in_curs:'În curs',executat:'Executat',inghetat:'Înghețat',replanificare:'Replanificare',esuat:'Eșuat'};
                                                            return `<option value="${s}" ${task.status===s?'selected':''} style="background:var(--color-surface);color:var(--color-text);">${sl[s]}</option>`;
                                                        }).join('')}
                                                    </select>
                                                    <span style="flex:1;font-size:13px;color:${task.status==='executat'?'var(--color-text-muted)':'var(--color-text)'};${task.status==='executat'?'text-decoration:line-through;':''}">${escapeHtml(task.title)}</span>
                                                    ${timeStr ? `<span style="font-size:11px;color:var(--color-text-muted);white-space:nowrap;">${timeStr}</span>` : ''}
                                                    ${durStr ? `<span style="font-size:11px;color:var(--color-text-muted);white-space:nowrap;">${durStr}</span>` : ''}
                                                    <button class="btn-edit-task" data-task-id="${task.id}" data-goal-id="${goalId}" title="Editează task" style="background:transparent;color:var(--color-text-muted);border:none;cursor:pointer;font-size:12px;padding:2px 6px;opacity:0.6;">✎</button>
                                                    <button class="btn-delete-task" data-task-id="${task.id}" data-goal-id="${goalId}" style="background:transparent;color:var(--color-text-muted);border:none;cursor:pointer;font-size:12px;padding:2px 6px;opacity:0.6;">✕</button>
                                                </div>
                                            `;
                                        }).join('')}
                                    </div>
                                ` : `
                                    <div style="padding:12px var(--spacing-md);border-top:1px solid var(--color-border);">
                                        <p style="margin:0;font-size:12px;color:var(--color-text-muted);">Niciun task. Apasă "+ Task" pentru a adăuga.</p>
                                    </div>
                                `}
                            </div>
                        `;
                    }).join('')}
                </div>
            `}
            ${orphanSectionHTML}
        </div>
    `;

    const conclusion = goal.conclusion || goalReportsState[`goal_${goalId}`]?.conclusion || '';
    const isFinalStatus = ['executat', 'inghetat', 'esuat', 'replanificare'].includes(goal.status);

    const detailHTML = `
        <div style="max-width: 800px; margin: 0 auto;">
            <button id="btn-back-goals" style="
                background-color: transparent;
                border: 1px solid var(--color-border);
                color: var(--color-text);
                padding: 8px 16px;
                border-radius: var(--radius-md);
                cursor: pointer;
                font-size: 14px;
                margin-bottom: var(--spacing-lg);
                transition: all 0.2s;
            ">← Înapoi la scopuri</button>

            <!-- Info card -->
            <div style="background-color: var(--color-surface); border: 1px solid var(--color-border); border-radius: var(--radius-lg); padding: var(--spacing-lg); margin-bottom: var(--spacing-lg);">
                <!-- Badges row -->
                <div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:var(--spacing-lg);">
                    <span style="background:${catColor}20;color:${catColor};padding:6px 12px;border-radius:6px;font-weight:600;font-size:13px;">${escapeHtml(goal.category)}</span>
                    ${goal.importance ? `<span style="background:${impColor.bg};color:${impColor.text};padding:6px 12px;border-radius:6px;font-weight:600;font-size:13px;">${impColor.label}</span>` : ''}
                    ${goal.end_date ? `
                        <span style="background:var(--color-surface-2);border:1px solid var(--color-border);color:var(--color-text);padding:6px 12px;border-radius:6px;font-size:13px;">
                            Deadline: <strong>${goal.end_date}</strong>
                        </span>
                        <span style="background:var(--color-surface-2);border:1px solid var(--color-border);color:${countdown.includes('Depășit')?'#EF4444':'#10B981'};padding:6px 12px;border-radius:6px;font-size:13px;font-weight:600;">${countdown}</span>
                    ` : ''}
                </div>

                ${goal.description ? `
                <div style="margin-bottom:var(--spacing-lg);">
                    <p style="margin:0 0 8px 0;font-size:12px;font-weight:600;color:var(--color-text-muted);text-transform:uppercase;letter-spacing:0.05em;">Descriere</p>
                    <p style="margin:0;font-size:14px;color:var(--color-text);line-height:1.6;">${escapeHtml(goal.description)}</p>
                </div>` : ''}

                ${goal.success_standard ? `
                <div style="margin-bottom:var(--spacing-lg);">
                    <p style="margin:0 0 8px 0;font-size:12px;font-weight:600;color:var(--color-text-muted);text-transform:uppercase;letter-spacing:0.05em;">Standard de succes</p>
                    <div style="background:var(--color-bg);border:1px solid var(--color-border);border-left:3px solid #5C8A7A;border-radius:6px;padding:12px 14px;">
                        <p style="margin:0;font-size:14px;color:var(--color-text);line-height:1.6;font-style:italic;">"${escapeHtml(goal.success_standard)}"</p>
                    </div>
                </div>` : ''}

                ${whyChainHTML}
                ${decartHTML}
                ${resourcesHTML}
            </div>

            <div style="background-color: var(--color-surface); border: 1px solid var(--color-border); border-radius: var(--radius-lg); padding: var(--spacing-lg); margin-bottom: var(--spacing-lg);">
                <p style="margin: 0 0 12px 0; font-size: 14px; font-weight: 600; color: var(--color-text);">Progres general</p>
                <div style="background-color: var(--color-border); height: 12px; border-radius: 6px; overflow: hidden; margin-bottom: 8px;">
                    <div style="background-color: #5C8A7A; height: 100%; width: ${progress}%; transition: width 0.3s;"></div>
                </div>
                <p style="margin: 0; font-size: 13px; color: var(--color-text-muted);">${completedCount} din ${taskCount} task-uri completate (${progress}%)</p>
            </div>

            ${blocksListHTML}

            <div style="background-color: var(--color-surface); border: 1px solid var(--color-border); border-radius: var(--radius-lg); padding: var(--spacing-lg); margin-bottom: var(--spacing-lg);">
                <p style="margin: 0 0 12px 0; font-size: 14px; font-weight: 600; color: var(--color-text);">Status scop</p>
                <div id="status-buttons" style="display: flex; gap: var(--spacing-sm); flex-wrap: wrap;">
                    ${['in_curs', 'executat', 'inghetat', 'esuat', 'replanificare'].map(status => {
                        const labels = { 'in_curs': 'În curs', 'executat': 'Executat', 'inghetat': 'Înghețat', 'esuat': 'Eșuat', 'replanificare': 'Replanificare' };
                        const isActive = goal.status === status;
                        return `
                            <button class="goal-status-btn" data-goal-id="${goalId}" data-status="${status}" style="
                                background-color: ${isActive ? '#5C8A7A' : 'var(--color-surface-2)'};
                                border: 1px solid ${isActive ? '#5C8A7A' : 'var(--color-border)'};
                                color: ${isActive ? 'white' : 'var(--color-text)'};
                                padding: 8px 16px; border-radius: 6px; cursor: pointer;
                                font-weight: 600; font-size: 13px; transition: all 0.2s;
                            ">${labels[status]}</button>
                        `;
                    }).join('')}
                </div>
            </div>

            ${isFinalStatus ? `
                <div style="background-color: var(--color-surface); border: 1px solid var(--color-border); border-radius: var(--radius-lg); padding: var(--spacing-lg); margin-bottom: var(--spacing-lg);">
                    <p style="margin: 0 0 12px 0; font-size: 14px; font-weight: 600; color: var(--color-text);">Concluzia mea</p>
                    <p style="margin: 0 0 12px 0; font-size: 12px; color: var(--color-text-muted);">Reflectează ce ai învățat și cum te-ai schimbat prin realizarea acestui scop.</p>
                    <textarea id="goal-conclusion-${goalId}" placeholder="Scrie concluzia ta..." style="
                        width: 100%; min-height: 120px; background-color: var(--color-bg);
                        border: 1px solid var(--color-border); border-radius: 6px;
                        color: var(--color-text); padding: var(--spacing-md);
                        font-family: inherit; font-size: 14px; resize: vertical; box-sizing: border-box;
                    ">${escapeHtml(conclusion)}</textarea>
                    <button id="btn-save-conclusion" style="
                        background-color: #5C8A7A; color: white; border: none;
                        padding: 10px 20px; border-radius: 6px; cursor: pointer;
                        font-weight: 600; font-size: 14px; margin-top: var(--spacing-md); transition: all 0.2s;
                    ">Salvează Concluzia</button>
                </div>
            ` : ''}
        </div>
    `;

    DOM.contentBody.innerHTML = detailHTML;
    attachGoalDetailsListeners(goalId);
}

function attachGoalDetailsListeners(goalId) {
    const backBtn = document.getElementById('btn-back-goals');
    if (backBtn) {
        backBtn.addEventListener('click', goBackToGoalsList);
        backBtn.addEventListener('mouseover', function() {
            this.style.backgroundColor = 'var(--color-surface)';
        });
        backBtn.addEventListener('mouseout', function() {
            this.style.backgroundColor = 'transparent';
        });
    }

    const statusButtons = document.querySelectorAll('.goal-status-btn');
    statusButtons.forEach(btn => {
        btn.addEventListener('click', function() {
            const goalId = parseInt(this.dataset.goalId);
            const newStatus = this.dataset.status;
            changeGoalStatus(goalId, newStatus);
        });
        btn.addEventListener('mouseover', function() {
            this.style.opacity = '0.8';
        });
        btn.addEventListener('mouseout', function() {
            this.style.opacity = '1';
        });
    });

    const saveConclusionBtn = document.getElementById('btn-save-conclusion');
    if (saveConclusionBtn) {
        saveConclusionBtn.addEventListener('click', function() { saveGoalConclusion(goalId); });
    }

    const addBlockBtn = document.getElementById('btn-add-block');
    if (addBlockBtn) {
        addBlockBtn.addEventListener('click', function() {
            openCreateBlockModal(parseInt(this.dataset.goalId));
        });
    }

    document.querySelectorAll('.btn-add-task').forEach(btn => {
        btn.addEventListener('click', function() {
            openCreateTaskModal(parseInt(this.dataset.goalId), parseInt(this.dataset.blockId));
        });
    });

    document.querySelectorAll('.btn-edit-block').forEach(btn => {
        btn.addEventListener('click', async function() {
            const gId = parseInt(this.dataset.goalId);
            const bId = parseInt(this.dataset.blockId);
            const res = await authFetch(`/api/goals/${gId}`);
            if (!res) return;
            const data = await res.json();
            if (!data.success) return;
            const block = (data.data.blocks || []).find(b => b.id === bId);
            if (block) openEditBlockModal(gId, block);
        });
    });

    document.querySelectorAll('.btn-delete-block').forEach(btn => {
        btn.addEventListener('click', async function() {
            if (!confirm('Ștergi blocul? Toate task-urile din el vor fi dezasociate.')) return;
            const gId = this.dataset.goalId;
            const bId = this.dataset.blockId;
            const res = await authFetch(`/api/goals/${gId}/blocks/${bId}`, { method: 'DELETE' });
            if (res) renderGoalDetails(goalId);
        });
    });

    document.querySelectorAll('.btn-edit-task').forEach(btn => {
        btn.addEventListener('click', async function() {
            const tId = parseInt(this.dataset.taskId);
            const gId = parseInt(this.dataset.goalId);
            const res = await authFetch(`/api/goals/${gId}`);
            if (!res) return;
            const data = await res.json();
            if (!data.success) return;
            const task = (data.data.tasks || []).find(t => t.id === tId);
            if (task) openEditTaskModal(gId, task);
        });
    });

    document.querySelectorAll('.btn-delete-task').forEach(btn => {
        btn.addEventListener('click', async function() {
            if (!confirm('Ștergi task-ul?')) return;
            const res = await authFetch(`/api/tasks/${this.dataset.taskId}`, { method: 'DELETE' });
            if (res) renderGoalDetails(goalId);
        });
    });

    document.querySelectorAll('.block-status-select').forEach(sel => {
        sel.addEventListener('change', async function() {
            const gId = this.dataset.goalId;
            const bId = this.dataset.blockId;
            await authFetch(`/api/goals/${gId}/blocks/${bId}`, {
                method: 'PUT',
                body: JSON.stringify({ status: this.value })
            });
            renderGoalDetails(goalId);
        });
    });

    document.querySelectorAll('.task-status-select').forEach(sel => {
        sel.addEventListener('change', async function() {
            const tId = this.dataset.taskId;
            const gId = this.dataset.goalId;
            await authFetch(`/api/tasks/${tId}`, {
                method: 'PUT',
                body: JSON.stringify({ status: this.value })
            });
            renderGoalDetails(parseInt(gId));
        });
    });
}

async function changeGoalStatus(goalId, newStatus) {
    // feedback vizual imediat pe butonul apasat
    document.querySelectorAll('.goal-status-btn').forEach(b => {
        const active = b.dataset.status === newStatus;
        b.style.backgroundColor = active ? '#5C8A7A' : 'var(--color-surface-2)';
        b.style.borderColor     = active ? '#5C8A7A' : 'var(--color-border)';
        b.style.color           = active ? 'white'   : 'var(--color-text)';
        b.disabled              = true;
    });

    const res = await authFetch(`/api/goals/${goalId}`, {
        method: 'PUT',
        body: JSON.stringify({ status: newStatus })
    });
    if (!res) {
        document.querySelectorAll('.goal-status-btn').forEach(b => { b.disabled = false; });
        return;
    }
    await renderGoalDetails(goalId);
}

function openCreateBlockModal(goalId) {
    if (document.getElementById('block-modal-overlay')) return;
    const overlay = document.createElement('div');
    overlay.id = 'block-modal-overlay';
    overlay.className = 'modal-overlay';
    overlay.innerHTML = `
        <div style="background:var(--color-surface);border:1px solid var(--color-border);border-radius:16px;padding:32px;width:100%;max-width:480px;">
            <h2 style="margin:0 0 24px 0;font-size:18px;font-weight:700;color:var(--color-text);">Bloc nou</h2>
            <div id="block-modal-error" style="display:none;background:rgba(239,68,68,0.1);border:1px solid rgba(239,68,68,0.3);color:#EF4444;border-radius:8px;padding:10px 14px;font-size:13px;margin-bottom:16px;"></div>
            <div style="margin-bottom:16px;">
                <label style="${labelStyle}">Titlu *</label>
                <input id="block-title" type="text" placeholder='Ex: "Documentare teoretică"' style="${inputStyle}">
            </div>
            <div style="margin-bottom:16px;">
                <label style="${labelStyle}">Descriere (opțional)</label>
                <textarea id="block-desc" placeholder="descrie pe scurt..." style="${inputStyle}resize:vertical;min-height:64px;"></textarea>
            </div>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:24px;">
                <div>
                    <label style="${labelStyle}">Deadline (opțional)</label>
                    <input id="block-deadline" type="date" style="${inputStyle}color-scheme:dark;">
                </div>
                <div>
                    <label style="${labelStyle}">Ordine (opțional)</label>
                    <input id="block-order" type="number" min="1" placeholder="1" style="${inputStyle}">
                </div>
            </div>
            <div style="display:flex;gap:12px;justify-content:flex-end;">
                <button id="block-cancel" style="background:transparent;border:1px solid var(--color-border);color:var(--color-text);padding:10px 20px;border-radius:8px;cursor:pointer;font-size:14px;">Anulează</button>
                <button id="block-save" style="background:#5C8A7A;color:white;border:none;padding:10px 24px;border-radius:8px;cursor:pointer;font-size:14px;font-weight:600;">Salvează</button>
            </div>
        </div>
    `;
    document.body.appendChild(overlay);
    const close = () => overlay.remove();
    overlay.addEventListener('click', e => { if (e.target === overlay) close(); });
    document.getElementById('block-cancel').addEventListener('click', close);
    document.getElementById('block-save').addEventListener('click', async function() {
        const title = document.getElementById('block-title').value.trim();
        const errEl = document.getElementById('block-modal-error');
        if (!title) { errEl.textContent = 'Titlul este obligatoriu.'; errEl.style.display = 'block'; return; }
        errEl.style.display = 'none';
        this.disabled = true; this.textContent = 'Se salvează...';
        const res = await authFetch(`/api/goals/${goalId}/blocks`, {
            method: 'POST',
            body: JSON.stringify({
                title,
                description: document.getElementById('block-desc').value.trim(),
                deadline:    document.getElementById('block-deadline').value || null,
                order_index: parseInt(document.getElementById('block-order').value) || 0
            })
        });
        this.disabled = false; this.textContent = 'Salvează';
        if (!res) return;
        const data = await res.json();
        if (!data.success) { errEl.textContent = data.message || 'Eroare.'; errEl.style.display = 'block'; return; }
        close();
        renderGoalDetails(goalId);
    });
}

function openCreateTaskModal(goalId, blockId) {
    if (document.getElementById('task-modal-overlay')) return;
    const overlay = document.createElement('div');
    overlay.id = 'task-modal-overlay';
    overlay.className = 'modal-overlay';
    overlay.innerHTML = `
        <div style="background:var(--color-surface);border:1px solid var(--color-border);border-radius:16px;padding:32px;width:100%;max-width:520px;max-height:90vh;overflow-y:auto;">
            <h2 style="margin:0 0 24px 0;font-size:18px;font-weight:700;color:var(--color-text);">Task nou</h2>
            <div id="task-modal-error" style="display:none;background:rgba(239,68,68,0.1);border:1px solid rgba(239,68,68,0.3);color:#EF4444;border-radius:8px;padding:10px 14px;font-size:13px;margin-bottom:16px;"></div>
            <div style="margin-bottom:16px;">
                <label style="${labelStyle}">Titlu *</label>
                <input id="task-title" type="text" placeholder='Ex: "Citesc 10 articole despre arhitecturi web"' style="${inputStyle}">
            </div>
            <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:12px;margin-bottom:16px;">
                <div>
                    <label style="${labelStyle}">Dată executare</label>
                    <input id="task-date" type="date" style="${inputStyle}color-scheme:dark;">
                </div>
                <div>
                    <label style="${labelStyle}">Oră (opțional)</label>
                    <input id="task-time" type="time" style="${inputStyle}color-scheme:dark;">
                </div>
                <div>
                    <label style="${labelStyle}">Ordine</label>
                    <input id="task-order" type="number" min="1" placeholder="1" style="${inputStyle}">
                </div>
            </div>
            <div style="margin-bottom:16px;">
                <label style="${labelStyle}">Timp estimat (minute, opțional)</label>
                <input id="task-duration" type="number" min="1" placeholder="Ex: 45" style="${inputStyle}">
            </div>
            <div style="margin-bottom:16px;">
                <label style="${labelStyle}">Cum voi face asta? (opțional)</label>
                <textarea id="task-how" placeholder="Pașii concreți..." style="${inputStyle}resize:vertical;min-height:56px;"></textarea>
            </div>
            <div style="margin-bottom:24px;">
                <label style="${labelStyle}">De ce voi avea nevoie? (opțional)</label>
                <textarea id="task-what" placeholder="Resurse, tool-uri, ajutor..." style="${inputStyle}resize:vertical;min-height:56px;"></textarea>
            </div>
            <div style="display:flex;gap:12px;justify-content:flex-end;">
                <button id="task-cancel" style="background:transparent;border:1px solid var(--color-border);color:var(--color-text);padding:10px 20px;border-radius:8px;cursor:pointer;font-size:14px;">Anulează</button>
                <button id="task-save" style="background:#5C8A7A;color:white;border:none;padding:10px 24px;border-radius:8px;cursor:pointer;font-size:14px;font-weight:600;">Salvează</button>
            </div>
        </div>
    `;
    document.body.appendChild(overlay);
    const close = () => overlay.remove();
    overlay.addEventListener('click', e => { if (e.target === overlay) close(); });
    document.getElementById('task-cancel').addEventListener('click', close);
    document.getElementById('task-save').addEventListener('click', async function() {
        const title = document.getElementById('task-title').value.trim();
        const errEl = document.getElementById('task-modal-error');
        if (!title) { errEl.textContent = 'Titlul este obligatoriu.'; errEl.style.display = 'block'; return; }
        errEl.style.display = 'none';
        this.disabled = true; this.textContent = 'Se salvează...';
        const res = await authFetch('/api/tasks', {
            method: 'POST',
            body: JSON.stringify({
                title,
                goal_id:        goalId,
                block_id:       blockId,
                execution_date: document.getElementById('task-date').value || null,
                execution_time: document.getElementById('task-time').value || null,
                priority_order: parseInt(document.getElementById('task-order').value) || 0,
                duration_minutes: parseInt(document.getElementById('task-duration').value) || null,
                how_to_do:      document.getElementById('task-how').value.trim() || null,
                what_needed:    document.getElementById('task-what').value.trim() || null,
                status:         'in_asteptare'
            })
        });
        this.disabled = false; this.textContent = 'Salvează';
        if (!res) return;
        const data = await res.json();
        if (!data.success) { errEl.textContent = data.message || 'Eroare.'; errEl.style.display = 'block'; return; }
        close();
        renderGoalDetails(goalId);
    });
}

function openEditGoalModal(goal) {
    if (document.getElementById('edit-goal-overlay')) return;
    let whyChain = ['','','','',''];
    try { const v = JSON.parse(goal.why_chain); if (Array.isArray(v)) whyChain = v.concat(['','','','','']).slice(0,5); } catch(e) { if (goal.why_chain) whyChain[0] = goal.why_chain; }
    let decart = {};
    try { decart = JSON.parse(goal.decart) || {}; } catch(e) {}
    let resources = {};
    try { resources = JSON.parse(goal.resources) || {}; } catch(e) {}

    const overlay = document.createElement('div');
    overlay.id = 'edit-goal-overlay';
    overlay.className = 'modal-overlay';

    const impColors = {urgent_important:'#EF4444', urgent:'#F59E0B', important:'#10B981', optional:'#9CA3AF'};
    const impLabels = {urgent_important:'Urgent + Important', urgent:'Urgent', important:'Important', optional:'Opțional'};
    let currentImportance = goal.importance || 'important';

    overlay.innerHTML = `
        <div style="background:var(--color-surface);border:1px solid var(--color-border);border-radius:16px;padding:32px;width:100%;max-width:600px;max-height:90vh;display:flex;flex-direction:column;">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:24px;">
                <h2 style="margin:0;font-size:18px;font-weight:700;color:var(--color-text);">Editează scop</h2>
                <button id="eg-close" style="background:transparent;border:none;color:var(--color-text-muted);cursor:pointer;font-size:20px;line-height:1;">✕</button>
            </div>
            <div id="eg-error" style="display:none;background:rgba(239,68,68,0.1);border:1px solid rgba(239,68,68,0.3);color:#EF4444;border-radius:8px;padding:10px 14px;font-size:13px;margin-bottom:16px;"></div>
            <div style="flex:1;overflow-y:auto;padding-right:4px;">

                <!-- Baze -->
                <p style="margin:0 0 12px 0;font-size:12px;font-weight:600;color:var(--color-text-muted);text-transform:uppercase;letter-spacing:.05em;">Date de bază</p>
                <div style="${fieldStyle}">
                    <label style="${labelStyle}">Titlu *</label>
                    <input id="eg-title" type="text" style="${inputStyle}" value="${escapeHtml(goal.title)}">
                </div>
                <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;${fieldStyle}">
                    <div>
                        <label style="${labelStyle}">Categorie *</label>
                        <select id="eg-category" style="${inputStyle}cursor:pointer;">
                            ${['Universitate','Personal','Job','Familie','Sănătate','Altele'].map(c => `<option ${goal.category===c?'selected':''}>${c}</option>`).join('')}
                        </select>
                    </div>
                    <div>
                        <label style="${labelStyle}">Importanță *</label>
                        <select id="eg-importance" style="${inputStyle}cursor:pointer;">
                            ${Object.entries(impLabels).map(([v,l]) => `<option value="${v}" ${currentImportance===v?'selected':''}>${l}</option>`).join('')}
                        </select>
                    </div>
                </div>
                <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;${fieldStyle}">
                    <div>
                        <label style="${labelStyle}">Data start</label>
                        <input id="eg-start" type="date" style="${inputStyle}color-scheme:dark;" value="${goal.start_date||''}">
                    </div>
                    <div>
                        <label style="${labelStyle}">Deadline</label>
                        <input id="eg-end" type="date" style="${inputStyle}color-scheme:dark;" value="${goal.end_date||''}">
                    </div>
                </div>

                <!-- Why chain -->
                <p style="margin:0 0 12px 0;font-size:12px;font-weight:600;color:var(--color-text-muted);text-transform:uppercase;letter-spacing:.05em;">Cei 5× De ce?</p>
                ${whyChain.map((w, i) => `
                    <div style="${fieldStyle}">
                        <label style="${labelStyle}">${i===0?'De ce vrei să atingi acest scop?':`De ce "${escapeHtml(whyChain[i-1])}"?`}</label>
                        <textarea id="eg-why-${i}" style="${inputStyle}resize:vertical;min-height:56px;">${escapeHtml(w)}</textarea>
                    </div>
                `).join('')}

                <!-- Descartes -->
                <p style="margin:0 0 12px 0;font-size:12px;font-weight:600;color:var(--color-text-muted);text-transform:uppercase;letter-spacing:.05em;">Pătratul lui Descartes</p>
                ${[
                    {k:'q1',q:'Ce se va întâmpla dacă voi îndeplini scopul?'},
                    {k:'q2',q:'Ce se va întâmpla dacă NU voi îndeplini scopul?'},
                    {k:'q3',q:'Ce NU se va mai întâmpla dacă voi îndeplini scopul?'},
                    {k:'q4',q:'Ce NU se va mai întâmpla dacă NU voi îndeplini scopul?'}
                ].map(({k,q}) => `
                    <div style="${fieldStyle}">
                        <label style="${labelStyle}">${q}</label>
                        <textarea id="eg-dec-${k}" style="${inputStyle}resize:vertical;min-height:56px;">${escapeHtml(decart[k])}</textarea>
                    </div>
                `).join('')}

                <!-- Success standard -->
                <p style="margin:0 0 12px 0;font-size:12px;font-weight:600;color:var(--color-text-muted);text-transform:uppercase;letter-spacing:.05em;">Standard de succes</p>
                <div style="${fieldStyle}">
                    <textarea id="eg-success" style="${inputStyle}resize:vertical;min-height:80px;">${escapeHtml(goal.success_standard)}</textarea>
                </div>

                <!-- Resources -->
                <p style="margin:0 0 12px 0;font-size:12px;font-weight:600;color:var(--color-text-muted);text-transform:uppercase;letter-spacing:.05em;">Resurse necesare</p>
                ${[
                    {k:'bani',l:'Bani'},{k:'timp',l:'Timp'},{k:'informatii',l:'Informații'},
                    {k:'abilitati',l:'Abilități'},{k:'oameni',l:'Oameni'}
                ].map(({k,l}) => `
                    <div style="${fieldStyle}">
                        <label style="${labelStyle}">${l}</label>
                        <input id="eg-res-${k}" type="text" style="${inputStyle}" value="${escapeHtml(resources[k])}">
                    </div>
                `).join('')}
            </div>
            <div style="display:flex;gap:12px;justify-content:flex-end;margin-top:24px;padding-top:16px;border-top:1px solid var(--color-border);">
                <button id="eg-cancel" style="background:transparent;border:1px solid var(--color-border);color:var(--color-text);padding:10px 20px;border-radius:8px;cursor:pointer;font-size:14px;">Anulează</button>
                <button id="eg-save" style="background:#5C8A7A;color:white;border:none;padding:10px 24px;border-radius:8px;cursor:pointer;font-size:14px;font-weight:600;">Salvează</button>
            </div>
        </div>
    `;

    document.body.appendChild(overlay);
    const close = () => overlay.remove();
    overlay.addEventListener('click', e => { if (e.target === overlay) close(); });
    document.getElementById('eg-close').addEventListener('click', close);
    document.getElementById('eg-cancel').addEventListener('click', close);

    document.getElementById('eg-save').addEventListener('click', async function() {
        const title = document.getElementById('eg-title').value.trim();
        const errEl = document.getElementById('eg-error');
        if (!title) { errEl.textContent = 'Titlul este obligatoriu.'; errEl.style.display = 'block'; return; }
        errEl.style.display = 'none';
        this.disabled = true; this.textContent = 'Se salvează...';

        const why_chain = [0,1,2,3,4].map(i => (document.getElementById(`eg-why-${i}`).value || '').trim());
        const decartNew = { q1: document.getElementById('eg-dec-q1').value.trim(), q2: document.getElementById('eg-dec-q2').value.trim(), q3: document.getElementById('eg-dec-q3').value.trim(), q4: document.getElementById('eg-dec-q4').value.trim() };
        const resourcesNew = { bani: document.getElementById('eg-res-bani').value.trim(), timp: document.getElementById('eg-res-timp').value.trim(), informatii: document.getElementById('eg-res-informatii').value.trim(), abilitati: document.getElementById('eg-res-abilitati').value.trim(), oameni: document.getElementById('eg-res-oameni').value.trim() };

        const res = await authFetch(`/api/goals/${goal.id}`, {
            method: 'PUT',
            body: JSON.stringify({
                title,
                category:         document.getElementById('eg-category').value,
                importance:       document.getElementById('eg-importance').value,
                start_date:       document.getElementById('eg-start').value || null,
                end_date:         document.getElementById('eg-end').value || null,
                why_chain,
                decart:           decartNew,
                success_standard: document.getElementById('eg-success').value.trim() || null,
                resources:        resourcesNew
            })
        });
        this.disabled = false; this.textContent = 'Salvează';
        if (!res) return;
        const data = await res.json();
        if (!data.success) { errEl.textContent = data.message || 'Eroare la salvare.'; errEl.style.display = 'block'; return; }
        close();
        if (currentGoalDetailId === goal.id) renderGoalDetails(goal.id);
        else renderPlanificare();
    });
}

function openEditBlockModal(goalId, block) {
    if (document.getElementById('edit-block-overlay')) return;
    const overlay = document.createElement('div');
    overlay.id = 'edit-block-overlay';
    overlay.className = 'modal-overlay';
    overlay.innerHTML = `
        <div style="background:var(--color-surface);border:1px solid var(--color-border);border-radius:16px;padding:32px;width:100%;max-width:480px;">
            <h2 style="margin:0 0 24px 0;font-size:18px;font-weight:700;color:var(--color-text);">Editează bloc</h2>
            <div id="eb-error" style="display:none;background:rgba(239,68,68,0.1);border:1px solid rgba(239,68,68,0.3);color:#EF4444;border-radius:8px;padding:10px 14px;font-size:13px;margin-bottom:16px;"></div>
            <div style="${fieldStyle}">
                <label style="${labelStyle}">Titlu *</label>
                <input id="eb-title" type="text" style="${inputStyle}" value="${escapeHtml(block.title||'')}">
            </div>
            <div style="${fieldStyle}">
                <label style="${labelStyle}">Descriere (opțional)</label>
                <textarea id="eb-desc" style="${inputStyle}resize:vertical;min-height:64px;">${escapeHtml(block.description||'')}</textarea>
            </div>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;${fieldStyle}">
                <div>
                    <label style="${labelStyle}">Deadline (opțional)</label>
                    <input id="eb-deadline" type="date" style="${inputStyle}color-scheme:dark;" value="${block.deadline||''}">
                </div>
                <div>
                    <label style="${labelStyle}">Ordine</label>
                    <input id="eb-order" type="number" min="0" style="${inputStyle}" value="${block.order_index||0}">
                </div>
            </div>
            <div style="display:flex;gap:12px;justify-content:flex-end;">
                <button id="eb-cancel" style="background:transparent;border:1px solid var(--color-border);color:var(--color-text);padding:10px 20px;border-radius:8px;cursor:pointer;font-size:14px;">Anulează</button>
                <button id="eb-save" style="background:#5C8A7A;color:white;border:none;padding:10px 24px;border-radius:8px;cursor:pointer;font-size:14px;font-weight:600;">Salvează</button>
            </div>
        </div>
    `;
    document.body.appendChild(overlay);
    const close = () => overlay.remove();
    overlay.addEventListener('click', e => { if (e.target === overlay) close(); });
    document.getElementById('eb-cancel').addEventListener('click', close);
    document.getElementById('eb-save').addEventListener('click', async function() {
        const title = document.getElementById('eb-title').value.trim();
        const errEl = document.getElementById('eb-error');
        if (!title) { errEl.textContent = 'Titlul este obligatoriu.'; errEl.style.display = 'block'; return; }
        errEl.style.display = 'none';
        this.disabled = true; this.textContent = 'Se salvează...';
        const res = await authFetch(`/api/goals/${goalId}/blocks/${block.id}`, {
            method: 'PUT',
            body: JSON.stringify({
                title,
                description: document.getElementById('eb-desc').value.trim() || null,
                deadline:    document.getElementById('eb-deadline').value || null,
                order_index: parseInt(document.getElementById('eb-order').value) || 0
            })
        });
        this.disabled = false; this.textContent = 'Salvează';
        if (!res) return;
        const data = await res.json();
        if (!data.success) { errEl.textContent = data.message || 'Eroare.'; errEl.style.display = 'block'; return; }
        close();
        renderGoalDetails(goalId);
    });
}

function openEditTaskModal(goalId, task) {
    if (document.getElementById('edit-task-overlay')) return;
    const overlay = document.createElement('div');
    overlay.id = 'edit-task-overlay';
    overlay.className = 'modal-overlay';
    overlay.innerHTML = `
        <div style="background:var(--color-surface);border:1px solid var(--color-border);border-radius:16px;padding:32px;width:100%;max-width:520px;max-height:90vh;overflow-y:auto;">
            <h2 style="margin:0 0 24px 0;font-size:18px;font-weight:700;color:var(--color-text);">Editează task</h2>
            <div id="et2-error" style="display:none;background:rgba(239,68,68,0.1);border:1px solid rgba(239,68,68,0.3);color:#EF4444;border-radius:8px;padding:10px 14px;font-size:13px;margin-bottom:16px;"></div>
            <div style="${fieldStyle}">
                <label style="${labelStyle}">Titlu *</label>
                <input id="et2-title" type="text" style="${inputStyle}" value="${escapeHtml(task.title||'')}">
            </div>
            <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:12px;${fieldStyle}">
                <div>
                    <label style="${labelStyle}">Dată executare</label>
                    <input id="et2-date" type="date" style="${inputStyle}color-scheme:dark;" value="${task.execution_date||''}">
                </div>
                <div>
                    <label style="${labelStyle}">Oră (opțional)</label>
                    <input id="et2-time" type="time" style="${inputStyle}color-scheme:dark;" value="${task.execution_time||''}">
                </div>
                <div>
                    <label style="${labelStyle}">Ordine</label>
                    <input id="et2-order" type="number" min="0" style="${inputStyle}" value="${task.priority_order||0}">
                </div>
            </div>
            <div style="${fieldStyle}">
                <label style="${labelStyle}">Timp estimat (minute, opțional)</label>
                <input id="et2-duration" type="number" min="1" style="${inputStyle}" value="${task.duration_minutes||''}">
            </div>
            <div style="${fieldStyle}">
                <label style="${labelStyle}">Cum voi face asta? (opțional)</label>
                <textarea id="et2-how" style="${inputStyle}resize:vertical;min-height:56px;">${escapeHtml(task.how_to_do||'')}</textarea>
            </div>
            <div style="${fieldStyle}">
                <label style="${labelStyle}">De ce voi avea nevoie? (opțional)</label>
                <textarea id="et2-what" style="${inputStyle}resize:vertical;min-height:56px;">${escapeHtml(task.what_needed||'')}</textarea>
            </div>
            <div style="display:flex;gap:12px;justify-content:flex-end;">
                <button id="et2-cancel" style="background:transparent;border:1px solid var(--color-border);color:var(--color-text);padding:10px 20px;border-radius:8px;cursor:pointer;font-size:14px;">Anulează</button>
                <button id="et2-save" style="background:#5C8A7A;color:white;border:none;padding:10px 24px;border-radius:8px;cursor:pointer;font-size:14px;font-weight:600;">Salvează</button>
            </div>
        </div>
    `;
    document.body.appendChild(overlay);
    const close = () => overlay.remove();
    overlay.addEventListener('click', e => { if (e.target === overlay) close(); });
    document.getElementById('et2-cancel').addEventListener('click', close);
    document.getElementById('et2-save').addEventListener('click', async function() {
        const title = document.getElementById('et2-title').value.trim();
        const errEl = document.getElementById('et2-error');
        if (!title) { errEl.textContent = 'Titlul este obligatoriu.'; errEl.style.display = 'block'; return; }
        errEl.style.display = 'none';
        this.disabled = true; this.textContent = 'Se salvează...';
        const res = await authFetch(`/api/tasks/${task.id}`, {
            method: 'PUT',
            body: JSON.stringify({
                title,
                execution_date:   document.getElementById('et2-date').value || null,
                execution_time:   document.getElementById('et2-time').value || null,
                priority_order:   parseInt(document.getElementById('et2-order').value) || 0,
                duration_minutes: parseInt(document.getElementById('et2-duration').value) || null,
                how_to_do:        document.getElementById('et2-how').value.trim() || null,
                what_needed:      document.getElementById('et2-what').value.trim() || null
            })
        });
        this.disabled = false; this.textContent = 'Salvează';
        if (!res) return;
        const data = await res.json();
        if (!data.success) { errEl.textContent = data.message || 'Eroare.'; errEl.style.display = 'block'; return; }
        close();
        renderGoalDetails(goalId);
    });
}

async function saveGoalConclusion(goalId) {
    const conclusionText = document.getElementById(`goal-conclusion-${goalId}`).value;
    if (!goalReportsState[`goal_${goalId}`]) goalReportsState[`goal_${goalId}`] = {};
    goalReportsState[`goal_${goalId}`].conclusion = conclusionText;

    const btn = document.getElementById('btn-save-conclusion');
    if (btn) { btn.disabled = true; btn.textContent = 'Se salvează...'; }

    const res = await authFetch(`/api/goals/${goalId}`, {
        method: 'PUT',
        body: JSON.stringify({ conclusion: conclusionText })
    });

    if (res && res.ok) {
        if (btn) {
            btn.textContent = '✓ Salvat';
            btn.style.backgroundColor = '#10B981';
            setTimeout(() => { btn.textContent = 'Salvează concluzia'; btn.style.backgroundColor = '#5C8A7A'; btn.disabled = false; }, 2000);
        }
    } else {
        if (btn) { btn.disabled = false; btn.textContent = 'Salvează concluzia'; }
        alert('Eroare la salvarea concluziei.');
    }
}


