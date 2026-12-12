import { useState, useEffect } from 'react';
import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

function App() {
  const [currentUser, setCurrentUser] = useState(() => {
    const saved = localStorage.getItem('patsanstha_user');
    return saved ? JSON.parse(saved) : { full_name: 'MISS.SAROJA VISHNU JADHAV', role: 'ADMIN' };
  });

  const [activeTab, setActiveTab] = useState('home');
  const [isVoucherOpen, setIsVoucherOpen] = useState(false); // Daily Voucher ड्रॉपडाउनसाठी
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

  const todayCollection = transactions
    .filter((t) => t.transaction_type === 'CREDIT')
    .reduce((sum, t) => sum + parseFloat(t.amount || 0), 0);

  // 🎨 फोटोप्रमाणे हुबेहूब कलर मॅट्रिक्स बॉक्स डिझाईन
  const matrixCard = (title, value, subText, icon, colorTheme) => (
    <div style={{
      background: '#ffffff', borderRadius: '6px', padding: '14px 18px',
      boxShadow: '0 1px 3px rgba(0,0,0,0.08)', border: '1px solid #e2e8f0',
      display: 'flex', justifyContent: 'space-between', alignItems: 'center', minHeight: '75px'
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

  const sidebarSubLink = (tabName, label) => (
    <button 
      onClick={() => setActiveTab(tabName)} 
      style={{
        width: '100%', padding: '8px 14px 8px 35px', textAlign: 'left', border: 'none', cursor: 'pointer', fontSize: '12px', transition: '0.1s',
        background: activeTab === tabName ? '#1e40af' : 'transparent',
        color: activeTab === tabName ? '#ffffff' : '#94a3b8',
      }}
    >
      ▪️ {label}
    </button>
  );

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: '#e2e8f0', fontFamily: '"Segoe UI", Roboto, sans-serif' }}>
      
      {/* 📁 डाव्या बाजूचा कडक जांभळा-निळा मुख्य नेव्हिगेशन साइडबार */}
      <div style={{ width: '260px', background: '#1e293b', display: 'flex', flexDirection: 'column', boxShadow: '2px 0 8px rgba(0,0,0,0.1)' }}>
        <div style={{ padding: '18px 15px', background: '#0f172a', borderBottom: '1px solid #334155', textAlign: 'center' }}>
          <h4 style={{ margin: 0, fontSize: '12.5px', color: '#38bdf8', fontWeight: '700', letterSpacing: '0.3px' }}>SHREE SOMESHWAR MAHILA</h4>
          <small style={{ fontSize: '10px', color: '#94a3b8', display: 'block', marginTop: '2px' }}>Level: 1 MANAGER Node</small>
        </div>

        <div style={{ padding: '12px 8px', display: 'flex', flexDirection: 'column', gap: '2px', overflowY: 'auto', flex: 1 }}>
          <span style={{ fontSize: '10px', color: '#475569', fontWeight: 'bold', padding: '5px 10px', textTransform: 'uppercase' }}>Main Navigation</span>
          {sidebarLink('home', 'Home Dashboard', '🏠')}
          
          {/* 📂 डेली व्हाउचर ड्रॉपडाउन मेनू (Photo Nested Sub-Menu) */}
          <div style={{ width: '100%' }}>
            <button 
              onClick={() => setIsVoucherOpen(!isVoucherOpen)} 
              style={{
                width: '100%', padding: '10px 14px', textAlign: 'left', background: 'transparent',
                color: '#94a3b8', border: 'none', borderRadius: '4px', cursor: 'pointer', fontSize: '12.5px',
                display: 'flex', justifyContent: 'space-between', alignItems: 'center'
              }}
            >
              <span style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>📂 Daily Voucher</span>
              <span style={{ fontSize: '10px' }}>{isVoucherOpen ? '▼' : '▶'}</span>
            </button>
            
            {/* 🔴 ड्रॉपडाउन सब-मेनुस (नेस्टेड लेlayout) */}
            {isVoucherOpen && (
              <div style={{ display: 'flex', flexDirection: 'column', background: '#0f172a', borderRadius: '4px', margin: '2px 0' }}>
                {sidebarSubLink('cash_voucher', 'Cash Credit/Debit Voucher')}
                {sidebarSubLink('transfer_voucher', 'Transfer Voucher')}
                {sidebarSubLink('cheque_voucher', 'Cheque Voucher')}
                {sidebarSubLink('receipt_passing', 'Receipt Payment Passing')}
                {sidebarSubLink('auth_summary', 'Authorisation Summary')}
                {sidebarSubLink('daily_activity', 'Daily Activity')}
              </div>
            )}
          </div>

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
        </div>
      </div>

      {/* 🖥️ उजव्या बाजूचा मुख्य मल्टि-मॅट्रिक्स डॅशबोर्ड */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        
        {/* निळ्या रंगाची मुख्य टॉप हेडर पट्टी */}
        <div style={{ background: '#0284c7', color: '#ffffff', padding: '10px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', boxShadow: '0 2px 4px rgba(0,0,0,0.08)' }}>
          <div>
            <h2 style={{ margin: 0, fontSize: '13.5px', fontWeight: '700' }}>SHREE SOMESHWAR MAHILA GRAMIN BIGARSHETI SAHAKARI PATSANSTHA MARYA. GHATNANDUR</h2>
            <small style={{ fontSize: '10.5px', opacity: 0.9 }}>Welcome - MISS.SAROJA VISHNU JADHAV | Branch Code: 23831 - GHATNANDUR</small>
          </div>
          <div style={{ textAlign: 'right', fontSize: '12px', fontWeight: '600', background: '#0369a1', padding: '5px 12px', borderRadius: '4px' }}>
            📅 Date: 12/12/2026 | ⏰ 06:38:10 PM
          </div>
        </div>

        {/* मुख्य कार्यक्षेत्र (Workspace) */}
        <div style={{ padding: '16px', overflowY: 'auto', flex: 1, boxSizing: 'border-box' }}>
          
          {activeTab === 'home' && (
            <div>
              {/* 📊 फोटोप्रमाणे हुबेहूब १६ मॅट्रिक्स लाइव्ह ग्रिड बॉक्सेस */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '12px', marginBottom: '20px' }}>
                {matrixCard("System Time / Status", "6:38:10 PM", "12/12/2026 Live", "⏱️", "#e11d48")}
                {matrixCard("Cash In Hand / Bank", "₹ " + totalDeposits.toLocaleString('en-IN'), "Vault Liquidity Reserves", "🏦", "#0284c7")}
                {matrixCard("Denominations Register", "0 / 0 / 0", "Cash Counters Tally", "🪙", "#16a34a")}
                {matrixCard("Calculators Engine", "Financial Tools", "EMI / FD / RD Compounders", "🧮", "#7c3aed")}

                {matrixCard("Daily Vouchers Summary", "0 Entries", "Pending Token Approvals", "📄", "#ea580c")}
                {matrixCard("Account Statements", "Passbook Masters", "Reconciliation Node", "👥", "#2563eb")}
                {matrixCard("Daily Reports (रोजकीर्द)", "08 Reports Loaded", "Audit Statements Logs", "📑", "#10b981")}
                {matrixCard("Subsidiary Books", "General Ledger Matrix", "Double-Entry Balance", "📖", "#db2777")}

                {matrixCard("Total KYC Profiles", members.length + " Active", "0 Pending System Audits", "👤", "#f59e0b")}
                {matrixCard("Deposit Masters Registry", accounts.length + " Accounts", "Savings / Pigmy Accounts", "💳", "#06b6d4")}
                {matrixCard("Share Masters Capital", members.length + " Issued", "₹ " + totalShareCapital.toLocaleString('en-IN'), "🎫", "#f43f5e")}
                {matrixCard("Loan Masters Node", "Active Files", "Total Active Files", "📈", "#84cc16")}

                {matrixCard("Authorization Summary", "0-0-0-0-0-0", "Manager Secure Clearance", "🔒", "#0891b2")}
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
                    <option key={m.member_id} value={m.member_id}>{m.full_name}</option>
                  ))}
                </select>

                <select 
                  value={accountForm.account_type} 
                  onChange={(e) => setAccountForm({...accountForm, account_type: e.target.value})} 
                  style={{ padding: '10px', borderRadius: '4px', border: '1px solid #cbd5e1' }}
                >
                  <option value="SAVINGS">1. Saving Account (बचत खाते)</option>
                  <option value="PIGMY">2. Pigmy Account (दैनिक ठेव)</option>
                  <option value="SHARE_CAPITAL">7. Share Capital Account (भागभांडवल)</option>
                  <option value="MIS">13. MIS Account (मासिक उत्पन्न योजना)</option>
                  <option value="FD">14. FD Account (मुदत ठेव योजना)</option>
                  <option value="RD">15. RD Account (आवर्ती ठेव योजना)</option>
                </select>

                <input 
                  type="number" 
                  placeholder="सुरुवातीची ठेव रक्कम (₹)" 
                  onChange={(e) => setAccountForm({...accountForm, initial_deposit: e.target.value})} 
                  style={{ padding: '10px', borderRadius: '4px', border: '1px solid #cbd5e1' }} 
                />
                
                <button 
                  type="submit" 
                  style={{ padding: '10px', background: '#16a34a', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold' }}
                >
                  खाते सुरक्षित उघडा
                </button>
              </form>
            </div>
          )}

        </div>
      </div>
    </div>
  );
}

export default App;
