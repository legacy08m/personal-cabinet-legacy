// functii comune pentru gestionarea erorilor in controllere

// transforma erorile bazei in coduri http clare
function sendDbError(err, res) {
    if (res.headersSent) return; // raspuns deja trimis, nu mai fac nimic
    // check constraint = valoare invalida -> 400
    if (err && err.code === 'SQLITE_CONSTRAINT_CHECK') {
        return res.status(400).json({ success: false, message: 'Valoare invalidă.' });
    }
    // unique constraint = inregistrare duplicata -> 409
    if (err && err.code === 'SQLITE_CONSTRAINT_UNIQUE') {
        return res.status(409).json({ success: false, message: 'Există deja o înregistrare cu aceste date.' });
    }
    // alte erori -> 500, fara sa scurgem detalii in raspuns
    console.error('Eroare la baza de date:', err && err.message);
    return res.status(500).json({ success: false, message: 'Eroare internă server.' });
}

// inveleste un controller ca sa-i prinda erorile, atat sincrone cat si async
function asyncHandler(fn) {
    return function (req, res, next) {
        try {
            const out = fn(req, res, next);
            // daca handlerul e async, prind si eroarea din promise
            if (out && typeof out.catch === 'function') {
                out.catch(err => sendDbError(err, res));
            }
        } catch (err) {
            sendDbError(err, res);
        }
    };
}

// valorile permise pentru statusuri si prioritati; verificate inainte de scriere in baza
const TASK_STATUSES  = ['executat', 'in_asteptare', 'in_curs', 'inghetat', 'replanificare', 'esuat'];
const BLOCK_STATUSES = ['in_asteptare', 'in_curs', 'executat', 'inghetat', 'replanificare', 'esuat'];
const GOAL_STATUSES  = ['in_curs', 'executat', 'inghetat', 'esuat', 'replanificare', 'in_asteptare'];
const IMPORTANCES    = ['urgent_important', 'urgent', 'important', 'optional'];
const REPORT_TYPES   = ['full', 'short', 'skipped'];

// limite pentru campurile care nu au lista alba
const MAX_CATEGORY_LEN = 64;     // lungimea maxima a categoriei
const MAX_INT_FIELD    = 1000000; // limita superioara pentru durate si ordine

// valideaza un hex color de forma #rrggbb
const HEX_COLOR_RE = /^#[0-9A-Fa-f]{6}$/;
function isValidHexColor(v) {
    return typeof v === 'string' && HEX_COLOR_RE.test(v);
}

// valideaza un intreg optional (null/undefined/'' sunt ok); intoarce mesaj de eroare sau null
function validateOptionalInt(value, fieldName, max = MAX_INT_FIELD) {
    if (value === undefined || value === null || value === '') return null;
    const n = Number(value);
    if (!Number.isInteger(n) || n < 0 || n > max) {
        return `${fieldName} trebuie să fie un întreg între 0 și ${max}.`;
    }
    return null;
}

// valideaza progresul ca numar in [0, 100]; null/undefined/'' sunt ok
function validateProgress(value) {
    if (value === undefined || value === null || value === '') return null;
    const n = Number(value);
    if (Number.isNaN(n) || n < 0 || n > 100) {
        return 'Progresul trebuie să fie un număr între 0 și 100.';
    }
    return null;
}

module.exports = {
    asyncHandler, sendDbError,
    TASK_STATUSES, BLOCK_STATUSES, GOAL_STATUSES, IMPORTANCES, REPORT_TYPES,
    MAX_CATEGORY_LEN, MAX_INT_FIELD,
    isValidHexColor, validateOptionalInt, validateProgress
};
