const express = require('express');
const cors = require('cors');
const path = require('path');
const config = require('./config');
const { createTables } = require('./db/schema');
const{startScheduler} = require('./engine/scheduler');
createTables();
startScheduler();
// Route imports
const authRoutes = require('./routes/auth');
const urlRoutes = require('./routes/urls');
const tagRoutes = require('./routes/tags');
const changeRoutes = require('./routes/changes');
const settingsRoutes = require('./routes/settings');

const app = express();

// ── Middleware ──────────────────────────────────────────
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, '../public')));
app.use('/screenshots', express.static(path.join(__dirname, 'screenshots')));

// ── API Routes ──────────────────────────────────────────
app.use('/api/auth', authRoutes);
app.use('/api/urls', urlRoutes);
app.use('/api/tags', tagRoutes);
app.use('/api/changes', changeRoutes);
app.use('/api/settings', settingsRoutes);

// ── Serve frontend pages ────────────────────────────────
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, '../public/index.html'));
});
app.get('/auth', (req, res) => {
    res.sendFile(path.join(__dirname, '../public/auth.html'));
});
app.get('/dashboard', (req, res) => {
    res.sendFile(path.join(__dirname, '../public/dashboard.html'));
});
app.get('/urls', (req, res) => {
    res.sendFile(path.join(__dirname, '../public/urls.html'));
});
app.get('/updates', (req, res) => {
    res.sendFile(path.join(__dirname, '../public/updates.html'));
});
app.get('/history', (req, res) => {
    res.sendFile(path.join(__dirname, '../public/history.html'));
});
app.get('/settings', (req, res) => {
    res.sendFile(path.join(__dirname, '../public/settings.html'));
});

// ── 404 Handler ─────────────────────────────────────────
app.use((req, res) => {
    res.status(404).json({ error: 'Route not found' });
});

// ── Global Error Handler ────────────────────────────────
app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).json({ 
        error: 'Something went wrong',
        message: config.nodeEnv === 'development' ? err.message : undefined
    });
});

// ── Start Server ────────────────────────────────────────
app.listen(config.port, () => {
    console.log(`SiteTrackr server running on http://localhost:${config.port}`);
    console.log(`Environment: ${config.nodeEnv}`);
});

module.exports = app;