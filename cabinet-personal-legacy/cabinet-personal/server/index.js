require('dotenv').config(); // incarca variabilele din .env

if (!process.env.JWT_SECRET) {
    console.error('EROARE FATALĂ: JWT_SECRET nu este setat în .env. Serverul nu poate porni în siguranță.');
    process.exit(1);
}

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const path = require('path');
const { initializeDatabase, closeDatabase } = require('./config/database');

initializeDatabase();

const app = express();
const PORT = process.env.PORT || 3000;

// in spatele unui proxy, express ia ip-ul real din x-forwarded-for, altfel rate limiter-ul ar vedea acelasi ip pentru toti userii
app.set('trust proxy', 1);

app.use(helmet());

// accepta cereri doar de la originea configurata; nu folosim cookie-uri, ci token bearer
const allowedOrigin = process.env.APP_URL || `http://localhost:${PORT}`;
app.use(cors({
    origin: allowedOrigin
}));

// limiteaza marimea cererii la 10mb ca sa nu supraincarcam serverul
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// seteaza utf-8 pentru fisierele html, ca diacriticele sa se afiseze corect
app.use((req, res, next) => {
    if (!req.path.startsWith('/api')) {
        res.setHeader('Content-Type', 'text/html; charset=utf-8');
    }
    next();
});

app.use(express.static(path.join(__dirname, '../client'), {
    setHeaders: (res, path) => {
        if (path.endsWith('.html')) {
            res.setHeader('Content-Type', 'text/html; charset=utf-8');
        } else if (path.endsWith('.js')) {
            res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
        } else if (path.endsWith('.css')) {
            res.setHeader('Content-Type', 'text/css; charset=utf-8');
        }
    }
}));

app.get('/api/health', (req, res) => {
    res.json({ status: 'Server is running' });
});

// montam toate modulele de rute la fel: daca unul nu se incarca, logam un avertisment clar
// si continuam (in loc ca un modul sa cada serverul, iar altul sa fie tolerat in tacere)
function mountRoute(basePath, modulePath) {
    try {
        app.use(basePath, require(modulePath));
    } catch (e) {
        console.warn(`Rutele ${basePath} nu au putut fi încărcate:`, e.message);
    }
}

// rate limiter-ul e aplicat in auth.routes.js, nu aici
mountRoute('/api/auth', './routes/auth.routes');
mountRoute('/api/journal', './routes/journal.routes');
mountRoute('/api/goals', './routes/goals.routes');
mountRoute('/api/emotions', './routes/emotion.routes');
mountRoute('/api/tasks', './routes/tasks.routes');
mountRoute('/api/reports', './routes/reports.routes');

app.use('/api', (req, res) => {
    res.status(404).json({ success: false, message: 'Endpoint inexistent.' });
});

// orice alta ruta intoarce dashboard.html (aplicatie cu o singura pagina)
app.get(/.*/, (req, res) => {
    res.sendFile(path.join(__dirname, '../client/pages/dashboard.html'));
});

// erori neasteptate din server -> raspuns json, nu html
app.use((err, req, res, next) => {
    console.error('Eroare server:', err.message);
    const status = err.status || err.statusCode || 500;
    if (req.path.startsWith('/api')) {
        return res.status(status).json({ success: false, message: err.message || 'Eroare internă server.' });
    }
    next(err);
});

// porneste serverul doar cand fisierul e rulat direct; la require din teste nu pornim ascultarea
if (require.main === module) {
    app.listen(PORT, () => {
        if (process.env.NODE_ENV !== 'production') {
            console.log(`Server started on http://localhost:${PORT}`);
        }
    });

    // inchide baza la oprire ca sa nu ramana fisiere -wal/-shm blocate
    const shutdown = () => {
        closeDatabase();
        process.exit(0);
    };
    process.on('SIGINT', shutdown);
    process.on('SIGTERM', shutdown);
}

module.exports = app;
