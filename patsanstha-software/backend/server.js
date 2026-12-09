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

// ३. सर्व ठेव खाती (Accounts) मिळवणे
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

// ४. नवीन खाते उघडणे (सुधारित लेजर प्रकारांसह)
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

// ५. खात्यात जमा / नावे करणे (Select Ledger & Credit/Debit)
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

// ६. अलीकडील सर्व व्यवहार मिळवणे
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

// ७. सर्व कर्जांची यादी (Loans) मिळवणे
app.get('/api/loans', async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT l.*, m.full_name, m.mobile_number 
      FROM loans l 
      JOIN members m ON l.member_id = m.member_id 
      ORDER BY l.loan_id DESC
    `);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ८. नवीन कर्ज वाटप (Loan Sanction) आणि EMI गणना
app.post('/api/loans', async (req, res) => {
  try {
    const { member_id, loan_type, principal_amount, interest_rate, tenure_months } = req.body;
    const P = parseFloat(principal_amount);
    const annualRate = parseFloat(interest_rate);
    const n = parseInt(tenure_months);
    const r = annualRate / 12 / 100;

    const emi = r > 0 ? (P * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1) : P / n;
    const emiRounded = Math.round(emi * 100) / 100;

    const newLoan = await pool.query(
      `INSERT INTO loans (member_id, loan_type, principal_amount, interest_rate, tenure_months, emi_amount, remaining_balance) 
       VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
      [member_id, loan_type, P, annualRate, n, emiRounded, P]
    );
    res.status(201).json(newLoan.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ९. कर्जाचा हप्ता (EMI) जमा करणे
app.post('/api/loans/:id/pay', async (req, res) => {
  try {
    const { id } = req.params;
    const { payment_amount } = req.body;
    const payAmt = parseFloat(payment_amount);

    const loanRes = await pool.query('SELECT remaining_balance FROM loans WHERE loan_id = $1', [id]);
    if (loanRes.rows.length === 0) return res.status(404).json({ error: 'कर्ज खाते सापडले नाही' });

    const currentRem = parseFloat(loanRes.rows[0].remaining_balance);
    const updatedRem = Math.max(0, currentRem - payAmt);
    const newStatus = updatedRem === 0 ? 'CLOSED' : 'ONGOING';

    await pool.query(
      'UPDATE loans SET remaining_balance = $1, status = $2 WHERE loan_id = $3',
      [updatedRem, newStatus, id]
    );
    res.json({ message: 'हप्ता यशस्वीरित्या जमा झाला!', remaining_balance: updatedRem, status: newStatus });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// १०. लॉगिन API (Admin, Manager, Clerk, Cashier)
app.post('/api/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    const result = await pool.query(
      'SELECT user_id, full_name, username, role FROM users WHERE username = $1 AND password = $2',
      [username, password]
    );
    if (result.rows.length === 0) {
      return res.status(401).json({ error: 'चुकीचे युजरनेम किंवा पासवर्ड!' });
    }
    res.json({ user: result.rows[0] });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ११. सर्व स्टाफ युजर्सची यादी मिळवणे (फक्त Admin साठी)
app.get('/api/users', async (req, res) => {
  try {
    const result = await pool.query('SELECT user_id, full_name, username, role FROM users ORDER BY user_id ASC');
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// १२. नवीन स्टाफ युजर तयार करणे (Manager / Clerk / Cashier)
app.post('/api/users', async (req, res) => {
  try {
    const { full_name, username, password, role } = req.body;
    const newUser = await pool.query(
      'INSERT INTO users (full_name, username, password, role) VALUES ($1, $2, $3, $4) RETURNING user_id, full_name, username, role',
      [full_name, username, password, role]
    );
    res.status(201).json(newUser.rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'हे युजरनेम आधीच अस्तित्वात आहे!' });
  }
});

// १३. स्टाफ युजर डिलीट करणे (फक्त Admin साठी)
app.delete('/api/users/:id', async (req, res) => {
  try {
    const { id } = req.params;
    await pool.query('DELETE FROM users WHERE user_id = $1', [id]);
    res.json({ message: 'स्टाफ युजर डिलीट केला गेला!' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// १४. रोजकीर्द (Day Book) डेटा मिळवणे (Timezone आणि तारीख फॉरमॅट पूर्णपणे फिक्स)
app.get('/api/daybook', async (req, res) => {
  try {
    const { date } = req.query; 
    if (!date) return res.status(400).json({ error: 'तारीख देणे आवश्यक आहे!' });

    const result = await pool.query(
      `SELECT t.*, a.account_number, a.account_type, m.full_name 
       FROM transactions t
       JOIN accounts a ON t.account_id = a.account_id
       JOIN members m ON a.member_id = m.member_id
       WHERE DATE(t.transaction_date AT TIME ZONE 'UTC' AT TIME ZONE 'Asia/Kolkata') = $1::date
       ORDER BY t.transaction_id ASC`,
      [date]
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// १५. व्यवहार (Transaction/Ledger) डिलीट करणे आणि शिल्लक रिव्हर्स करणे (फक्त ADMIN साठी)
app.delete('/api/transactions/:id', async (req, res) => {
  try {
    const { id } = req.params;

    // १. आधी तो व्यवहार आणि त्याशी संबंधित खाते शोधा
    const txnCheck = await pool.query('SELECT account_id, transaction_type, amount FROM transactions WHERE transaction_id = $1', [id]);
    if (txnCheck.rows.length === 0) return res.status(404).json({ error: 'व्यवहार सापडला नाही!' });

    const { account_id, transaction_type, amount } = txnCheck.rows[0];
    const amt = parseFloat(amount);

    // २. त्या खात्याची सध्याची शिल्लक मिळवा
    const accCheck = await pool.query('SELECT balance FROM accounts WHERE account_id = $1', [account_id]);
    if (accCheck.rows.length === 0) return res.status(404).json({ error: 'खाते सापडले नाही!' });
    
    const currentBalance = parseFloat(accCheck.rows[0].balance);
    let newBalance = currentBalance;

    // ३. शिल्लक रिव्हर्स करा (जर जुनी एन्ट्री CREDIT असेल तर वजा करा, DEBIT असेल तर परत जमा करा)
    if (transaction_type === 'CREDIT') {
      newBalance = currentBalance - amt;
    } else if (transaction_type === 'DEBIT') {
      newBalance = currentBalance + amt;
    }

    // ४. खात्याची शिल्लक अपडेट करा आणि व्यवहार डिलीट करा
    await pool.query('UPDATE accounts SET balance = $1 WHERE account_id = $2', [newBalance, account_id]);
    await pool.query('DELETE FROM transactions WHERE transaction_id = $1', [id]);

    res.json({ message: 'व्यवहार यशस्वीरित्या डिलीट केला आणि शिल्लक रिव्हर्स केली!', newBalance });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`सावता CBS बॅकएंड सर्व्हर पोर्ट ${PORT} वर सुरू झाला आहे...`);
});
