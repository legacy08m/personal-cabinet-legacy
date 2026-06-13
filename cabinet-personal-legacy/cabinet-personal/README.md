# Cabinet Personal

Aplicație web de dezvoltare personală: scopuri și blocuri de lucru, task-uri și calendar,
rapoarte zilnice, jurnal de emoții (model Plutchik) și o agendă cu pagini de note.

## Rulare locală

```bash
npm install
npm run dev      # porneste server/index.js cu nodemon
```

Necesită un fișier `.env` cu cel puțin `JWT_SECRET` (serverul refuză să pornească fără el).
Variabile recunoscute: `JWT_SECRET`, `PORT` (implicit 3000), `APP_URL`, `GMAIL_USER`,
`GMAIL_APP_PASSWORD` (ultimele pentru emailurile de resetare a parolei).

Baza de date SQLite se creează automat în `server/database/app.db` la prima pornire.
