// app.js — punct de intrare al aplicației client (verifică conexiunea cu serverul)

fetch('/api/health')
    .then((res) => res.json())
    .catch((err) => console.error('Eroare la conectarea cu serverul:', err));
