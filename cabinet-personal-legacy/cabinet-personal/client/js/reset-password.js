// citeste tokenul din url (ex: reset-password.html?token=abc123)
const params = new URLSearchParams(window.location.search);
const token = params.get('token');

const msgEl = document.getElementById('msg');
const formSection = document.getElementById('form-section');

function showMsg(text, type) {
    msgEl.textContent = text;
    msgEl.className = 'msg visible ' + type;
}

// daca nu exista token, formularul nu are sens
if (!token) {
    formSection.innerHTML = '';
    showMsg('Link invalid. Solicită un nou link de resetare.', 'error');
}

document.getElementById('form-reset')?.addEventListener('submit', async function(e) {
    e.preventDefault();
    const newPassword = document.getElementById('new-password').value;
    const confirmPassword = document.getElementById('confirm-password').value;

    if (newPassword.length < 6) {
        showMsg('Parola trebuie să aibă cel puțin 6 caractere.', 'error');
        return;
    }
    if (newPassword !== confirmPassword) {
        showMsg('Parolele nu coincid.', 'error');
        return;
    }

    var btn = document.getElementById('btn-submit');
    btn.disabled = true;
    btn.textContent = 'Se salvează...';
    msgEl.className = 'msg';

    try {
        const res = await fetch('/api/auth/reset-password', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ token: token, newPassword: newPassword })
        });

        const data = await res.json();

        if (res.ok) {
            formSection.innerHTML = '';
            showMsg('Parola a fost schimbată cu succes! Vei fi redirecționat...', 'success');
            setTimeout(function() { window.location.href = '/pages/login.html'; }, 2500);
        } else {
            showMsg(data.message || 'A apărut o eroare. Încearcă din nou.', 'error');
            btn.disabled = false;
            btn.textContent = 'Salvează parola nouă';
        }
    } catch (err) {
        showMsg('Eroare de conexiune. Verifică internetul și încearcă din nou.', 'error');
        btn.disabled = false;
        btn.textContent = 'Salvează parola nouă';
    }
});
