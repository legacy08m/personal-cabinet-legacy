// daca userul are deja un token, il trimite direct la dashboard
if (localStorage.getItem('cabinet_token')) {
    window.location.href = '/';
}

const tabs = document.querySelectorAll('.tab-btn');
const formLogin = document.getElementById('form-login');
const formSignup = document.getElementById('form-signup');
const errorMsg = document.getElementById('error-msg');

function showError(msg) {
    errorMsg.textContent = msg;
    errorMsg.classList.add('visible');
}

function hideError() {
    errorMsg.classList.remove('visible');
}

tabs.forEach(function(tab) {
    tab.addEventListener('click', function() {
        tabs.forEach(function(t) { t.classList.remove('active'); });
        tab.classList.add('active');
        hideError();
        if (tab.dataset.tab === 'login') {
            formLogin.style.display = 'block';
            formSignup.style.display = 'none';
        } else {
            formLogin.style.display = 'none';
            formSignup.style.display = 'block';
        }
    });
});

formLogin.addEventListener('submit', async function(e) {
    e.preventDefault();
    hideError();
    const btn = formLogin.querySelector('.btn-submit');
    btn.disabled = true;
    btn.textContent = 'Se autentifică...';
    let success = false;

    try {
        const res = await fetch('/api/auth/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                email: document.getElementById('login-email').value.trim(),
                password: document.getElementById('login-password').value
            })
        });
        const data = await res.json();
        if (data.success) {
            success = true;
            localStorage.setItem('cabinet_token', data.token);
            localStorage.setItem('cabinet_user', JSON.stringify(data.user));
            window.location.href = '/';
        } else {
            showError(data.message || 'Eroare la autentificare.');
        }
    } catch (err) {
        showError('Eroare de conexiune. Încearcă din nou.');
    } finally {
        if (!success) {
            btn.disabled = false;
            btn.textContent = 'Intră în cont';
        }
    }
});

formSignup.addEventListener('submit', async function(e) {
    e.preventDefault();
    hideError();
    const btn = formSignup.querySelector('.btn-submit');
    btn.disabled = true;
    btn.textContent = 'Se creează contul...';

    try {
        const res = await fetch('/api/auth/signup', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                username: document.getElementById('signup-username').value.trim(),
                email: document.getElementById('signup-email').value.trim(),
                password: document.getElementById('signup-password').value
            })
        });
        const data = await res.json();
        if (data.success) {
            localStorage.setItem('cabinet_token', data.token);
            localStorage.setItem('cabinet_user', JSON.stringify(data.user));
            window.location.href = '/';
        } else {
            showError(data.message || 'Eroare la crearea contului.');
        }
    } catch (err) {
        showError('Eroare de conexiune. Încearcă din nou.');
    } finally {
        btn.disabled = false;
        btn.textContent = 'Creează cont';
    }
});
