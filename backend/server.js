require('dotenv').config();
const express = require('express');
const helmet = require('helmet');
const cookieParser = require('cookie-parser');
const path = require('path');
const fs = require('fs');
const { pool, DB_NAME } = require('./config/db');
const { originCheck } = require('./middleware/auth');
const { notFoundApi, errorHandler } = require('./middleware/errors');

const app = express();
const PORT = Number(process.env.PORT || 5000);

app.disable('x-powered-by');
app.set('trust proxy', 'loopback');
app.use(helmet({ contentSecurityPolicy: false, crossOriginResourcePolicy: { policy: 'same-site' } }));
app.use(express.json({ limit: '100kb' }));
app.use(cookieParser());
app.use('/api', (req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });
app.use('/api', originCheck);

app.get('/api/health', async (req, res) => {
  try { await pool.query('SELECT 1'); res.json({ status: 'ok', database: DB_NAME }); }
  catch { res.status(503).json({ status: 'database unavailable' }); }
});
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/public', require('./routes/publicRoutes'));
app.use('/api/patient', require('./routes/patientRoutes'));
app.use('/api/doctor', require('./routes/doctorRoutes'));
app.use('/api/admin', require('./routes/adminRoutes'));
app.use('/api', notFoundApi);

// Optional: serve the built React app (npm run build in /frontend) from this same server.
const dist = path.join(__dirname, '..', 'frontend', 'dist');
if (fs.existsSync(dist)) {
  app.use(express.static(dist));
  app.get('*', (req, res) => res.sendFile(path.join(dist, 'index.html')));
}

app.use(errorHandler);

(async () => {
  try {
    await pool.query('SELECT 1 FROM users LIMIT 1');
  } catch (err) {
    console.error('\n[!] Cannot use the database "' + DB_NAME + '": ' + (err.code || err.message));
    if (err.code === 'ER_ACCESS_DENIED_ERROR') console.error('    Wrong MySQL user/password. Edit backend/.env (DB_USER / DB_PASSWORD).');
    else if (err.code === 'ECONNREFUSED') console.error('    MySQL is not running. Start the MySQL service first.');
    else console.error('    Create the tables first:  npm run db:setup   then   npm run db:seed');
    process.exit(1);
  }
  app.listen(PORT, () => console.log(`HMS API running on http://localhost:${PORT}  (database: ${DB_NAME})`));
})();
