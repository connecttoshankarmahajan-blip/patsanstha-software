import { useState, useEffect } from 'react';
import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

function App() {
  const [activeTab, setActiveTab] = useState('members');
  const [members, setMembers] = useState([]);
  const [accounts, setAccounts] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [loans, setLoans] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');

  const [memberForm, setMemberForm] = useState({
    full_name: '', mobile_number: '', aadhaar_last4: '', pan_number: '', address: '', share_capital: ''
  });

  const [accountForm, setAccountForm] = useState({
    member_id: '', account_type: 'PIGMY', interest_rate: '6.0', initial_deposit: ''
  });

  const [txnForm, setTxnForm] = useState({
    account_id: '', transaction_type: 'CREDIT', amount: '', payment_mode: 'CASH', collected_by: '', remarks: ''
  });

  const [loanForm, setLoanForm] = useState({
    member_id: '', loan_type: 'PERSONAL', principal_amount: '', interest_rate: '12.0', tenure_months: '12'
  });

  const fetchAllData = async () => {
    try {
      const [mRes, aRes, tRes, lRes] = await Promise.all([
        axios.get(`${API_URL}/api/members`),
        axios.get(`${API_URL}/api/accounts`),
        axios.get(`${API_URL}/api/transactions`),
        axios.get(`${API_URL}/api/loans`)
      ]);
      setMembers(mRes.data);
      setAccounts(aRes.data);
      setTransactions(tRes.data);
      setLoans(lRes.data);
    } catch (err) {
      console.error('डेटा लोड करताना त्रुटी:', err);
    }
  };

  useEffect(() => {
    fetchAllData();
  }, []);

  // डॅशबोर्ड हिशोब
  const totalShareCapital = members.reduce((sum, m) => sum + parseFloat(m.share_capital || 0), 0);
  const totalDeposits = accounts.reduce((sum, a) => sum + parseFloat(a.balance || 0), 0);
  const totalLoanBalance = loans.reduce((sum, l) => sum + parseFloat(l.remaining_balance || 0), 0);
  const todayStr = new Date().toDateString();
  const todayCollection = transactions
    .filter((t) => t.transaction_type === 'CREDIT' && new Date(t.transaction_date).toDateString() === todayStr)
    .reduce((sum, t) => sum + parseFloat(t.amount || 0), 0);

  // सर्च फिल्टर
  const filteredMembers = members.filter(
    (m) => m.full_name.toLowerCase().includes(searchTerm.toLowerCase()) || m.mobile_number.includes(searchTerm)
  );
  const filteredAccounts = accounts.filter(
    (a) => a.full_name.toLowerCase().includes(searchTerm.toLowerCase()) || a.account_number.toLowerCase().includes(searchTerm.toLowerCase())
  );
  const filteredLoans = loans.filter(
    (l) => l.full_name.toLowerCase().includes(searchTerm.toLowerCase()) || l.loan_type.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleMemberSubmit = async (e) => {
    e.preventDefault();
    try {
      await axios.post(`${API_URL}/api/members`, memberForm);
      alert('नवीन सभासद यशस्वीरित्या नोंदवला गेला!');
      setMemberForm({ full_name: '', mobile_number: '', aadhaar_last4: '', pan_number: '', address: '', share_capital: '' });
      fetchAllData();
    } catch (err) {
      alert('नोंदणी अयशस्वी! मोबाईल नंबर तपासा.');
    }
  };

  const handleAccountSubmit = async (e) => {
    e.preventDefault();
    try {
      await axios.post(`${API_URL}/api/accounts`, accountForm);
      alert('नवीन खाते यशस्वीरित्या उघडले गेले!');
      setAccountForm({ member_id: '', account_type: 'PIGMY', interest_rate: '6.0', initial_deposit: '' });
      fetchAllData();
    } catch (err) {
      alert('खाते उघडताना त्रुटी आली!');
    }
  };

  const handleTxnSubmit = async (e) => {
    e.preventDefault();
    try {
      await axios.post(`${API_URL}/api/transactions`, txnForm);
      alert('व्यवहार यशस्वीरित्या पूर्ण झाला!');
      setTxnForm({ account_id: '', transaction_type: 'CREDIT', amount: '', payment_mode: 'CASH', collected_by: '', remarks: '' });
      fetchAllData();
    } catch (err) {
      alert(err.response?.data?.error || 'व्यवहार अयशस्वी!');
    }
  };

  const handleLoanSubmit = async (e) => {
    e.preventDefault();
    try {
      await axios.post(`${API_URL}/api/loans`, loanForm);
      alert('नवीन कर्ज मंजूर झाले आणि EMI गणना पूर्ण झाली!');
      setLoanForm({ member_id: '', loan_type: 'PERSONAL', principal_amount: '', interest_rate: '12.0', tenure_months: '12' });
      fetchAllData();
    } catch (err) {
      alert('कर्ज नोंदणी करताना त्रुटी आली!');
    }
  };

  const handlePayEmi = async (loan) => {
    const amt = prompt(`${loan.full_name} यांचा हप्ता (EMI: ₹${loan.emi_amount}) जमा करण्यासाठी रक्कम टाका:`, loan.emi_amount);
    if (!amt || isNaN(amt) || parseFloat(amt) <= 0) return;
    try {
      await axios.post(`${API_URL}/api/loans/${loan.loan_id}/pay`, { payment_amount: amt });
      alert('कर्ज हप्ता यशस्वीरित्या जमा झाला!');
      fetchAllData();
    } catch (err) {
      alert('हप्ता जमा करताना त्रुटी आली!');
    }
  };const cardStyle = (bg) => ({
    background: bg,
    color: 'white',
    padding: '16px',
    borderRadius: '10px',
    boxShadow: '0 2px 6px rgba(0,0,0,0.1)'
  });

  const tabStyle = (tab) => ({
    padding: '10px 16px',
    cursor: 'pointer',
    background: activeTab === tab ? '#007bff' : '#e0e0e0',
    color: activeTab === tab ? 'white' : '#333',
    border: 'none',
    borderRadius: '5px',
    fontWeight: 'bold'
  });

  return (
    <div style={{ padding: '20px', fontFamily: 'sans-serif', maxWidth: '1100px', margin: 'auto' }}>
      <h1>🏦 पतसंस्था मॅनेजमेंट सॉफ्टवेअर</h1>

      {/* मुख्य डॅशबोर्ड कार्ड्स (५ कार्ड्स) */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '12px', marginBottom: '25px' }}>
        <div style={cardStyle('#007bff')}>
          <div style={{ fontSize: '13px', opacity: 0.9 }}>एकूण सभासद</div>
          <div style={{ fontSize: '24px', fontWeight: 'bold', marginTop: '5px' }}>{members.length}</div>
        </div>
        <div style={cardStyle('#6f42c1')}>
          <div style={{ fontSize: '13px', opacity: 0.9 }}>एकूण भागभांडवल</div>
          <div style={{ fontSize: '24px', fontWeight: 'bold', marginTop: '5px' }}>₹ {totalShareCapital.toLocaleString('en-IN')}</div>
        </div>
        <div style={cardStyle('#28a745')}>
          <div style={{ fontSize: '13px', opacity: 0.9 }}>एकूण ठेवी शिल्लक</div>
          <div style={{ fontSize: '24px', fontWeight: 'bold', marginTop: '5px' }}>₹ {totalDeposits.toLocaleString('en-IN')}</div>
        </div>
        <div style={cardStyle('#dc3545')}>
          <div style={{ fontSize: '13px', opacity: 0.9 }}>एकूण कर्ज थकबाकी</div>
          <div style={{ fontSize: '24px', fontWeight: 'bold', marginTop: '5px' }}>₹ {totalLoanBalance.toLocaleString('en-IN')}</div>
        </div>
        <div style={cardStyle('#fd7e14')}>
          <div style={{ fontSize: '13px', opacity: 0.9 }}>आजची जमा रक्कम</div>
          <div style={{ fontSize: '24px', fontWeight: 'bold', marginTop: '5px' }}>₹ {todayCollection.toLocaleString('en-IN')}</div>
        </div>
      </div>

      {/* नेव्हिगेशन टॅब्स आणि सर्च बार */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px', marginBottom: '20px' }}>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <button style={tabStyle('members')} onClick={() => setActiveTab('members')}>१. सभासद ({members.length})</button>
          <button style={tabStyle('accounts')} onClick={() => setActiveTab('accounts')}>२. ठेव खाती ({accounts.length})</button>
          <button style={tabStyle('transactions')} onClick={() => setActiveTab('transactions')}>३. पिग्मी / जमा-खर्च</button>
          <button style={tabStyle('loans')} onClick={() => setActiveTab('loans')}>४. कर्ज वाटप व EMI ({loans.length})</button>
        </div>
        <input
          type="text"
          placeholder="🔍 नाव, मोबाईल किंवा खाते क्र. शोधा..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          style={{ padding: '9px 14px', width: '260px', borderRadius: '5px', border: '1px solid #ccc' }}
        />
      </div>

      {/* टॅब १: सभासद नोंदणी */}
      {activeTab === 'members' && (
        <div>
          <form onSubmit={handleMemberSubmit} style={{ display: 'grid', gap: '10px', marginBottom: '25px', background: '#f4f4f4', padding: '20px', borderRadius: '8px' }}>
            <h3>नवीन सभासद नोंदणी</h3>
            <input type="text" placeholder="पूर्ण नाव" required value={memberForm.full_name} onChange={(e) => setMemberForm({ ...memberForm, full_name: e.target.value })} style={{ padding: '8px' }} />
            <input type="text" placeholder="मोबाईल नंबर" required value={memberForm.mobile_number} onChange={(e) => setMemberForm({ ...memberForm, mobile_number: e.target.value })} style={{ padding: '8px' }} />
            <input type="text" placeholder="आधार शेवटचे ४ अंक" maxLength="4" value={memberForm.aadhaar_last4} onChange={(e) => setMemberForm({ ...memberForm, aadhaar_last4: e.target.value })} style={{ padding: '8px' }} />
            <input type="text" placeholder="पॅन नंबर (PAN)" maxLength="10" value={memberForm.pan_number} onChange={(e) => setMemberForm({ ...memberForm, pan_number: e.target.value })} style={{ padding: '8px' }} />
            <input type="text" placeholder="पत्ता" value={memberForm.address} onChange={(e) => setMemberForm({ ...memberForm, address: e.target.value })} style={{ padding: '8px' }} />
            <input type="number" placeholder="भागभांडवल रक्कम (₹)" value={memberForm.share_capital} onChange={(e) => setMemberForm({ ...memberForm, share_capital: e.target.value })} style={{ padding: '8px' }} />
            <button type="submit" style={{ padding: '10px', background: '#007bff', color: 'white', border: 'none', borderRadius: '5px', cursor: 'pointer' }}>सभासद जतन करा</button>
          </form>

          <table border="1" cellPadding="8" style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ background: '#007bff', color: 'white' }}>
                <th>ID</th><th>नाव</th><th>मोबाईल</th><th>पत्ता</th><th>भागभांडवल (₹)</th>
              </tr>
            </thead>
            <tbody>
              {filteredMembers.map((m) => (
                <tr key={m.member_id}>
                  <td>{m.member_id}</td><td>{m.full_name}</td><td>{m.mobile_number}</td><td>{m.address}</td><td>₹ {m.share_capital}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* टॅब २: नवीन खाते उघडणे */}
      {activeTab === 'accounts' && (
        <div>
          <form onSubmit={handleAccountSubmit} style={{ display: 'grid', gap: '10px', marginBottom: '25px', background: '#f4f4f4', padding: '20px', borderRadius: '8px' }}>
            <h3>सभासदाचे नवीन खाते उघडा (Savings / Pigmy / FD)</h3>
            <select required value={accountForm.member_id} onChange={(e) => setAccountForm({ ...accountForm, member_id: e.target.value })} style={{ padding: '8px' }}>
              <option value="">-- सभासद निवडा --</option>
              {members.map((m) => (
                <option key={m.member_id} value={m.member_id}>{m.full_name} ({m.mobile_number})</option>
              ))}
            </select>
            <select value={accountForm.account_type} onChange={(e) => setAccountForm({ ...accountForm, account_type: e.target.value })} style={{ padding: '8px' }}>
              <option value="PIGMY">पिग्मी खाते (Pigmy Daily Collection)</option>
              <option value="SAVINGS">बचत खाते (Savings)</option>
              <option value="FD">मुदत ठेव (Fixed Deposit)</option>
              <option value="RD">आवर्ती ठेव (Recurring Deposit)</option>
            </select>
            <input type="number" step="0.1" placeholder="व्याजदर (%)" value={accountForm.interest_rate} onChange={(e) => setAccountForm({ ...accountForm, interest_rate: e.target.value })} style={{ padding: '8px' }} />
            <input type="number" placeholder="सुरुवातीची जमा रक्कम (₹)" value={accountForm.initial_deposit} onChange={(e) => setAccountForm({ ...accountForm, initial_deposit: e.target.value })} style={{ padding: '8px' }} />
            <button type="submit" style={{ padding: '10px', background: '#28a745', color: 'white', border: 'none', borderRadius: '5px', cursor: 'pointer' }}>खाते उघडा</button>
          </form>

          <table border="1" cellPadding="8" style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ background: '#28a745', color: 'white' }}>
                <th>खाते क्र.</th><th>सभासद नाव</th><th>प्रकार</th><th>व्याजदर</th><th>शिल्लक रक्कम (₹)</th>
              </tr>
            </thead>
            <tbody>
              {filteredAccounts.map((a) => (
                <tr key={a.account_id}>
                  <td>{a.account_number}</td><td>{a.full_name}</td><td>{a.account_type}</td><td>{a.interest_rate}%</td><td><strong>₹ {a.balance}</strong></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* टॅब ३: दैनंदिन जमा-खर्च */}
      {activeTab === 'transactions' && (
        <div>
          <form onSubmit={handleTxnSubmit} style={{ display: 'grid', gap: '10px', marginBottom: '25px', background: '#f4f4f4', padding: '20px', borderRadius: '8px' }}>
            <h3>जमा / नावे व्यवहार (Pigmy & Cash Entry)</h3>
            <select required value={txnForm.account_id} onChange={(e) => setTxnForm({ ...txnForm, account_id: e.target.value })} style={{ padding: '8px' }}>
              <option value="">-- खाते निवडा --</option>
              {accounts.map((a) => (
                <option key={a.account_id} value={a.account_id}>{a.account_number} - {a.full_name} ({a.account_type}) [शिल्लक: ₹{a.balance}]</option>
              ))}
            </select>
            <select value={txnForm.transaction_type} onChange={(e) => setTxnForm({ ...txnForm, transaction_type: e.target.value })} style={{ padding: '8px' }}>
              <option value="CREDIT">जमा करणे (CREDIT / Deposit)</option>
              <option value="DEBIT">पैसे काढणे (DEBIT / Withdrawal)</option>
            </select>
            <input type="number" placeholder="रक्कम (₹)" required value={txnForm.amount} onChange={(e) => setTxnForm({ ...txnForm, amount: e.target.value })} style={{ padding: '8px' }} />
            <input type="text" placeholder="एजंट / क्लार्कचे नाव" value={txnForm.collected_by} onChange={(e) => setTxnForm({ ...txnForm, collected_by: e.target.value })} style={{ padding: '8px' }} />
            <input type="text" placeholder="शेरा (Remarks)" value={txnForm.remarks} onChange={(e) => setTxnForm({ ...txnForm, remarks: e.target.value })} style={{ padding: '8px' }} /><button type="submit" style={{ padding: '10px', background: '#17a2b8', color: 'white', border: 'none', borderRadius: '5px', cursor: 'pointer' }}>व्यवहार नोंदवा</button>
          </form>

          <h3>अलीकडील २५ व्यवहार</h3>
          <table border="1" cellPadding="8" style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ background: '#17a2b8', color: 'white' }}>
                <th>तारीख</th><th>खाते क्र.</th><th>सभासद</th><th>प्रकार</th><th>रक्कम (₹)</th><th>एजंट</th>
              </tr>
            </thead>
            <tbody>
              {transactions.map((t) => (
                <tr key={t.transaction_id}>
                  <td>{new Date(t.transaction_date).toLocaleDateString('mr-IN')}</td>
                  <td>{t.account_number}</td>
                  <td>{t.full_name}</td>
                  <td style={{ color: t.transaction_type === 'CREDIT' ? 'green' : 'red', fontWeight: 'bold' }}>
                    {t.transaction_type === 'CREDIT' ? 'जमा (+)' : 'नावे (-)'}
                  </td>
                  <td>₹ {t.amount}</td>
                  <td>{t.collected_by || '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {activeTab === 'loans' && (
        <div>
          <form onSubmit={handleLoanSubmit} style={{ display: 'grid', gap: '10px', marginBottom: '25px', background: '#f4f4f4', padding: '20px', borderRadius: '8px' }}>
            <h3>नवीन कर्ज वाटप (Loan Sanction)</h3>
            <select required value={loanForm.member_id} onChange={(e) => setLoanForm({ ...loanForm, member_id: e.target.value })} style={{ padding: '8px' }}>
              <option value="">-- कर्जदार सभासद निवडा --</option>
              {members.map((m) => (
                <option key={m.member_id} value={m.member_id}>{m.full_name} ({m.mobile_number})</option>
              ))}
            </select>
            <select value={loanForm.loan_type} onChange={(e) => setLoanForm({ ...loanForm, loan_type: e.target.value })} style={{ padding: '8px' }}>
              <option value="PERSONAL">वैयक्तिक कर्ज (Personal Loan)</option>
              <option value="GOLD">सोने तारण कर्ज (Gold Loan)</option>
              <option value="VEHICLE">वाहन कर्ज (Vehicle Loan)</option>
              <option value="BUSINESS">व्यवसाय कर्ज (Business Loan)</option>
            </select>
            <input type="number" placeholder="कर्ज रक्कम / मुद्दल (₹)" required value={loanForm.principal_amount} onChange={(e) => setLoanForm({ ...loanForm, principal_amount: e.target.value })} style={{ padding: '8px' }} />
            <input type="number" step="0.1" placeholder="वार्षिक व्याजदर (%)" required value={loanForm.interest_rate} onChange={(e) => setLoanForm({ ...loanForm, interest_rate: e.target.value })} style={{ padding: '8px' }} />
            <input type="number" placeholder="कालावधी (महिन्यांत, उदा. 12, 24)" required value={loanForm.tenure_months} onChange={(e) => setLoanForm({ ...loanForm, tenure_months: e.target.value })} style={{ padding: '8px' }} />
            <button type="submit" style={{ padding: '10px', background: '#dc3545', color: 'white', border: 'none', borderRadius: '5px', cursor: 'pointer' }}>कर्ज मंजूर करा</button>
          </form>

          <h3>मंजूर कर्जांची यादी व हप्ता वसुली</h3>
          <table border="1" cellPadding="8" style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ background: '#dc3545', color: 'white' }}>
                <th>कर्ज ID</th><th>सभासद</th><th>प्रकार</th><th>मुद्दल (₹)</th><th>व्याजदर</th><th>मासिक EMI</th><th>उरलेली थकबाकी</th><th>स्थिती / कृती</th>
              </tr>
            </thead>
            <tbody>
              {filteredLoans.map((l) => (
                <tr key={l.loan_id}>
                  <td>#{l.loan_id}</td>
                  <td>{l.full_name}</td>
                  <td>{l.loan_type}</td>
                  <td>₹ {l.principal_amount}</td>
                  <td>{l.interest_rate}%</td>
                  <td><strong>₹ {l.emi_amount}</strong></td>
                  <td style={{ color: '#dc3545', fontWeight: 'bold' }}>₹ {l.remaining_balance}</td>
                  <td>
                    {l.status === 'ONGOING' ? (
                      <button onClick={() => handlePayEmi(l)} style={{ padding: '5px 10px', background: '#28a745', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>
                        हप्ता जमा करा
                      </button>
                    ) : (
                      <span style={{ color: 'green', fontWeight: 'bold' }}>पूर्ण (CLOSED)</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default App;