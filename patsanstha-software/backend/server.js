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

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`सर्व्हर पोर्ट ${PORT} वर सुरू झाला आहे...`);
});