const form = document.getElementById('form-forgot');
const msgEl = document.getElementById('msg');
const btnSubmit = document.getElementById('btn-submit');
const formSection = document.getElementById('form-section');

function showMsg(text, type) {
    msgEl.textContent = text;
    msgEl.className = 'msg visible ' + type; // 'success' sau 'error'
}

form.addEventListener('submit', async function(e) {
    e.preventDefault();
    const email = document.getElementById('email').value.trim();
    if (!email) return;

    btnSubmit.disabled = true;
    btnSubmit.textContent = 'Se trimite...';
    msgEl.className = 'msg';

    try {
        const res = await fetch('/api/auth/forgot-password', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email })
        });

        if (res.ok) {
            // serverul raspunde cu succes indiferent daca emailul exista sau nu
            formSection.innerHTML = '';
            showMsg('Dacă adresa de email există în sistem, vei primi un mesaj cu instrucțiuni de resetare. Verifică și folderul Spam.', 'success');
        } else {
            const data = await res.json();
            showMsg(data.message || 'A apărut o eroare. Încearcă din nou.', 'error');
            btnSubmit.disabled = false;
            btnSubmit.textContent = 'Trimite link de resetare';
        }
    } catch (err) {
        showMsg('Eroare de conexiune. Verifică internetul și încearcă din nou.', 'error');
        btnSubmit.disabled = false;
        btnSubmit.textContent = 'Trimite link de resetare';
    }
});
