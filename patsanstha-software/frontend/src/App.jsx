import { useState, useEffect } from 'react';
import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

function App() {
  const [currentUser, setCurrentUser] = useState(() => {
    const saved = localStorage.getItem('patsanstha_user');
    return saved ? JSON.parse(saved) : { full_name: 'MISS.SAROJA VISHNU JADHAV', role: 'MANAGER' };
  });

  const [activeTab, setActiveTab] = useState('home');
  const [members, setMembers] = useState([]);
  const [accounts, setAccounts] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [loans, setLoans] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [daybookDate, setDaybookDate] = useState('2026-12-12');

  const [memberForm, setMemberForm] = useState({ full_name: '', mobile_number: '', aadhaar_last4: '', pan_number: '', address: '', share_capital: '', nominee_name: '', nominee_relation: '' });
  const [accountForm, setAccountForm] = useState({ member_id: '', account_type: 'SAVINGS', interest_rate: '6.0', initial_deposit: '' });
  const [txnForm, setTxnForm] = useState({ account_id: '', transaction_type: 'CREDIT', amount: '', payment_mode: 'CASH', remarks: '' });

  const fetchAllData = async () => {
    try {
      const [mRes, aRes, tRes, lRes] = await Promise.all([
        axios.get(API_URL + '/api/members').catch(() => ({ data: [] })),
        axios.get(API_URL + '/api/accounts').catch(() => ({ data: [] })),
        axios.get(API_URL + '/api/transactions').catch(() => ({ data: [] })),
        axios.get(API_URL + '/api/loans').catch(() => ({ data: [] }))
      ]);
      setMembers(mRes.data || []);
      setAccounts(aRes.data || []);
      setTransactions(tRes.data || []);
      setLoans(lRes.data || []);
    } catch (err) { console.error('Data Sync Error', err); }
  };

  useEffect(() => { fetchAllData(); }, []);

  const totalDeposits = accounts.reduce((sum, a) => sum + parseFloat(a.balance || 0), 0);
  const totalLoanBalance = loans.reduce((sum, l) => sum + parseFloat(l.remaining_balance || 0), 0);
  const totalShareCapital = members.reduce((sum, m) => sum + parseFloat(m.share_capital || 0), 0);

  // 🎨 फोटोप्रमाणे हुबेहूब कलर मॅट्रिक्स बॉक्स स्टाईल (Original Screen Look)
  const matrixCard = (title, value, subText, icon, colorTheme) => (
    <div style={{
      background: '#ffffff',
      borderRadius: '6px',
      padding: '14px 18px',
      boxShadow: '0 1px 3px rgba(0,0,0,0.08)',
      border: '1px solid #e2e8f0',
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      minHeight: '75px'
    }}>
      <div>
        <span style={{ fontSize: '11px', color: '#64748b', fontWeight: '600', textTransform: 'uppercase', display: 'block', marginBottom: '4px' }}>{title}</span>
        <span style={{ fontSize: '18px', fontWeight: '700', color: '#1e293b' }}>{value}</span>
        {subText && <small style={{ display: 'block', fontSize: '10px', color: '#94a3b8', marginTop: '2px' }}>{subText}</small>}
      </div>
      <div style={{ fontSize: '24px', opacity: 0.25, color: colorTheme }}>{icon}</div>
    </div>
  );

  const sidebarLink = (tabName, label, icon) => (
    <button 
      onClick={() => setActiveTab(tabName)} 
      style={{
        width: '100%', padding: '10px 14px', textAlign: 'left', border: 'none', borderRadius: '4px', cursor: 'pointer', fontSize: '12.5px', transition: '0.2s', display: 'flex', alignItems: 'center', gap: '10px',
        background: activeTab === tabName ? '#2563eb' : 'transparent',
        color: activeTab === tabName ? '#ffffff' : '#94a3b8',
        fontWeight: activeTab === tabName ? '600' : 'normal'
      }}
    >
      <span>{icon}</span> {label}
    </button>
  );

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: '#e2e8f0', fontFamily: '"Segoe UI", Roboto, sans-serif' }}>
      
      {/* 📁 डाव्या बाजूचा कडक जांभळा-निळा मुख्य नेव्हिगेशन साइडबार */}
      <div style={{ width: '250px', background: '#1e293b', display: 'flex', flexDirection: 'column', boxShadow: '2px 0 8px rgba(0,0,0,0.1)' }}>
        <div style={{ padding: '18px 15px', background: '#0f172a', borderBottom: '1px solid #334155', textAlign: 'center' }}>
          <h4 style={{ margin: 0, fontSize: '12.5px', color: '#38bdf8', fontWeight: '700', letterSpacing: '0.3px', lineHeight: '1.4' }}>SHREE SOMESHWAR MAHILA</h4>
          <small style={{ fontSize: '10px', color: '#94a3b8', display: 'block', marginTop: '2px' }}>Level: 1 MANAGER Node</small>
        </div>

        <div style={{ padding: '12px 8px', display: 'flex', flexDirection: 'column', gap: '2px', overflowY: 'auto', flex: 1 }}>
          <span style={{ fontSize: '10px', color: '#475569', fontWeight: 'bold', padding: '5px 10px', textTransform: 'uppercase' }}>Main Navigation</span>
          {sidebarLink('home', 'Home Dashboard', '🏠')}
          {sidebarLink('daily_voucher', 'Daily Voucher', '📝')}
          {sidebarLink('special_voucher', 'Special Voucher', '⭐')}
          {sidebarLink('quick_voucher', 'Quick Voucher', '⚡')}
          {sidebarLink('daily_collection', 'Daily Collection (Pigmy)', '💰')}
          {sidebarLink('printing_reports', 'Printing Reports', '🖨️')}
          {sidebarLink('account_opening', 'Account Opening (Ledgers)', '💳')}
          {sidebarLink('daybook', 'Daily Reports (रोजकीर्द)', '📒')}
          {sidebarLink('monthly_reports', 'Monthly Reports', '📅')}
          {sidebarLink('financial_reports', 'Financial/Audit Reports', '📊')}
          {sidebarLink('ratio_analysis', 'Ratio Analysis (CLR/SLR)', '📈')}
          {sidebarLink('shares_reports', 'Shares Reports', '🎫')}
          {sidebarLink('charges_calc', 'Charges Calculation', '💸')}
          {sidebarLink('npa_reports', 'N.P.A. Reports', '⚠️')}
          {sidebarLink('administration', 'Administration Control', '⚙️')}
          {sidebarLink('documents_upload', 'Documents Upload Vault', '📁')}
          {sidebarLink('other_menu', 'Other Menu Options', '⚙️')}
        </div>
      </div>

      {/* 🖥️ उजव्या बाजूचा मुख्य मल्टि-मॅट्रिक्स डॅशबोर्ड */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        
        {/* निळ्या रंगाची मुख्य टॉप हेडर पट्टी (Photo Header) */}
        <div style={{ background: '#0284c7', color: '#ffffff', padding: '10px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', boxShadow: '0 2px 4px rgba(0,0,0,0.08)' }}>
          <div>
            <h2 style={{ margin: 0, fontSize: '14px', fontWeight: '700', letterSpacing: '0.3px' }}>SHREE SOMESHWAR MAHILA GRAMIN BIGARSHETI SAHAKARI PATSANSTHA MARYA. GHATNANDUR</h2>
            <small style={{ fontSize: '10.5px', opacity: 0.9 }}>Welcome - MISS.SAROJA VISHNU JADHAV | Branch Code: 23831 - GHATNANDUR</small>
          </div>
          <div style={{ textAlign: 'right', fontSize: '12px', fontWeight: '600', background: '#0369a1', padding: '5px 12px', borderRadius: '4px' }}>
            📅 Date: 12/12/2026 | ⏰ 06:09:15 PM
          </div>
        </div>

        {/* मुख्य कार्यक्षेत्र (Workspace) */}
        <div style={{ padding: '16px', overflowY: 'auto', flex: 1, boxSizing: 'border-box' }}>
          
          {activeTab === 'home' && (
            <div>
              {/* 📊 फोटोप्रमाणे हुबेहूब १६ मॅट्रिक्स लाइव्ह ग्रिड बॉक्सेस (16 Custom Grid Matrix) */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '12px', marginBottom: '20px' }}>
                {matrixCard("System Time / Status", "6:09:15 PM", "12/12/2026 Live", "⏱️", "#e11d48")}
                {matrixCard("Cash In Hand / Bank", "₹ " + totalDeposits.toLocaleString('en-IN'), "Vault Liquidity Reserves", "🏦", "#0284c7")}
                {matrixCard("Denominations Register", "0 / 0 / 0", "Cash Counters Tally", "🪙", "#16a34a")}
                {matrixCard("Calculators Engine", "Financial Tools", "EMI / FD / RD Compounders", "🧮", "#7c3aed")}

                {matrixCard("Daily Vouchers Summary", "0 Entries", "Pending Token Approvals", "📄", "#ea580c")}
                {matrixCard("Account Statements", "Passbook Masters", "Reconciliation Node", "👥", "#2563eb")}
                {matrixCard("Daily Reports (रोजमेळ)", "08 Reports Loaded", "Audit Statements Logs", "📑", "#10b981")}
                {matrixCard("Subsidiary Books", "General Ledger Matrix", "Double-Entry Balance", "📖", "#db2777")}

                {matrixCard("Total KYC Profiles", members.length + " Active", "0 Pending System Audits", "👤", "#f59e0b")}
                {matrixCard("Deposit Masters Registry", accounts.length + " Accounts", "Savings / Pigmy Accounts", "💳", "#06b6d4")}
                {matrixCard("Share Masters Capital", members.length + " Issued", "₹ " + totalShareCapital.toLocaleString('en-IN'), "🎫", "#f43f5e")}
                {matrixCard("Loan Masters Node", "Active Files", "Total Active Files", "📈", "#84cc16")}

                {matrixCard("Authorization Summary", "0 - 0 - 0 - 0", "Manager Secure Clearance", "🔒", "#0891b2")}
                {matrixCard("Staff Directory Node", "0 - 6 Active", "Counter Tellers Assigned", "👥", "#be123c")}
                {matrixCard("Loan Installments Grid", "11 Expected EMI", "Overdue Tracking Alerts", "📉", "#ea580c")}
                {matrixCard("Sms Requests History", "0 Dispatched", "Real-time Member Alerts", "✉️", "#9333ea")}
              </div>
            </div>
          )}

          {activeTab === 'account_opening' && (
            <div style={{ background: '#ffffff', padding: '20px', borderRadius: '6px', border: '1px solid #cbd5e1' }}>
              <h3 style={{ marginTop: 0, color: '#0f172a' }}>💳 नवीन ठेव खाते / लेजर उघडा (Advanced Bank Ledger Module)</h3>
              <form onSubmit={handleAccountSubmit} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              <select 
                value={accountForm.member_id} 
                onChange={(e) => setAccountForm({...accountForm, member_id: e.target.value})} 
                style={{ padding: '10px', borderRadius: '4px', border: '1px solid #cbd5e1' }}
              >
                <option value="">-- सभासद निवडा --</option>
                {members.map(m => (
                  <option key={m.member_id} value={m.member_id}>{m.full_name} (ID: #{m.member_id})</option>
                ))}
              </select>

              <select 
                value={accountForm.account_type} 
                onChange={(e) => setAccountForm({...accountForm, account_type: e.target.value})} 
                style={{ padding: '10px', borderRadius: '4px', border: '1px solid #cbd5e1' }}
              >
                <option value="SAVINGS">1. Saving Account (बचत खाते)</option>
                <option value="PIGMY">2. Pigmy Account (दैनिक ठेव)</option>
                <option value="MEMBER_FEES">3. Member Fees Ledger (सभासद फी खाते)</option>
                <option value="PIGMY_TARAN">5. Pigmy Taran Account (पिग्मी तारण खाते)</option>
                <option value="TARAN_INTEREST">6. Taran Interest Ledger (तारण व्याज खाते)</option>
                <option value="SHARE_CAPITAL">7. Share Capital Account (भागभांडवल खाते)</option>
                <option value="MEMBER_LOAN">8. Member Loan Ledger (सभासद कर्ज खाते)</option>
                <option value="GOLD_LOAN">9. Gold Loan Ledger (सोने तारण कर्ज)</option>
                <option value="VEHICLE_LOAN">10. Vehicle Loan Ledger (वाहन कर्ज)</option>
                <option value="PERSONAL_LOAN">11. Personal Loan Ledger (वैयक्तिक कर्ज)</option>
                <option value="SALARY_ACCOUNT">12. Salary Account (पगार खाते)</option>
                <option value="MIS">13. MIS Account (मासिक उत्पन्न योजना)</option>
                <option value="FD">14. FD Account (मुदत ठेव योजना)</option>
                <option value="RD">15. RD Account (आवर्ती ठेव योजना)</option>
              </select>

              <input 
                type="number" 
                placeholder="वार्षिक व्याजदर (%)" 
                value={accountForm.interest_rate} 
                onChange={(e) => setAccountForm({...accountForm, interest_rate: e.target.value})} 
                style={{ padding: '10px', borderRadius: '4px', border: '1px solid #cbd5e1' }} 
              />

              <input 
                type="number" 
                placeholder="सुरुवातीची ठेव रक्कम (₹)" 
                value={accountForm.initial_deposit} 
                onChange={(e) => setAccountForm({...accountForm, initial_deposit: e.target.value})} 
                style={{ padding: '10px', borderRadius: '4px', border: '1px solid #cbd5e1' }} 
              />

              <button 
                type="submit" 
                style={{ gridColumn: '1/-1', padding: '12px', background: '#16a34a', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold' }}
              >
                खाते सुरक्षित उघडा
              </button>
            </form>

            <h3 style={{ marginTop: '25px' }}>उघडलेली सक्रिय खाती (Deposit Masters Ledger)</h3>
            <table border="1" cellPadding="10" style={{ width: '100%', borderCollapse: 'collapse', borderColor: '#e2e8f0', fontSize: '13px', background: '#fff' }}>
              <thead>
                <tr style={{ background: '#2563eb', color: 'white' }}>
                  <th>खाते क्रमांक</th>
                  <th>सभासद नाव</th>
                  <th>लेजर प्रकार</th>
                  <th>व्याजदर</th>
                  <th>एकूण शिल्लक (₹)</th>
                </tr>
              </thead>
              <tbody>
                {accounts.length === 0 ? (
                  <tr><td colSpan="5" style={{ textAlign: 'center', color: '#64748b' }}>सिस्टीममध्ये ठेव खाती उपलब्ध नाहीत.</td></tr>
                ) : (
                  accounts.map((a) => (
                    <tr key={a.account_id} style={{ textAlign: 'center' }}>
                      <td style={{ fontWeight: '600', color: '#2563eb' }}>{a.account_number}</td>
                      <td style={{ textAlign: 'left' }}>{a.full_name}</td>
                      <td>{a.account_type}</td>
                      <td>{a.interest_rate}%</td>
                      <td><strong>₹ {parseFloat(a.balance).toLocaleString('en-IN')}</strong></td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
        </div>
      </div>
    </div>
  );
}

export default App;
