function renderProfil() {
    updateHeader('Profil', '');

    const user = AppState.user;

    DOM.contentBody.innerHTML = `
        <div style="max-width:520px;display:flex;flex-direction:column;gap:24px;">

            <!-- Info cont -->
            <div class="card" style="cursor:default;">
                <h3 class="card-title" style="margin-bottom:20px;">Informații cont</h3>
                <div style="display:flex;flex-direction:column;gap:14px;">
                    <div>
                        <label style="font-size:12px;color:var(--color-text-muted);display:block;margin-bottom:6px;">Username</label>
                        <input id="profil-username" type="text" value="${escapeHtml(user.username || '')}"
                            style="width:100%;background:var(--color-surface-2);border:1px solid var(--color-border);border-radius:8px;padding:10px 14px;color:var(--color-text);font-size:14px;font-family:var(--font-ui);outline:none;"/>
                    </div>
                    <div>
                        <label style="font-size:12px;color:var(--color-text-muted);display:block;margin-bottom:6px;">Email</label>
                        <input id="profil-email" type="email" value="${escapeHtml(user.email || '')}"
                            style="width:100%;background:var(--color-surface-2);border:1px solid var(--color-border);border-radius:8px;padding:10px 14px;color:var(--color-text);font-size:14px;font-family:var(--font-ui);outline:none;"/>
                    </div>
                    <div id="profil-email-confirm-wrap" style="display:none;">
                        <label style="font-size:12px;color:var(--color-text-muted);display:block;margin-bottom:6px;">Confirmă cu parola curentă</label>
                        <input id="profil-email-password" type="password" placeholder="••••••••"
                            style="width:100%;background:var(--color-surface-2);border:1px solid rgba(234,179,8,0.4);border-radius:8px;padding:10px 14px;color:var(--color-text);font-size:14px;font-family:var(--font-ui);outline:none;"/>
                        <p style="font-size:11px;color:rgba(234,179,8,0.8);margin-top:5px;">Schimbarea emailului necesită confirmarea parolei.</p>
                    </div>
                    <div id="profil-info-msg" style="font-size:13px;min-height:18px;"></div>
                    <button id="btn-save-profil"
                        style="align-self:flex-start;background:var(--color-primary);color:#fff;border:none;border-radius:8px;padding:10px 20px;font-size:14px;font-weight:600;cursor:pointer;font-family:var(--font-ui);">
                        Salvează modificările
                    </button>
                </div>
            </div>

            <!-- Schimbare parolă -->
            <div class="card" style="cursor:default;">
                <h3 class="card-title" style="margin-bottom:20px;">Schimbă parola</h3>
                <div style="display:flex;flex-direction:column;gap:14px;">
                    <div>
                        <label style="font-size:12px;color:var(--color-text-muted);display:block;margin-bottom:6px;">Parola curentă</label>
                        <input id="profil-pass-current" type="password" placeholder="••••••••"
                            style="width:100%;background:var(--color-surface-2);border:1px solid var(--color-border);border-radius:8px;padding:10px 14px;color:var(--color-text);font-size:14px;font-family:var(--font-ui);outline:none;"/>
                    </div>
                    <div>
                        <label style="font-size:12px;color:var(--color-text-muted);display:block;margin-bottom:6px;">Parola nouă</label>
                        <input id="profil-pass-new" type="password" placeholder="Minim 6 caractere"
                            style="width:100%;background:var(--color-surface-2);border:1px solid var(--color-border);border-radius:8px;padding:10px 14px;color:var(--color-text);font-size:14px;font-family:var(--font-ui);outline:none;"/>
                    </div>
                    <div>
                        <label style="font-size:12px;color:var(--color-text-muted);display:block;margin-bottom:6px;">Confirmă parola nouă</label>
                        <input id="profil-pass-confirm" type="password" placeholder="Repetă parola"
                            style="width:100%;background:var(--color-surface-2);border:1px solid var(--color-border);border-radius:8px;padding:10px 14px;color:var(--color-text);font-size:14px;font-family:var(--font-ui);outline:none;"/>
                    </div>
                    <div id="profil-pass-msg" style="font-size:13px;min-height:18px;"></div>
                    <button id="btn-save-parola"
                        style="align-self:flex-start;background:var(--color-primary);color:#fff;border:none;border-radius:8px;padding:10px 20px;font-size:14px;font-weight:600;cursor:pointer;font-family:var(--font-ui);">
                        Schimbă parola
                    </button>
                </div>
            </div>

            <!-- Zona periculoasa -->
            <div class="card" style="cursor:default;border-color:rgba(239,68,68,0.25);background:rgba(239,68,68,0.04);">
                <h3 class="card-title" style="margin-bottom:6px;color:#f87171;">Zona periculoasă</h3>
                <p style="font-size:13px;color:rgba(255,255,255,0.5);margin:0 0 20px 0;">Ștergerea contului este ireversibilă. Toate datele tale (scopuri, task-uri, rapoarte, jurnal) vor fi șterse definitiv.</p>
                <div id="delete-account-form" style="display:none;flex-direction:column;gap:12px;margin-bottom:16px;">
                    <div>
                        <label style="font-size:12px;color:rgba(255,255,255,0.5);display:block;margin-bottom:6px;">Confirmă cu parola ta</label>
                        <input id="delete-account-password" type="password" placeholder="Parola curentă"
                            style="width:100%;background:var(--color-surface-2);border:1px solid rgba(239,68,68,0.3);border-radius:8px;padding:10px 14px;color:var(--color-text);font-size:14px;font-family:var(--font-ui);outline:none;"/>
                    </div>
                    <div id="delete-account-msg" style="font-size:13px;min-height:18px;"></div>
                    <div style="display:flex;gap:10px;">
                        <button id="btn-delete-account-confirm" style="background:#EF4444;color:#fff;border:none;border-radius:8px;padding:10px 20px;font-size:14px;font-weight:600;cursor:pointer;font-family:var(--font-ui);">
                            Șterge definitiv
                        </button>
                        <button id="btn-delete-account-cancel" style="background:transparent;color:var(--color-text-muted);border:1px solid var(--color-border);border-radius:8px;padding:10px 20px;font-size:14px;cursor:pointer;font-family:var(--font-ui);">
                            Anulează
                        </button>
                    </div>
                </div>
                <button id="btn-delete-account-trigger" style="background:transparent;color:#f87171;border:1px solid rgba(239,68,68,0.4);border-radius:8px;padding:10px 20px;font-size:14px;font-weight:600;cursor:pointer;font-family:var(--font-ui);">
                    Șterge contul
                </button>
            </div>

        </div>
    `;

    document.getElementById('profil-email').addEventListener('input', function() {
        const changed = this.value.trim() !== (AppState.user.email || '');
        document.getElementById('profil-email-confirm-wrap').style.display = changed ? 'block' : 'none';
        if (!changed) document.getElementById('profil-email-password').value = '';
    });

    document.getElementById('btn-save-profil').addEventListener('click', async () => {
        const username = document.getElementById('profil-username').value.trim();
        const email    = document.getElementById('profil-email').value.trim();
        const msgEl    = document.getElementById('profil-info-msg');
        msgEl.style.color = 'var(--color-text-muted)';
        msgEl.textContent = 'Se salvează...';

        const payload = { username, email };
        if (email !== (AppState.user.email || '')) {
            payload.currentPassword = document.getElementById('profil-email-password').value;
        }

        const res = await authFetch('/api/auth/profile', {
            method: 'PUT',
            body: JSON.stringify(payload)
        });
        if (!res) return;
        const data = await res.json();
        if (data.success) {
            localStorage.setItem('cabinet_token', data.token);
            localStorage.setItem('cabinet_user', JSON.stringify(data.user));
            AppState.user.username = data.user.username;
            AppState.user.email    = data.user.email;
            AppState.user.initials = (data.user.username || 'U').slice(0, 2).toUpperCase();
            injectUserData();
            msgEl.style.color = '#4ade80';
            msgEl.textContent = 'Datele au fost salvate.';
            setTimeout(() => { msgEl.textContent = ''; }, 3000);
        } else {
            msgEl.style.color = '#f87171';
            msgEl.textContent = data.message || 'Eroare la salvare.';
            setTimeout(() => { msgEl.textContent = ''; }, 4000);
        }
    });

    document.getElementById('btn-save-parola').addEventListener('click', async () => {
        const current  = document.getElementById('profil-pass-current').value;
        const newPass  = document.getElementById('profil-pass-new').value;
        const confirm  = document.getElementById('profil-pass-confirm').value;
        const msgEl    = document.getElementById('profil-pass-msg');
        msgEl.style.color = 'var(--color-text-muted)';

        if (!current || !newPass || !confirm) {
            msgEl.style.color = '#f87171';
            msgEl.textContent = 'Completează toate câmpurile.';
            return;
        }
        if (newPass !== confirm) {
            msgEl.style.color = '#f87171';
            msgEl.textContent = 'Parolele nu coincid.';
            return;
        }

        msgEl.textContent = 'Se salvează...';
        const res = await authFetch('/api/auth/password', {
            method: 'PUT',
            body: JSON.stringify({ currentPassword: current, newPassword: newPass })
        });
        if (!res) return;
        const data = await res.json();
        if (data.success) {
            // salvez noul token; parola schimbata a incrementat token_version si tokenul vechi e invalid
            if (data.token) localStorage.setItem('cabinet_token', data.token);
            msgEl.style.color = '#4ade80';
            msgEl.textContent = 'Parola a fost schimbată.';
            document.getElementById('profil-pass-current').value = '';
            document.getElementById('profil-pass-new').value = '';
            document.getElementById('profil-pass-confirm').value = '';
            setTimeout(() => { msgEl.textContent = ''; }, 3000);
        } else {
            msgEl.style.color = '#f87171';
            msgEl.textContent = data.message || 'Eroare la schimbarea parolei.';
            setTimeout(() => { msgEl.textContent = ''; }, 4000);
        }
    });

    const triggerBtn = document.getElementById('btn-delete-account-trigger');
    const cancelBtn  = document.getElementById('btn-delete-account-cancel');
    const confirmBtn = document.getElementById('btn-delete-account-confirm');
    const formEl     = document.getElementById('delete-account-form');

    triggerBtn.addEventListener('click', () => {
        formEl.style.display = 'flex';
        triggerBtn.style.display = 'none';
        document.getElementById('delete-account-password').focus();
    });

    cancelBtn.addEventListener('click', () => {
        formEl.style.display = 'none';
        triggerBtn.style.display = '';
        document.getElementById('delete-account-password').value = '';
        document.getElementById('delete-account-msg').textContent = '';
    });

    confirmBtn.addEventListener('click', async () => {
        const password = document.getElementById('delete-account-password').value;
        const msgEl = document.getElementById('delete-account-msg');
        if (!password) {
            msgEl.style.color = '#f87171';
            msgEl.textContent = 'Introdu parola pentru confirmare.';
            return;
        }
        confirmBtn.disabled = true;
        confirmBtn.textContent = 'Se șterge...';
        msgEl.textContent = '';
        const res = await authFetch('/api/auth/account', {
            method: 'DELETE',
            body: JSON.stringify({ password })
        });
        if (!res) { confirmBtn.disabled = false; confirmBtn.textContent = 'Șterge definitiv'; return; }
        const data = await res.json();
        if (data.success) {
            localStorage.removeItem('cabinet_token');
            localStorage.removeItem('cabinet_user');
            window.location.href = '/pages/login.html';
        } else {
            msgEl.style.color = '#f87171';
            msgEl.textContent = data.message || 'Eroare la ștergerea contului.';
            confirmBtn.disabled = false;
            confirmBtn.textContent = 'Șterge definitiv';
        }
    });
}


