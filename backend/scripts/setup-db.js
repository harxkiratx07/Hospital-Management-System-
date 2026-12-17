// Creates the database and all tables by running database/hospital_management.sql
require('dotenv').config();
const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
const { settings } = require('../config/db');

(async () => {
  const sql = fs.readFileSync(path.join(__dirname, '..', '..', 'database', 'hospital_management.sql'), 'utf8');
  const conn = await mysql.createConnection({ ...settings, multipleStatements: true });
  try {
    await conn.query(sql);
    console.log('Database "hospital_management" and all 14 tables created (13 required + sessions).');
    console.log('Next: npm run db:seed');
  } catch (err) {
    console.error('Setup failed:', err.code || err.message);
    if (err.code === 'ER_ACCESS_DENIED_ERROR') console.error('Wrong MySQL password. Edit backend/.env');
    if (err.code === 'ECONNREFUSED') console.error('MySQL is not running.');
    process.exitCode = 1;
  } finally { await conn.end(); }
})();
