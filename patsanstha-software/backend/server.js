const express = require('express');
const cors = require('cors');
const pool = require('./db');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json());

// १. सर्व सभासदांची यादी मिळवणे
app.get('/api/members', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM members ORDER BY member_id DESC');
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// २. नवीन सभासद नोंदणी करणे
app.post('/api/members', async (req, res) => {
  try {
    const { full_name, mobile_number, aadhaar_last4, pan_number, address, share_capital } = req.body;
    const newMember = await pool.query(
      `INSERT INTO members (full_name, mobile_number, aadhaar_last4, pan_number, address, share_capital) 
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
      [full_name, mobile_number, aadhaar_last4, pan_number, address, share_capital || 0]
    );
    res.status(201).json(newMember.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ३. सर्व ठेव खाती (Accounts) सभासदांच्या नावासह मिळवणे
app.get('/api/accounts', async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT a.*, m.full_name, m.mobile_number 
      FROM accounts a 
      JOIN members m ON a.member_id = m.member_id 
      ORDER BY a.account_id DESC
    `);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ४. सभासदाचे नवीन खाते (बचत / पिग्मी / FD) उघडणे
app.post('/api/accounts', async (req, res) => {
  try {
    const { member_id, account_type, interest_rate, initial_deposit } = req.body;
    const account_number = 'ACC' + Date.now().toString().slice(-6);
    const deposit = parseFloat(initial_deposit) || 0;

    const newAcc = await pool.query(
      `INSERT INTO accounts (member_id, account_number, account_type, balance, interest_rate) 
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [member_id, account_number, account_type, deposit, interest_rate || 6.0]
    );

    if (deposit > 0) {
      await pool.query(
        `INSERT INTO transactions (account_id, transaction_type, amount, remarks) 
         VALUES ($1, 'CREDIT', $2, 'खाते उघडताना जमा रक्कम')`,
        [newAcc.rows[0].account_id, deposit]
      );
    }

    res.status(201).json(newAcc.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ५. खात्यात पैसे जमा (CREDIT) किंवा नावे (DEBIT) करणे
app.post('/api/transactions', async (req, res) => {
  try {
    const { account_id, transaction_type, amount, payment_mode, collected_by, remarks } = req.body;
    const amt = parseFloat(amount);

    const accCheck = await pool.query('SELECT balance FROM accounts WHERE account_id = $1', [account_id]);
    if (accCheck.rows.length === 0) return res.status(404).json({ error: 'खाते सापडले नाही' });

    const currentBalance = parseFloat(accCheck.rows[0].balance);
    if (transaction_type === 'DEBIT' && currentBalance < amt) {
      return res.status(400).json({ error: 'खात्यात पुरेशी शिल्लक नाही!' });
    }

    const newBalance = transaction_type === 'CREDIT' ? currentBalance + amt : currentBalance - amt;

    await pool.query('UPDATE accounts SET balance = $1 WHERE account_id = $2', [newBalance, account_id]);
    const txn = await pool.query(
      `INSERT INTO transactions (account_id, transaction_type, amount, payment_mode, collected_by, remarks) 
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
      [account_id, transaction_type, amt, payment_mode || 'CASH', collected_by, remarks]
    );

    res.status(201).json({ transaction: txn.rows[0], newBalance });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ६. अलीकडील सर्व व्यवहार (Transactions) मिळवणे
app.get('/api/transactions', async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT t.*, a.account_number, a.account_type, m.full_name 
      FROM transactions t
      JOIN accounts a ON t.account_id = a.account_id
      JOIN members m ON a.member_id = m.member_id
      ORDER BY t.transaction_id DESC LIMIT 25
    `);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`सर्व्हर पोर्ट ${PORT} वर सुरू झाला आहे...`);
});