/**
 * =========================================================================
 * SMART QUEUE MANAGEMENT SYSTEM - SINGLE-FILE BACKEND SERVER (server.js)
 * Serves website files from the current folder and connects to MySQL
 * =========================================================================
 */

const express = require('express');
const cors = require('cors');
const path = require('path');
const mysql = require('mysql2/promise');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve all website files directly from this folder
app.use(express.static(__dirname));

// MySQL Connection Pool
const dbConfig = {
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT, 10) || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'smart_queue_db'
};

const pool = mysql.createPool(dbConfig);

let isMySQLConnected = false;

async function checkDatabase() {
  try {
    const conn = await pool.getConnection();
    isMySQLConnected = true;
    console.log(`✅ MySQL Database connected successfully [${dbConfig.database} @ ${dbConfig.host}]`);
    conn.release();
  } catch (err) {
    isMySQLConnected = false;
    console.log('⚠️  MySQL not connected or database not yet imported.');
    console.log('   (Tip: Import database.sql into phpMyAdmin if you want live MySQL persistence)');
    console.log('   (The website will also work in local browser mode!)');
  }
}

// -------------------------------------------------------------
// API Endpoints (If running with Node + MySQL)
// -------------------------------------------------------------

// 1. Departments
app.get('/api/tokens/departments', async (req, res) => {
  if (!isMySQLConnected) return res.status(503).json({ success: false, message: 'MySQL offline' });
  try {
    const [rows] = await pool.query('SELECT * FROM departments WHERE is_active = 1');
    res.json({ success: true, departments: rows });
  } catch (e) {
    res.status(500).json({ success: false, message: e.message });
  }
});

// 2. Live Queue
app.get('/api/tokens/live', async (req, res) => {
  if (!isMySQLConnected) return res.status(503).json({ success: false, message: 'MySQL offline' });
  try {
    const [counters] = await pool.query(`
      SELECT c.id AS counter_id, c.counter_number, c.name AS counter_name, c.status AS counter_status,
             d.name AS department_name, t.token_number, t.called_at, u.full_name AS customer_name
      FROM counters c
      LEFT JOIN departments d ON c.department_id = d.id
      LEFT JOIN tokens t ON t.counter_id = c.id AND t.status = 'serving'
      LEFT JOIN users u ON t.user_id = u.id
      ORDER BY c.counter_number ASC
    `);

    const [upcomingTokens] = await pool.query(`
      SELECT t.id, t.token_number, t.priority, t.booked_at, d.name AS department_name
      FROM tokens t
      JOIN departments d ON t.department_id = d.id
      WHERE t.status = 'waiting'
      ORDER BY (CASE WHEN t.priority = 'high' THEN 1 ELSE 2 END), t.booked_at ASC
      LIMIT 10
    `);

    const [stats] = await pool.query(`
      SELECT 
        COUNT(CASE WHEN status = 'waiting' THEN 1 END) AS total_waiting,
        COUNT(CASE WHEN status = 'serving' THEN 1 END) AS total_serving,
        COUNT(CASE WHEN status = 'completed' THEN 1 END) AS completed_today
      FROM tokens
    `);

    res.json({
      success: true,
      counters,
      upcomingTokens,
      stats: stats[0] || { total_waiting: 0, total_serving: 0, completed_today: 0 }
    });
  } catch (e) {
    res.status(500).json({ success: false, message: e.message });
  }
});

// 3. Book Token
app.post('/api/tokens/book', async (req, res) => {
  if (!isMySQLConnected) return res.status(503).json({ success: false, message: 'MySQL offline' });
  try {
    const { department_id, reason, priority = 'normal', user_id = 3 } = req.body;
    const [depts] = await pool.query('SELECT * FROM departments WHERE id = ?', [department_id]);
    if (depts.length === 0) return res.status(404).json({ success: false, message: 'Dept not found' });

    const dept = depts[0];
    const [cnt] = await pool.query('SELECT COUNT(*) AS c FROM tokens WHERE department_id = ?', [department_id]);
    const tokenSeq = 101 + (cnt[0]?.c || 0);
    const tokenNum = `${dept.code}-${tokenSeq}`;

    const [insert] = await pool.query(
      'INSERT INTO tokens (token_number, user_id, department_id, priority, status, reason) VALUES (?, ?, ?, ?, ?, ?)',
      [tokenNum, user_id, department_id, priority, 'waiting', reason || 'General Inquiry']
    );

    res.json({
      success: true,
      message: 'Token booked',
      token: {
        id: insert.insertId,
        token_number: tokenNum,
        department_name: dept.name,
        department_code: dept.code,
        priority,
        estimatedWaitMinutes: 10,
        positionAhead: 1,
        currentPosition: 2
      }
    });
  } catch (e) {
    res.status(500).json({ success: false, message: e.message });
  }
});

// 4. Change Token Priority (Receptionist/Admin)
app.put('/api/tokens/priority', async (req, res) => {
  if (!isMySQLConnected) return res.status(503).json({ success: false, message: 'MySQL offline' });
  try {
    const { token_id, priority } = req.body;
    const normalized = priority === 'high' ? 'high' : 'normal';
    const [tokens] = await pool.query('SELECT * FROM tokens WHERE id = ?', [token_id]);
    if (tokens.length === 0) return res.status(404).json({ success: false, message: 'Token not found' });
    if (tokens[0].status !== 'waiting') {
      return res.status(400).json({ success: false, message: 'Only waiting tokens can have their priority changed.' });
    }

    await pool.query('UPDATE tokens SET priority = ? WHERE id = ?', [normalized, token_id]);
    res.json({
      success: true,
      message: `Token ${tokens[0].token_number} changed to ${normalized === 'high' ? 'High Priority' : 'Normal Priority'}.`,
      token: { ...tokens[0], priority: normalized }
    });
  } catch (e) {
    res.status(500).json({ success: false, message: e.message });
  }
});

// Health check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'online',
    mysqlConnected: isMySQLConnected,
    directory: __dirname
  });
});

// Fallback to index.html
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

// Start Server
app.listen(PORT, async () => {
  console.log('===========================================================');
  console.log(`🚀 Smart Queue Website is running!`);
  console.log(`📂 Folder: ${__dirname}`);
  console.log(`🌐 Website URL: http://localhost:${PORT}`);
  console.log('===========================================================');
  await checkDatabase();
});
