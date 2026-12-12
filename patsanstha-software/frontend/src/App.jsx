import { useState, useEffect } from 'react';
import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

function App() {
  const [currentUser, setCurrentUser] = useState(() => {
    const saved = localStorage.getItem('patsanstha_user');
    return saved ? JSON.parse(saved) : null;
  });

  const [activeTab, setActiveTab] = useState('home');
  const [members, setMembers] = useState([]);
  const [accounts, setAccounts] = useState([]);
  const [daybookList, setDaybookList] = useState([]);
  const [loans, setLoans] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [daybookDate, setDaybookDate] = useState('2026-12-12');

  const [memberForm, setMemberForm] = useState({ full_name: '', mobile_number: '', aadhaar_last4: '', pan_number: '', address: '', share_capital: '', nominee_name: '', nominee_relation: '' });
  const [accountForm, setAccountForm] = useState({ member_id: '', account_type: 'SAVINGS', interest_rate: '6.0', initial_deposit: '' });
  const [txnForm, setTxnForm] = useState({ account_id: '', transaction_type: 'CREDIT', amount: '', payment_mode: 'CASH', remarks: '' });

  const fetchAllData = async () => {
    if (!currentUser) return;
    try {
      const [mRes, aRes, lRes] = await Promise.all([
        axios.get(API_URL + '/api/members'),
        axios.get(API_URL + '/api/accounts'),
        axios.get(API_URL + '/api/loans')
      ]);
      setMembers(mRes.data);
      setAccounts(aRes.data);
      setLoans(lRes.data);
    } catch (err) { console.error(err); }
  };

  useEffect(() => { fetchAllData(); }, [currentUser]);

  const handleMemberSubmit = async (e) => {
    e.preventDefault();
    await axios.post(API_URL + '/api/members', memberForm);
    alert('केवायसी आणि नॉमिनीसह सभासद जतन झाला!');
    fetchAllData();
  };

  const handleAccountSubmit = async (e) => {
    e.preventDefault();
    await axios.post(API_URL + '/api/accounts', accountForm);
    alert('नवीन लेजर खाते उघडले गेले!');
    fetchAllData();
  };

  const totalDeposits = accounts.reduce((sum, a) => sum + parseFloat(a.balance || 0), 0);
  const totalLoanBalance = loans.reduce((sum, l) => sum + parseFloat(l.remaining_balance || 0), 0);

  const cardBoxStyle = (bgColor) => ({
    background: '#ffffff', borderLeft: `5px solid ${bgColor}`, padding: '16px',
    borderRadius: '8px', boxShadow: '0 2px 4px rgba(0,0,0,0.06)',
    display: 'flex', flexDirection: 'column', justifyContent: 'space-between', minHeight: '90px'
  });

  const sidebarBtnStyle = (tab) => ({
    padding: '10px 14px', textAlign: 'left', background: activeTab === tab ? '#0284c7' : 'transparent',
    color: activeTab === tab ? '#ffffff' : '#94a3b8', border: 'none', borderRadius: '4px', cursor: 'pointer', fontSize: '13px'
  });

  if (!currentUser) {
    return (
      <div style={{ maxWidth: '400px', margin: '100px auto', padding: '30px', background: '#ffffff', borderRadius: '8px', boxShadow: '0 4px 12px rgba(0,0,0,0.1)', fontFamily: 'sans-serif' }}>
        <h2 style={{ textAlign: 'center', marginBottom: '20px' }}>🏦 सावता CBS - प्रगत लॉगिन</h2>
        <button onClick={() => setCurrentUser({ full_name: 'MISS.SAROJA VISHNU JADHAV', role: 'ADMIN' })} style={{ width: '100%', padding: '12px', background: '#0284c7', color: 'white', border: 'none', borderRadius: '4px', fontWeight: 'bold', cursor: 'pointer' }}>डॅशबोर्ड उघडा</button>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', minHeight: '100vh', fontFamily: 'sans-serif', background: '#f1f5f9', color: '#1e293b' }}>
      
      {/* साइडबार लेआउट */}
      <div style={{ width: '260px', background: '#1e293b', color: '#ffffff', display: 'flex', flexDirection: 'column', overflowY: 'auto' }}>
        <div style={{ padding: '16px', background: '#0f172a', textAlign: 'center', borderBottom: '1px solid #334155' }}>
          <h4 style={{ margin: 0, fontSize: '13px', color: '#38bdf8' }}>SHREE SOMESHWAR CBS</h4>
          <small style={{ fontSize: '10px', color: '#94a3b8' }}>Level: 1 MANAGEMENT NODE</small>
        </div>
        <div style={{ padding: '12px 8px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
          <button onClick={() => setActiveTab('home')} style={sidebarBtnStyle('home')}>🏠 डॅशबोर्ड मुख्य स्क्रीन</button>
          <button onClick={() => setActiveTab('members')} style={sidebarBtnStyle('members')}>👤 सभासद नोंदणी व KYC</button>
          <button onClick={() => setActiveTab('accounts')} style={sidebarBtnStyle('accounts')}>💳 ठेव खाती लेजर्स (Accounts)</button>
          <button onClick={() => setActiveTab('transactions')} style={sidebarBtnStyle('transactions')}>🔄 Select Ledger (जमा-खर्च)</button>
        </div>
      </div>

      {/* मुख्य स्क्रीन */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
        <div style={{ background: '#0284c7', color: '#ffffff', padding: '15px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <h3 style={{ margin: 0, fontSize: '15px' }}>SHREE SOMESHWAR MAHILA GRAMIN SAHAKARI PATSANSTHA</h3>
            <small style={{ fontSize: '11px' }}>Branch: GHATNANDUR Node</small>
          </div>
          <div style={{ fontSize: '13px', background: '#0369a1', padding: '6px 12px', borderRadius: '4px' }}>📅 12/12/2026</div>
        </div>

        <div style={{ padding: '20px', flex: 1 }}>
          {activeTab === 'home' && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px' }}>
              <div style={cardBoxStyle('#e11d48')}><div><strong>Welcome</strong><br/><small>MISS.SAROJA VISHNU</small></div><h4>Active 🟢</h4></div>
              <div style={cardBoxStyle('#0284c7')}><div><strong>Cash In Hand</strong><br/><small>Reserve Vault</small></div><h4>₹ {totalDeposits.toLocaleString('en-IN')}</h4></div>
              <div style={cardBoxStyle('#16a34a')}><div><strong>CLR Ratio</strong><br/><small>Security Percent</small></div><h4>14.5%</h4></div>
              <div style={cardBoxStyle('#7c3aed')}><div><strong>SLR Ratio</strong><br/><small>Safe Investments</small></div><h4>22.1%</h4></div>
              <div style={cardBoxStyle('#f59e0b')}><div><strong>Total KYC Status</strong><br/><small>Verified Member Profiles</small></div><h4>{members.length}</h4></div>
              <div style={cardBoxStyle('#2563eb')}><div><strong>Deposit Masters</strong><br/><small>Active Ledger Accounts</small></div><h4>{accounts.length}</h4></div>
              <div style={cardBoxStyle('#db2777')}><div><strong>Loan Masters</strong><br/><small>Total Outstandings</small></div><h4>₹ {totalLoanBalance.toLocaleString('en-IN')}</h4></div>
            </div>
          )}

          {activeTab === 'members' && (
            <div style={{ background: 'white', padding: '20px', borderRadius: '8px' }}>
              <h3>👤 सभासद नोंदणी फॉर्म (KYC & Nominee Management)</h3>
              <form onSubmit={handleMemberSubmit} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <input type="text" placeholder="पूर्ण नाव" required onChange={(e) => setMemberForm({...memberForm, full_name: e.target.value})} style={{ padding: '10px' }} />
                <input type="text" placeholder="मोबाईल" required onChange={(e) => setMemberForm({...memberForm, mobile_number: e.target.value})} style={{ padding: '10px' }} />
                <input type="text" placeholder="वारसदाराचे नाव (Nominee)" required onChange={(e) => setMemberForm({...memberForm, nominee_name: e.target.value})} style={{ padding: '10px' }} />
                <input type="text" placeholder="वारसदार नातेसंबंध" required onChange={(e) => setMemberForm({...memberForm, nominee_relation: e.target.value})} style={{ padding: '10px' }} />
                <button type="submit" style={{ gridColumn: '1/-1', padding: '12px', background: '#0284c7', color: 'white', border: 'none', cursor: 'pointer' }}>सभासद जतन करा</button>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default App;
