const express = require('express');
const rateLimit = require('express-rate-limit');
const router = express.Router();
const { signup, login, logout, getMe, updateProfile, changePassword, deleteAccount, forgotPassword, resetPassword } = require('../controllers/auth.controller');
const { requireAuth } = require('../middleware/auth.middleware');

// max 10 incercari / 15 min pe ip; aplicat doar pe rutele publice (nu pe /me, /profile etc.)
// fiecare ruta primeste o instanta separata, cu contor propriu; altfel cateva login-uri gresite
// ar consuma si bugetul cererii de resetare a parolei (toate ar imparti acelasi contor)
const makeAuthLimiter = () => rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 10,
    standardHeaders: true,
    legacyHeaders: false,
    skip: () => process.env.NODE_ENV === 'test', // dezactivat in teste
    message: { success: false, message: 'Prea multe încercări. Încearcă din nou după 15 minute.' }
});

// rute publice (fiecare cu propriul rate limiter, independent)
router.post('/signup', makeAuthLimiter(), signup);
router.post('/login', makeAuthLimiter(), login);
router.post('/forgot-password', makeAuthLimiter(), forgotPassword);
router.post('/reset-password', makeAuthLimiter(), resetPassword);

// rute protejate
router.post('/logout', requireAuth, logout);
router.get('/me', requireAuth, getMe);
router.put('/profile', requireAuth, updateProfile);
router.put('/password', requireAuth, changePassword);
router.delete('/account', requireAuth, deleteAccount);

module.exports = router;
