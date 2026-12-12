import { useState, useEffect } from 'react';
import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

function App() {
  const [currentUser, setCurrentUser] = useState(() => {
    const saved = localStorage.getItem('patsanstha_user');
    return saved ? JSON.parse(saved) : null; // सुरुवातीला लॉगिन स्क्रीन दाखवण्यासाठी null केले आहे
  });

  const [loginForm, setLoginForm] = useState({ username: '', password: '', role: 'CLERK' });
  const [activeTab, setActiveTab] = useState('home');
  const [isVoucherOpen, setIsVoucherOpen] = useState(false);
  
  const [members, setMembers] = useState([]);
  const [accounts, setAccounts] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [loans, setLoans] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');

  // ⏰ लाइव्ह वेळ आणि तारीख ट्रॅकर स्टेट्स
  const [liveTime, setLiveTime] = useState('');
  const [todayDisplayDate, setTodayDisplayDate] = useState('');

  const [memberForm, setMemberForm] = useState({ full_name: '', mobile_number: '', aadhaar_last4: '', pan_number: '', address: '', share_capital: '', nominee_name: '', nominee_relation: '' });
  const [accountForm, setAccountForm] = useState({ member_id: '', account_type: 'SAVINGS', interest_rate: '6.0', initial_deposit: '' });

  // 🌍 भारतीय प्रमाणवेळेनुसार (IST) वेळ आणि तारीख मिळवणे
  const updateSystemClock = () => {
    const now = new Date();
    
    // दर सेकंदाला लाइव्ह वेळ मिळवणे (उदा. 07:04:15 PM)
    const timeString = now.toLocaleTimeString('en-US', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', second: '2-digit' });
    setLiveTime(timeString);

    // तारीख मिळवणे (DD-MM-YYYY)
    const dateString = now.toLocaleDateString('en-GB', { timeZone: 'Asia/Kolkata', day: '2-digit', month: '2-digit', year: 'numeric' }).replace(/\//g, '-');
    
    // ⏱️ जर रात्रीचे ठीक १२:०० वाजले आणि तारीख बदलली, तर स्टेट आपोआप अपडेट करणे
    setTodayDisplayDate((prevDate) => {
      if (prevDate && prevDate !== dateString) {
        fetchAllData(); // रात्री १२ नंतर नवीन तारखेचा डेटा लोड करणे
      }
      return dateString;
    });
  };

  // ⏱️ दर सेकंदाला घड्याळ चालवणे
  useEffect(() => {
    updateSystemClock();
    const interval = setInterval(updateSystemClock, 1000);
    return () => clearInterval(interval);
  }, []);

  // 🔒 हुद्द्यानुसार (Role Based Access Control) परवानगी मॅट्रिक्स नियम
  const getAllowedTabs = (role) => {
    if (role === 'ADMIN' || role === 'MANAGER') {
      return ['home', 'cash_voucher', 'transfer_voucher', 'cheque_voucher', 'receipt_passing', 'auth_summary', 'daily_activity', 'special_voucher', 'quick_voucher', 'daily_collection', 'printing_reports', 'account_opening', 'daybook', 'monthly_reports', 'financial_reports', 'ratio_analysis', 'shares_reports', 'charges_calc', 'npa_reports', 'administration', 'documents_upload', 'members'];
    }
    if (role === 'CASHIER') {
      return ['home', 'cash_voucher', 'transfer_voucher', 'cheque_voucher', 'daily_collection', 'daybook'];
    }
    if (role === 'CLERK') {
      return ['home', 'members', 'account_opening', 'printing_reports'];
    }
    return ['home'];
  };

  const fetchAllData = async () => {
    if (!currentUser) return;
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

  useEffect(() => { fetchAllData(); }, [currentUser]);

  const handleMockLogin = (e) => {
    e.preventDefault();
    if (!loginForm.username) {
      alert('कृपया युजरनेम टाका!');
      return;
    }
    // निवडलेल्या रोलनुसार सिस्टीममध्ये प्रवेश देणे
    const dummyUser = {
      full_name: loginForm.username.toUpperCase(),
      role: loginForm.role
    };
    setCurrentUser(dummyUser);
    localStorage.setItem('patsanstha_user', JSON.stringify(dummyUser));
    setActiveTab('home');
  };

  const handleLogout = () => {
    if (window.confirm('तुम्हाला सिस्टीममधून सुरक्षित लॉगआऊट करायचे आहे का?')) {
      setCurrentUser(null);
      localStorage.removeItem('patsanstha_user');
    }
  };

  const handleMemberSubmit = async (e) => {
    e.preventDefault();
    await axios.post(API_URL + '/api/members', memberForm);
    alert('केवायसी प्रोफाइल जतन झाले!');
    fetchAllData();
  };

  const handleAccountSubmit = async (e) => {
    e.preventDefault();
    await axios.post(API_URL + '/api/accounts', accountForm);
    alert('नवीन खाते उघडले गेले!');
    fetchAllData();
  };

  const totalDeposits = accounts.reduce((sum, a) => sum + parseFloat(a.balance || 0), 0);
  const totalLoanBalance = loans.reduce((sum, l) => sum + parseFloat(l.remaining_balance || 0), 0);
  const totalShareCapital = members.reduce((sum, m) => sum + parseFloat(m.share_capital || 0), 0);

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

  const allowedTabs = currentUser ? getAllowedTabs(currentUser.role) : [];

  const sidebarLink = (tabName, label, icon) => {
    if (!allowedTabs.includes(tabName)) return null;
    return (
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
  };

  const sidebarSubLink = (tabName, label) => {
    if (!allowedTabs.includes(tabName)) return null;
    return (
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
  };

  // 🔑 १. लॉगिन गेटवे स्क्रीन लेआउट (हुद्द्यानुसार लॉगिन)
  if (!currentUser) {
    return (
      <div style={{ maxWidth: '420px', margin: '120px auto', padding: '35px', background: '#ffffff', borderRadius: '8px', boxShadow: '0 4px 15px rgba(0,0,0,0.08)', fontFamily: 'sans-serif' }}>
        <h2 style={{ textAlign: 'center', color: '#0f172a', marginBottom: '8px', fontSize: '20px' }}>🏦 को-ऑपरेटिव्ह बँकिंग प्रणाली</h2>
        <p style={{ textAlign: 'center', color: '#64748b', fontSize: '12px', marginTop: 0, marginBottom: '25px' }}>Core Banking Solution Node Setup</p>
        
        <form onSubmit={handleMockLogin} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div>
            <label style={{ fontSize: '12px', fontWeight: 'bold', color: '#334155', display: 'block', marginBottom: '5px' }}>युजरनेम / ऑपरेटर आयडी टाका:</label>
            <input type="text" placeholder="उदा. Saroja Vishnu" required value={loginForm.username} onChange={(e) => setLoginForm({ ...loginForm, username: e.target.value })} style={{ width: '94%', padding: '10px', borderRadius: '4px', border: '1px solid #cbd5e1', fontSize: '13px' }} />
          </div>

          <div>
            <label style={{ fontSize: '12px', fontWeight: 'bold', color: '#334155', display: 'block', marginBottom: '5px' }}>पासवर्ड सुरक्षित टाका:</label>
            <input type="password" placeholder="••••••••" required style={{ width: '94%', padding: '10px', borderRadius: '4px', border: '1px solid #cbd5e1', fontSize: '13px' }} />
          </div>

          <div>
            <label style={{ fontSize: '12px', fontWeight: 'bold', color: '#334155', display: 'block', marginBottom: '5px' }}>तुमचा अधिकृत हुद्दा (System Designation Roll):</label>
            <select value={loginForm.role} onChange={(e) => setLoginForm({ ...loginForm, role: e.target.value })} style={{ width: '100%', padding: '10px', borderRadius: '4px', border: '1px solid #cbd5e1', fontSize: '13px', background: '#fff' }}>
              <option value="ADMIN">1. Admin (मुख्य प्रशासक)</option>
              <option value="MANAGER">2. Manager (व्यवस्थापक)</option>
              <option value="CASHIER">3. Cashier (रोखपाल काउंटर)</option>
              <option value="CLERK">4. Clerk (लिपिक डेस्क)</option>
            </select>
          </div>

          
        <button type="submit" style={{ padding: '12px', background: '#0284c7', color: 'white', border: 'none', borderRadius: '4px', fontWeight: 'bold', cursor: 'pointer', fontSize: '14px', marginTop: '10px', boxShadow: '0 2px 4px rgba(2,132,199,0.2)' }}>सुरक्षित लॉगिन करा</button>
  );  </form></div>
     
)}

return (
  <div style={{ display: 'flex', minHeight: '100vh', background: '#e2e8f0', fontFamily: '"Segoe UI", Roboto, sans-serif' }}>

    {/* 📁 डाव्या बाजूचा डायनॅमिक सुरक्षा साइडबार */}
    <div style={{ width: '260px', background: '#1e293b', display: 'flex', flexDirection: 'column', boxShadow: '2px 0 8px rgba(0,0,0,0.1)' }}>
      <div style={{ padding: '18px 15px', background: '#0f172a', borderBottom: '1px solid #334155', textAlign: 'center' }}>
        <h4 style={{ margin: 0, fontSize: '13px', color: '#38bdf8', fontWeight: '700' }}>कोअर बँकिंग डॅशबोर्ड</h4>
        <small style={{ fontSize: '10px', color: '#94a3b8', display: 'block', marginTop: '2px' }}>हुद्दा: {currentUser.role} Node</small>
      </div>

      <div style={{ padding: '12px 8px', display: 'flex', flexDirection: 'column', gap: '2px', overflowY: 'auto', flex: 1 }}>
        <span style={{ fontSize: '10px', color: '#475569', fontWeight: 'bold', padding: '5px 10px', textTransform: 'uppercase' }}>अधिकृत ऑप्शन्स मेनू</span>
        {sidebarLink('home', 'Home Dashboard', '🏠')}

        {/* व्हाउचर मेनू फक्त कॅशियर, मॅनेजर आणि ॲडमिनलाच दिसणार */}
        {(currentUser.role === 'ADMIN' || currentUser.role === 'MANAGER' || currentUser.role === 'CASHIER') && (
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
        )}

        {sidebarLink('special_voucher', 'Special Voucher', '⭐')}
        {sidebarLink('quick_voucher', 'Quick Voucher', '⚡')}
        {sidebarLink('daily_collection', 'Daily Collection (Pigmy)', '💰')}
        {sidebarLink('printing_reports', 'Printing Reports', '🖨️')}
        {sidebarLink('account_opening', 'Account Opening (Ledgers)', '💳')}
        {sidebarLink('members', 'सभासद नोंदणी व KYC', '👤')}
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

    {/* 🖥️ उजव्या बाजूचा मुख्य वर्कस्पेस */}
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>

      {/* कडक टॉप हेडर बार सुरक्षित लॉगआऊट बटनसह */}
      <div style={{ background: '#0284c7', color: '#ffffff', padding: '10px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', boxShadow: '0 2px 4px rgba(0,0,0,0.08)' }}>
        <div>
          <h2 style={{ margin: 0, fontSize: '14px', fontWeight: '700' }}>सहकारी को-ऑपरेटिव्ह पतसंस्था व्यवस्थापन प्रणाली</h2>
          <small style={{ fontSize: '10.5px', opacity: 0.9 }}>चालू ऑपरेटर: {currentUser.full_name} (हुद्दा: {currentUser.role})</small>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
          <div style={{ textAlign: 'right', fontSize: '12px', fontWeight: '600', background: '#0369a1', padding: '5px 12px', borderRadius: '4px' }}>
            📅 तारीख: {todayDisplayDate} | {liveTime}
          </div>
          {/* 🚪 सुरक्षित लॉगआऊट बटन */}
          <button onClick={handleLogout} style={{ padding: '6px 12px', background: '#ef4444', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold', fontSize: '12px', boxShadow: '0 2px 4px rgba(239,68,68,0.2)' }}>
            🚪 सुरक्षित लॉगआऊट
          </button>
        </div>
      </div>

      {/* मुख्य कार्यक्षेत्र */}
      <div style={{ padding: '16px', overflowY: 'auto', flex: 1, boxSizing: 'border-box' }}>

        {activeTab === 'home' && (
          <div>
            <h3>📊 लाइव्ह ऑडिट डॅशबोर्ड सारांश मॅट्रिक्स</h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '12px', marginBottom: '20px' }}>
              {matrixCard("System Time / Status", liveTime, todayDisplayDate + " Live", "⏱️", "#e11d48")}
              {matrixCard("Cash In Hand / Bank", "₹ " + totalDeposits.toLocaleString('en-IN'), "Vault Liquidity Reserves", "🏦", "#0284c7")}
              {matrixCard("Deposit Masters Registry", accounts.length + " Accounts", "Savings / Pigmy Accounts", "💳", "#06b6d4")}
              {matrixCard("Loan Masters Node", "₹ " + totalLoanBalance.toLocaleString('en-IN'), "Total Active Files", "📈", "#84cc16")}
              {matrixCard("Total KYC Profiles", members.length + " Active", "Verified Member Profiles", "👤", "#f59e0b")}
              {matrixCard("Share Masters Capital", members.length + " Issued", "₹ " + totalShareCapital.toLocaleString('en-IN'), "🎫", "#f43f5e")}
            </div>
          </div>
        )}

        {activeTab === 'members' && allowedTabs.includes('members') && (
          <div style={{ background: 'white', padding: '20px', borderRadius: '8px' }}>
            <h3>👤 सभासद नोंदणी फॉर्म (KYC & Nominee Management)</h3>
            <form onSubmit={handleMemberSubmit} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              <input type="text" placeholder="पूर्ण नाव" required onChange={(e) => setMemberForm({...memberForm, full_name: e.target.value})} style={{ padding: '10px', borderRadius: '4px', border: '1px solid #cbd5e1' }} />
              <input type="text" placeholder="मोबाईल" required onChange={(e) => setMemberForm({...memberForm, mobile_number: e.target.value})} style={{ padding: '10px', borderRadius: '4px', border: '1px solid #cbd5e1' }} />
              <input type="text" placeholder="वारसदाराचे नाव (Nominee)" required onChange={(e) => setMemberForm({...memberForm, nominee_name: e.target.value})} style={{ padding: '10px', borderRadius: '4px', border: '1px solid #cbd5e1' }} />
              <input type="text" placeholder="वारसदार नातेसंबंध" required onChange={(e) => setMemberForm({...memberForm, nominee_relation: e.target.value})} style={{ padding: '10px', borderRadius: '4px', border: '1px solid #cbd5e1' }} />
              <button type="submit" style={{ gridColumn: '1/-1', padding: '12px', background: '#0284c7', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold' }}>सभासद जतन करा</button>
            </form>
          </div>
        )}

        {activeTab === 'account_opening' && allowedTabs.includes('account_opening') && (
          <div style={{ background: '#ffffff', padding: '20px', borderRadius: '6px', border: '1px solid #cbd5e1' }}>
            <h3>💳 नवीन ठेव खाते / लेजर उघडा (Advanced Bank Ledger Module)</h3>
            <form onSubmit={handleAccountSubmit} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              <select value={accountForm.member_id} onChange={(e) => setAccountForm({...accountForm, member_id: e.target.value})} style={{ padding: '10px', borderRadius: '4px', border: '1px solid #cbd5e1', background: 'white' }}>
                <option value="">-- सभासद निवडा --</option>
                {members.map(m => <option key={m.member_id} value={m.member_id}>{m.full_name}</option>)}
              </select>

              <select value={accountForm.account_type} onChange={(e) => setAccountForm({...accountForm, account_type: e.target.value})} style={{ padding: '10px', borderRadius: '4px', border: '1px solid #cbd5e1', background: 'white' }}>
                <option value="SAVINGS">1. Saving Account (बचत खाते)</option>
                <option value="PIGMY">2. Pigmy Account (दैनिक ठेव)</option>
                <option value="FD">14. FD Account (मुदत ठेव योजना)</option>
                <option value="RD">15. RD Account (आवर्ती ठेव योजना)</option>
              </select>

              <input type="number" placeholder="सुरुवातीची ठेव रक्कम (₹)" onChange={(e) => setAccountForm({...accountForm, initial_deposit: e.target.value})} style={{ padding: '10px', borderRadius: '4px', border: '1px solid #cbd5e1' }} />
              <button type="submit" style={{ padding: '10px', background: '#16a34a', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold' }}>खाते सुरक्षित उघडा</button>
            </form>
          </div>
        )}

      </div>
    </div>
  </div>
);
}

export default App;
