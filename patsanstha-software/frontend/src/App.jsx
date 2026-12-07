import { useState, useEffect } from 'react';
import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

function App() {
  const [currentUser, setCurrentUser] = useState(() => {
    const saved = localStorage.getItem('patsanstha_user');
    return saved ? JSON.parse(saved) : null;
  });

  const [loginForm, setLoginForm] = useState({ username: '', password: '' });
  const [activeTab, setActiveTab] = useState('');
  const [members, setMembers] = useState([]);
  const [accounts, setAccounts] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [loans, setLoans] = useState([]);
  const [staffUsers, setStaffUsers] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [daybookDate, setDaybookDate] = useState(() => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' }));


  // मासिक रिपोर्ट शोधण्यासाठी फिल्टर स्टेट
  const [monthlyFilter, setMonthlyFilter] = useState(() => {
    const d = new Date();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    return d.getFullYear() + '-' + month;
  });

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
  const [staffForm, setStaffForm] = useState({
    full_name: '', username: '', password: '', role: 'CLERK'
  });
  // रोलनुसार उपलब्ध टॅब्स ठरवणे
  const getAllowedTabs = (role) => {
    if (role === 'ADMIN') return ['members', 'accounts', 'transactions', 'daybook', 'monthly_reports', 'loans', 'staff'];
    if (role === 'MANAGER') return ['members', 'accounts', 'transactions', 'daybook', 'monthly_reports', 'loans'];
    if (role === 'CLERK') return ['members', 'accounts'];
    if (role === 'CASHIER') return ['transactions', 'daybook', 'loans'];
    return [];
  };

  const fetchAllData = async () => {
    if (!currentUser) return;
    try {
      const [mRes, aRes, tRes, lRes] = await Promise.all([
        axios.get(API_URL + '/api/members'),
        axios.get(API_URL + '/api/accounts'),
        axios.get(API_URL + '/api/transactions'),
        axios.get(API_URL + '/api/loans')
      ]);
      setMembers(mRes.data);
      setAccounts(aRes.data);
      setTransactions(tRes.data);
      setLoans(lRes.data);

      if (currentUser.role === 'ADMIN') {
        const uRes = await axios.get(API_URL + '/api/users');
        setStaffUsers(uRes.data);
      }
    } catch (err) {
      console.error('डेटा लोड करताना त्रुटी:', err);
    }
  };

  // भारतीय प्रमाणवेळेनुसार (IST) तारीख ट्रॅकर
  const getTodayIST = () => {
    return new Date().toLocaleDateString('en-GB', { 
      timeZone: 'Asia/Kolkata',
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    }).replace(/\//g, '-');
  };

  const [todayDisplayDate, setTodayDisplayDate] = useState(getTodayIST());

  useEffect(() => {
    if (currentUser) {
      const allowed = getAllowedTabs(currentUser.role);
      if (!allowed.includes(activeTab)) {
        setActiveTab(allowed[0]);
      }
      fetchAllData();
    }
  }, [currentUser]);

  // रात्री १२ वाजता तारीख आपोआप बदलून रीफ्रेश होण्याचे लॉजिक
  useEffect(() => {
    const timer = setInterval(() => {
      const latestDate = getTodayIST();
      if (latestDate !== todayDisplayDate) {
        setTodayDisplayDate(latestDate);
        setDaybookDate(new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' }));
        fetchAllData(); 
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [todayDisplayDate]);

  const handleLogin = async (e) => {
    e.preventDefault();
    try {
      const res = await axios.post(API_URL + '/api/login', loginForm);
      setCurrentUser(res.data.user);
      localStorage.setItem('patsanstha_user', JSON.stringify(res.data.user));
      setLoginForm({ username: '', password: '' });
    } catch (err) {
      alert(err.response?.data?.error || 'लॉगिन अयशस्वी!');
    }
  };

  const handleLogout = () => {
    setCurrentUser(null);
    localStorage.removeItem('patsanstha_user');
  };

  // डॅशबोर्डवरील बेरीज नियम
  const totalShareCapital = members.reduce((sum, m) => sum + parseFloat(m.share_capital || 0), 0);
  const totalDeposits = accounts.reduce((sum, a) => sum + parseFloat(a.balance || 0), 0);
  const totalLoanBalance = loans.reduce((sum, l) => sum + parseFloat(l.remaining_balance || 0), 0);
  
  const todayCollection = transactions
    .filter((t) => {
      if (t.transaction_type !== 'CREDIT') return false;
      const txnDateIST = new Date(t.transaction_date).toLocaleDateString('en-GB', { 
        timeZone: 'Asia/Kolkata',
        day: '2-digit',
        month: '2-digit',
        year: 'numeric'
      }).replace(/\//g, '-');
      return txnDateIST === todayDisplayDate;
    })
    .reduce((sum, t) => sum + parseFloat(t.amount || 0), 0);

  const todayDebitTotal = transactions
    .filter((t) => {
      if (t.transaction_type !== 'DEBIT') return false;
      const txnDateIST = new Date(t.transaction_date).toLocaleDateString('en-GB', { 
        timeZone: 'Asia/Kolkata',
        day: '2-digit',
        month: '2-digit',
        year: 'numeric'
      }).replace(/\//g, '-');
      return txnDateIST === todayDisplayDate;
    })
    .reduce((sum, t) => sum + parseFloat(t.amount || 0), 0);

  // ग्लोबल सर्च फिल्टर (नाव, मोबाईल, KYC)
  const filteredMembers = members.filter(
    (m) => m.full_name.toLowerCase().includes(searchTerm.toLowerCase()) || 
           m.mobile_number.includes(searchTerm) || 
           (m.kyc_number && m.kyc_number.toString().includes(searchTerm))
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
      await axios.post(API_URL + '/api/members', memberForm);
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
      await axios.post(API_URL + '/api/accounts', accountForm);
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
      await axios.post(API_URL + '/api/transactions', txnForm);
      alert('व्यवहार यशस्वीरित्या पूर्ण झाला!');
      setTxnForm({ account_id: '', transaction_type: 'CREDIT', amount: '', payment_mode: 'CASH', collected_by: currentUser.full_name, remarks: '' });
      fetchAllData();
    } catch (err) {
      alert(err.response?.data?.error || 'व्यवहार अयशस्वी!');
    }
  };

  const handleLoanSubmit = async (e) => {
    e.preventDefault();
    try {
      await axios.post(API_URL + '/api/loans', loanForm);
      alert('नवीन कर्ज मंजूर झाले आणि EMI गणना पूर्ण झाली!');
      setLoanForm({ member_id: '', loan_type: 'PERSONAL', principal_amount: '', interest_rate: '12.0', tenure_months: '12' });
      fetchAllData();
    } catch (err) {
      alert('कर्ज नोंदणी करताना त्रुटी आली!');
    }
  };

  const handlePayEmi = async (loan) => {
    const amt = prompt(loan.full_name + ' यांचा हप्ता (EMI: ₹' + loan.emi_amount + ') जमा करण्यासाठी रक्कम टाका:', loan.emi_amount);
    if (!amt || isNaN(amt) || parseFloat(amt) <= 0) return;
    try {
      await axios.post(API_URL + '/api/loans/' + loan.loan_id + '/pay', { payment_amount: amt });
      alert('कर्ज हप्ता यशस्वीरित्या जमा झाला!');
      fetchAllData();
    } catch (err) {
      alert('हप्ता जमा करताना त्रुटी आली!');
    }
  };

  const handleStaffSubmit = async (e) => {
    e.preventDefault();
    try {
      await axios.post(API_URL + '/api/users', staffForm);
      alert('नवीन स्टाफ युजर यशस्वीरित्या तयार केला गेला!');
      setStaffForm({ full_name: '', username: '', password: '', role: 'CLERK' });
      fetchAllData();
    } catch (err) {
      alert(err.response?.data?.error || 'युजर तयार करताना त्रुटी!');
    }
  };

  const handleDeleteStaff = async (id) => {
    if (!window.confirm('तुम्हाला हा स्टाफ युजर कायमचा काढायचा आहे का?')) return;
    try {
      await axios.delete(API_URL + '/api/users/' + id);
      alert('स्टाफ युजर काढला गेला!');
      fetchAllData();
    } catch (err) {
      alert('डिलीट करताना त्रुटी आली!');
    }
  };

  const printReceipt = (t) => {
    const w = window.open('', '_blank', 'width=420,height=550');
    w.document.write(
      '<div style="font-family: sans-serif; padding: 20px; border: 2px solid #333; max-width: 350px; margin: auto;">' +
        '<h2 style="text-align: center; margin-bottom: 5px;">🏦 नागरी सहकारी पतसंस्था</h2>' +
        '<p style="text-align: center; font-size: 12px; margin-top: 0;">व्यवहार पावती (Transaction Receipt)</p>' +
        '<hr/>' +
        '<p><strong>पावती क्र.:</strong> #' + t.transaction_id + '</p>' +
        '<p><strong>तारीख:</strong> ' + new Date(t.transaction_date).toLocaleDateString('en-GB', {timeZone: 'Asia/Kolkata'}).replace(/\//g, '-') + '</p>' +
        '<p><strong>खाते क्र.:</strong> ' + t.account_number + ' (' + t.account_type + ')</p>' +
        '<p><strong>सभासद नाव:</strong> ' + t.full_name + '</p>' +
        '<p><strong>व्यवहार प्रकार:</strong> ' + (t.transaction_type === 'CREDIT' ? 'Credit (जमा)' : 'Debit (नावे)') + '</p>' +
        '<h3 style="background: #f4f4f4; padding: 10px; text-align: center;">रक्कम: ₹ ' + t.amount + '</h3>' +
        '<hr/>' +
        '<p style="font-size: 12px; text-align: center; margin-top: 20px;">कॅशियर / क्लार्क सही: ______________</p>' +
      '</div>'
    );
    w.document.close();
    w.print();
  };
  
  const [daybookList, setDaybookList] = useState([]);

    // सुधारित डे बुक डेटा फिचिंग लॉजिक (तारीख फॉरमॅट फिक्स)
  const fetchDaybook = async (selectedDate) => {
    try {
      // जर तारीख DD-MM-YYYY असेल तर ती YYYY-MM-DD मध्ये बदलून API ला पाठवणे
      let formattedDate = selectedDate;
      if (selectedDate.includes('-') && selectedDate.split('-')[0].length === 2) {
        const parts = selectedDate.split('-');
        formattedDate = parts[2] + '-' + parts[1] + '-' + parts[0];
      }
      
      const res = await axios.get(API_URL + '/api/daybook?date=' + formattedDate);
      setDaybookList(res.data);
    } catch (err) {
      console.error('Daybook लोड करताना त्रुटी:', err);
    }
  };

  };

  useEffect(() => {
    if (currentUser && activeTab === 'daybook') {
      fetchDaybook(daybookDate);
    }
  }, [activeTab, daybookDate, currentUser]);

  const dayCredit = daybookList.filter((t) => t.transaction_type === 'CREDIT').reduce((s, t) => s + parseFloat(t.amount || 0), 0);
  const dayDebit = daybookList.filter((t) => t.transaction_type === 'DEBIT').reduce((s, t) => s + parseFloat(t.amount || 0), 0);

  const printDaybook = () => {
    const w = window.open('', '_blank', 'width=800,height=600');
    let rowsHtml = '';
    daybookList.forEach((t, i) => {
      rowsHtml += '<tr>' +
        '<td>' + (i + 1) + '</td>' +
        '<td>' + t.account_number + '</td>' +
        '<td>' + t.full_name + '</td>' +
        '<td>' + (t.remarks || t.account_type) + '</td>' +
        '<td style="color:green;">' + (t.transaction_type === 'CREDIT' ? '₹ ' + t.amount : '-') + '</td>' +
        '<td style="color:red;">' + (t.transaction_type === 'DEBIT' ? '₹ ' + t.amount : '-') + '</td>' +
        '</tr>';
    });

    w.document.write(
      '<div style="font-family: sans-serif; padding: 20px;">' +
        '<h2 style="text-align: center; margin-bottom: 5px;">🏦 नागरी सहकारी पतसंस्था - रोजकीर्द (Day Book)</h2>' +
        '<p style="text-align: center;"><strong>तारीख:</strong> ' + new Date(daybookDate).toLocaleDateString('en-GB', {timeZone: 'Asia/Kolkata'}).replace(/\//g, '-') + '</p>' +
        '<table border="1" cellpadding="8" style="width: 100%; border-collapse: collapse; text-align: left; font-size: 13px;">' +
          '<thead>' +
            '<tr style="background: #eee;">' +
              '<th>अ.क्र.</th><th>खाते क्र.</th><th>सभासद नाव</th><th>तपशील</th><th>जमा (Credit)</th><th>नावे (Debit)</th>' +
            '</tr>' +
          '</thead>' +
          '<tbody>' + rowsHtml + '</tbody>' +
          '<tfoot>' +
            '<tr style="font-weight: bold; background: #f9f9f9;">' +
              '<td colspan="4" style="text-align: right;">एकूण बेरीज:</td>' +
              '<td style="color: green;">₹ ' + dayCredit.toLocaleString('en-IN') + '</td>' +
              '<td style="color: red;">₹ ' + dayDebit.toLocaleString('en-IN') + '</td>' +
            '</tr>' +
          '</tfoot>' +
        '</table>' +
        '<h3 style="text-align: right; margin-top: 15px;">निव्वळ शिल्लक (Net Cash): ₹ ' + (dayCredit - dayDebit).toLocaleString('en-IN') + '</h3>' +
        '<p style="margin-top: 40px; display: flex; justify-content: space-between;">' +
          '<span>कॅशियर सही: ______________</span>' +
          '<span>मॅनेजर सही: ______________</span>' +
        '</p>' +
      '</div>'
    );
    w.document.close();
    w.print();
  };

  const printMonthlyReport = () => {
    const w = window.open('', '_blank', 'width=900,height=600');
    const parts = monthlyFilter.split('-');
    const year = parts[0];
    const month = parts[1];
    
    const monthlyTxns = transactions.filter((t) => {
      const d = new Date(t.transaction_date);
      return d.getFullYear() === parseInt(year) && String(d.getMonth() + 1).padStart(2, '0') === month;
    });

    const mCredit = monthlyTxns.filter((t) => t.transaction_type === 'CREDIT').reduce((s, t) => s + parseFloat(t.amount || 0), 0);
    const mDebit = monthlyTxns.filter((t) => t.transaction_type === 'DEBIT').reduce((s, t) => s + parseFloat(t.amount || 0), 0);

    let rowsHtml = '';
    monthlyTxns.forEach((t, i) => {
      rowsHtml += '<tr>' +
        '<td>' + (i + 1) + '</td>' +
        '<td>' + new Date(t.transaction_date).toLocaleDateString('en-GB', {timeZone: 'Asia/Kolkata'}).replace(/\//g, '-') + '</td>' +
        '<td>' + t.account_number + '</td>' +
        '<td>' + t.full_name + '</td>' +
        '<td>' + t.account_type + '</td>' +
        '<td style="color:green;">' + (t.transaction_type === 'CREDIT' ? '₹ ' + t.amount : '-') + '</td>' +
        '<td style="color:red;">' + (t.transaction_type === 'DEBIT' ? '₹ ' + t.amount : '-') + '</td>' +
        '</tr>';
    });

    w.document.write(
      '<div style="font-family: sans-serif; padding: 20px;">' +
        '<h2 style="text-align: center; margin-bottom: 5px;">🏦 नागरी सहकारी पतसंस्था - मासिक रिपोर्ट (Monthly Report)</h2>' +
        '<p style="text-align: center;"><strong>महिना:</strong> ' + month + '-' + year + '</p>' +
        '<table border="1" cellpadding="8" style="width: 100%; border-collapse: collapse; text-align: left; font-size: 13px;">' +
          '<thead>' +
            '<tr style="background: #eee;">' +
              '<th>अ.क्र.</th><th>तारीख</th><th>खाते क्र.</th><th>सभासद नाव</th><th>खाते प्रकार</th><th>Credit (जमा)</th><th>Debit (नावे)</th>' +
            '</tr>' +
          '</thead>' +
          '<tbody>' + rowsHtml + '</tbody>' +
          '<tfoot>' +
            '<tr style="font-weight: bold; background: #f9f9f9;">' +
              '<td colspan="5" style="text-align: right;">एकूण मासिक बेरीज:</td>' +
              '<td style="color: green;">₹ ' + mCredit.toLocaleString('en-IN') + '</td>' +
              '<td style="color: red;">₹ ' + mDebit.toLocaleString('en-IN') + '</td>' +
            '</tr>' +
          '</tfoot>' +
        '</table>' +
        '<h3 style="text-align: right; margin-top: 15px;">मासिक निव्वळ शिल्लक: ₹ ' + (mCredit - mDebit).toLocaleString('en-IN') + '</h3>' +
      '</div>'
    );
    w.document.close();
    w.print();
  };

  if (!currentUser) {
    return (
      <div style={{ maxWidth: '400px', margin: '80px auto', padding: '30px', border: '1px solid #ddd', borderRadius: '10px', fontFamily: 'sans-serif', boxShadow: '0 4px 10px rgba(0,0,0,0.1)' }}>
        <h2 style={{ textAlign: 'center', marginBottom: '20px' }}>🏦 पतसंस्था स्टाफ लॉगिन</h2>
        <form onSubmit={handleLogin} style={{ display: 'grid', gap: '15px' }}>
          <input type="text" placeholder="युजरनेम (Username)" required value={loginForm.username} onChange={(e) => setLoginForm({ ...loginForm, username: e.target.value })} style={{ padding: '10px', borderRadius: '5px', border: '1px solid #ccc' }} />
          <input type="password" placeholder="पासवर्ड (Password)" required value={loginForm.password} onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })} style={{ padding: '10px', borderRadius: '5px', border: '1px solid #ccc' }} />
          <button type="submit" style={{ padding: '12px', background: '#007bff', color: 'white', border: 'none', borderRadius: '5px', fontWeight: 'bold', cursor: 'pointer' }}>लॉगिन करा</button>
        </form>
        <p style={{ fontSize: '12px', color: '#666', marginTop: '15px', textAlign: 'center' }}>
          Default Admin: <strong>admin</strong> / <strong>admin123</strong>
        </p>
      </div>
    );
  }

  const allowedTabs = getAllowedTabs(currentUser.role);
  const cardStyle = (bg) => ({ background: bg, color: 'white', padding: '12px', borderRadius: '8px', boxShadow: '0 2px 4px rgba(0,0,0,0.1)' });
  const tabStyle = (tab) => ({
    padding: '12px 16px', cursor: 'pointer',
    background: activeTab === tab ? '#38bdf8' : 'transparent',
    color: activeTab === tab ? '#0f172a' : '#94a3b8',
    border: 'none', borderRadius: '6px', fontWeight: 'bold', textAlign: 'left',
    width: '100%', display: 'flex', alignItems: 'center', gap: '10px', transition: '0.3s'
  });

  return (
    <div style={{ display: 'flex', minHeight: '100vh', fontFamily: 'sans-serif', background: '#f8f9fa' }}>
      
      {/* 📁 डाव्या बाजूचा कडक वित्तीय साइडबार */}
      <div style={{ width: '290px', background: '#1e293b', color: 'white', display: 'flex', flexDirection: 'column', boxShadow: '2px 0 10px rgba(0,0,0,0.1)', overflowY: 'auto' }}>
        <div style={{ padding: '20px', borderBottom: '1px solid #334155', textAlign: 'center' }}>
          <h2 style={{ margin: 0, fontSize: '20px', fontWeight: 'bold', letterSpacing: '0.5px' }}>🏦 सावता CBS</h2>
          <small style={{ color: '#94a3b8', fontSize: '12px' }}>पतसंस्था मॅनेजमेंट सिस्टीम</small>
        </div>

        <div style={{ padding: '15px 10px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
          {allowedTabs.includes('members') && (
            <button style={tabStyle('members')} onClick={() => setActiveTab('members')}>
              👤 १. सभासद व्यवस्थापन ({members.length})
            </button>
          )}
          {allowedTabs.includes('accounts') && (
            <button style={tabStyle('accounts')} onClick={() => setActiveTab('accounts')}>
              💳 २. ठेव खाती ({accounts.length})
            </button>
          )}
          {allowedTabs.includes('transactions') && (
            <button style={tabStyle('transactions')} onClick={() => setActiveTab('transactions')}>
              🔄 ३. Select Ledger (जमा-खर्च)
            </button>
          )}
          {allowedTabs.includes('loans') && (
            <button style={tabStyle('loans')} onClick={() => setActiveTab('loans')}>
              📈 ४. कर्ज वाटप व EMI ({loans.length})
            </button>
          )}
          {allowedTabs.includes('daybook') && (
            <button style={tabStyle('daybook')} onClick={() => setActiveTab('daybook')}>
              📒 ५. Daily Reports (रोजकीर्द)
            </button>
          )}
          {allowedTabs.includes('monthly_reports') && (
            <button style={tabStyle('monthly_reports')} onClick={() => setActiveTab('monthly_reports')}>
              📅 ६. Monthly Reports (मासिक)
            </button>
          )}
                    {allowedTabs.includes('staff') && (
            <button style={tabStyle('staff')} onClick={() => setActiveTab('staff')}>
              👥 ७. स्टाफ व्यवस्थापन
            </button>
          )}
        </div>

        {/* वित्तीय लाइव्ह आकडे सारांश साइडबार मध्ये खाली */}
        <div style={{ padding: '15px', display: 'flex', flexDirection: 'column', gap: '12px', flex: 1, borderTop: '1px solid #334155', background: '#0f172a' }}>
          <h4 style={{ margin: '0', color: '#94a3b8', textTransform: 'uppercase', fontSize: '11px', letterSpacing: '0.5px' }}>वित्तीय सारांश (Live Stats)</h4>
          <div style={cardStyle('#0284c7')}><div style={{ fontSize: '11px', opacity: 0.9 }}>एकूण सभासद</div><div style={{ fontSize: '18px', fontWeight: 'bold', marginTop: '2px' }}>{members.length}</div></div>
          <div style={cardStyle('#7c3aed')}><div style={{ fontSize: '11px', opacity: 0.9 }}>एकूण भागभांडवल</div><div style={{ fontSize: '18px', fontWeight: 'bold', marginTop: '2px' }}>₹ {totalShareCapital.toLocaleString('en-IN')}</div></div>
          <div style={cardStyle('#16a34a')}><div style={{ fontSize: '11px', opacity: 0.9 }}>एकूण ठेवी शिल्लक</div><div style={{ fontSize: '18px', fontWeight: 'bold', marginTop: '2px' }}>₹ {totalDeposits.toLocaleString('en-IN')}</div></div>
          <div style={cardStyle('#dc2626')}><div style={{ fontSize: '11px', opacity: 0.9 }}>एकूण कर्ज थकबाकी</div><div style={{ fontSize: '18px', fontWeight: 'bold', marginTop: '2px' }}>₹ {totalLoanBalance.toLocaleString('en-IN')}</div></div>
          <div style={cardStyle('#ea580c')}><div style={{ fontSize: '11px', opacity: 0.9 }}>आजची जमा रक्कम</div><div style={{ fontSize: '18px', fontWeight: 'bold', marginTop: '2px' }}>₹ {todayCollection.toLocaleString('en-IN')}</div></div>
          <div style={cardStyle('#be123c')}><div style={{ fontSize: '11px', opacity: 0.9 }}>आजची नावे (खर्च) रक्कम</div><div style={{ fontSize: '18px', fontWeight: 'bold', marginTop: '2px' }}>₹ {todayDebitTotal.toLocaleString('en-IN')}</div></div>
        </div>
      </div>

      {/* 🖥️ उजव्या बाजूचा मुख्य कंटेंट विभाग */}
      <div style={{ flex: 1, padding: '25px', overflowY: 'auto', boxSizing: 'border-box' }}>
        
        {/* टॉप बार: चालू तारीख आणि लॉगआऊट */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '25px', background: 'white', padding: '15px 20px', borderRadius: '10px', boxShadow: '0 1px 3px rgba(0,0,0,0.05)' }}>
          <div>
            <h2 style={{ margin: 0, color: '#1e293b', fontSize: '20px' }}>📊 पतसंस्था डॅशबोर्ड व्यवस्थापन</h2>
            <span style={{ color: '#64748b', fontSize: '13px' }}>लॉगिन युझर: <strong>{currentUser.full_name} ({currentUser.role})</strong></span>
          </div>
          
          <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
            <div style={{ background: '#f1f5f9', padding: '8px 14px', borderRadius: '8px', fontSize: '13px', color: '#334155', fontWeight: 'bold', border: '1px solid #e2e8f0' }}>
              📅 आजची तारीख: {todayDisplayDate}
            </div>
            <button onClick={handleLogout} style={{ padding: '9px 16px', background: '#ef4444', color: 'white', border: 'none', borderRadius: '8px', fontWeight: 'bold', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', boxShadow: '0 2px 4px rgba(239,68,68,0.2)' }}>
              🚪 लॉगआऊट
            </button>
          </div>
        </div>

        {/* सर्च बार */}
        <div style={{ marginBottom: '20px', display: 'flex', justifyContent: 'flex-end' }}>
          <input 
            type="text" 
            placeholder="🔍 नाव, मोबाईल, KYC किंवा खाते क्र. शोधा..." 
            value={searchTerm} 
            onChange={(e) => setSearchTerm(e.target.value)} 
            style={{ padding: '10px 16px', width: '320px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '14px', boxShadow: '0 1px 2px rgba(0,0,0,0.05)' }} 
          />
        </div>

        <div style={{ background: 'white', padding: '25px', borderRadius: '12px', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)' }}>
          
          {/* टॅब १: सभासद व्यवस्थापन */}
          {activeTab === 'members' && allowedTabs.includes('members') && (
            <div>
              <form onSubmit={handleMemberSubmit} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '12px', marginBottom: '25px', background: '#f8fafc', padding: '20px', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                <h3 style={{ gridColumn: '1/-1', margin: '0 0 5px 0', color: '#1e293b' }}>👤 नवीन सभासद नोंदणी</h3>
                <input type="text" placeholder="पूर्ण नाव" required value={memberForm.full_name} onChange={(e) => setMemberForm({ ...memberForm, full_name: e.target.value })} style={{ padding: '10px', borderRadius: '6px', border: '1px solid #cbd5e1' }} />
                <input type="text" placeholder="मोबाईल नंबर" required value={memberForm.mobile_number} onChange={(e) => setMemberForm({ ...memberForm, mobile_number: e.target.value })} style={{ padding: '10px', borderRadius: '6px', border: '1px solid #cbd5e1' }} />
                <input type="text" placeholder="आधार शेवटचे ४ अंक" maxLength="4" value={memberForm.aadhaar_last4} onChange={(e) => setMemberForm({ ...memberForm, aadhaar_last4: e.target.value })} style={{ padding: '10px', borderRadius: '6px', border: '1px solid #cbd5e1' }} />
                <input type="text" placeholder="पॅन नंबर (PAN)" maxLength="10" value={memberForm.pan_number} onChange={(e) => setMemberForm({ ...memberForm, pan_number: e.target.value })} style={{ padding: '10px', borderRadius: '6px', border: '1px solid #cbd5e1' }} />
                <input type="text" placeholder="पत्ता" value={memberForm.address} onChange={(e) => setMemberForm({ ...memberForm, address: e.target.value })} style={{ padding: '10px', borderRadius: '6px', border: '1px solid #cbd5e1' }} />
                <input type="number" placeholder="भागभांडवल रक्कम (₹)" value={memberForm.share_capital} onChange={(e) => setMemberForm({ ...memberForm, share_capital: e.target.value })} style={{ padding: '10px', borderRadius: '6px', border: '1px solid #cbd5e1' }} />
                <button type="submit" style={{ gridColumn: '1/-1', padding: '12px', background: '#0284c7', color: 'white', border: 'none', borderRadius: '6px', fontWeight: 'bold', cursor: 'pointer' }}>सभासद जतन करा</button>
              </form>
              <table border="1" cellPadding="10" style={{ width: '100%', borderCollapse: 'collapse', borderColor: '#e2e8f0', fontSize: '14px' }}>
                <thead>
                  <tr style={{ background: '#0284c7', color: 'white' }}>
                    <th>KYC क्र.</th><th>सभासद नाव</th><th>मोबाईल</th><th>पत्ता</th><th>भागभांडवल (₹)</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredMembers.map((m) => (
                    <tr key={m.member_id} style={{ textAlign: 'center' }}>
                      <td style={{ fontWeight: 'bold', color: '#0284c7' }}>#{m.kyc_number || m.member_id}</td>
                      <td style={{ textAlign: 'left' }}>{m.full_name}</td>
                      <td>{m.mobile_number}</td>
                      <td style={{ textAlign: 'left' }}>{m.address}</td>
                      <td>₹ {m.share_capital}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* टॅब २: ठेव खाती */}
          {activeTab === 'accounts' && allowedTabs.includes('accounts') && (
            <div>
              <form onSubmit={handleAccountSubmit} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '12px', marginBottom: '25px', background: '#f8fafc', padding: '20px', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                <h3 style={{ gridColumn: '1/-1', margin: '0 0 5px 0', color: '#1e293b' }}>💳 नवीन ठेव खाते उघडा (Select Ledger Account)</h3>
                <select required value={accountForm.member_id} onChange={(e) => setAccountForm({ ...accountForm, member_id: e.target.value })} style={{ padding: '10px', borderRadius: '6px', border: '1px solid #cbd5e1' }}>
                  <option value="">-- सभासद निवडा --</option>
                  {members.map((m) => (<option key={m.member_id} value={m.member_id}>{m.full_name} [KYC: #{m.kyc_number || m.member_id}]</option>))}
                </select>
                <select value={accountForm.account_type} onChange={(e) => setAccountForm({ ...accountForm, account_type: e.target.value })} style={{ padding: '10px', borderRadius: '6px', border: '1px solid #cbd5e1' }}>
                                    <option value="SAVINGS">Saving Account (बचत खाते)</option>
                  <option value="PIGMY">Pigmy Account (पिग्मी दैनिक ठेव)</option>
                  <option value="FD">FD Account (मुदत ठेव)</option>
                  <option value="RD">RD Account (आवर्ती ठेव)</option>
                  <option value="MIS">MIS Account (मासिक उत्पन्न योजना)</option>
                  <option value="DAMDUPAT">Damdupat Account (दामदुपट योजना)</option>
                  <option value="TARAN">Taran Account (तारण ठेव खाते)</option>
                </select>
                <input type="number" step="0.1" placeholder="व्याजदर (%)" value={accountForm.interest_rate} onChange={(e) => setAccountForm({ ...accountForm, interest_rate: e.target.value })} style={{ padding: '10px', borderRadius: '6px', border: '1px solid #cbd5e1' }} />
                <input type="number" placeholder="सुरुवातीची जमा रक्कम (₹)" value={accountForm.initial_deposit} onChange={(e) => setAccountForm({ ...accountForm, initial_deposit: e.target.value })} style={{ padding: '10px', borderRadius: '6px', border: '1px solid #cbd5e1' }} />
                <button type="submit" style={{ gridColumn: '1/-1', padding: '12px', background: '#16a34a', color: 'white', border: 'none', borderRadius: '6px', fontWeight: 'bold', cursor: 'pointer' }}>खाते उघडा</button>
              </form>
              <table border="1" cellPadding="10" style={{ width: '100%', borderCollapse: 'collapse', borderColor: '#e2e8f0', fontSize: '14px' }}>
                <thead><tr style={{ background: '#16a34a', color: 'white' }}><th>खाते क्र.</th><th>सभासद नाव</th><th>लेजर प्रकार</th><th>व्याजदर</th><th>शिल्लक (₹)</th></tr></thead>
                <tbody>
                  {filteredAccounts.map((a) => (
                    <tr key={a.account_id} style={{ textAlign: 'center' }}>
                      <td>{a.account_number}</td><td style={{ textAlign: 'left' }}>{a.full_name}</td><td>{a.account_type}</td><td>{a.interest_rate}%</td><td><strong>₹ {a.balance}</strong></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* टॅब ३: जमा-खर्च व्यवहार (Select Ledger) */}
          {activeTab === 'transactions' && allowedTabs.includes('transactions') && (
            <div>
              <form onSubmit={handleTxnSubmit} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '12px', marginBottom: '25px', background: '#f8fafc', padding: '20px', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                <h3 style={{ gridColumn: '1/-1', margin: '0 0 5px 0', color: '#1e293b' }}>🔄 Select Ledger (Credit / Debit एंट्री फॉर्म)</h3>
                <select required value={txnForm.account_id} onChange={(e) => setTxnForm({ ...txnForm, account_id: e.target.value })} style={{ padding: '10px', borderRadius: '6px', border: '1px solid #cbd5e1' }}>
                  <option value="">-- Select Ledger (खाते निवडा) --</option>
                  {accounts.map((a) => (
                    <option key={a.account_id} value={a.account_id}>
                      {a.account_number} - {a.full_name} ({a.account_type}) [शिल्लक: ₹{a.balance}]
                    </option>
                  ))}
                </select>
                <select value={txnForm.transaction_type} onChange={(e) => setTxnForm({ ...txnForm, transaction_type: e.target.value })} style={{ padding: '10px', borderRadius: '6px', border: '1px solid #cbd5e1' }}>
                  <option value="CREDIT">Credit (जमा करणे)</option>
                  <option value="DEBIT">Debit (नावे / पैसे काढणे)</option>
                </select>
                <input type="number" placeholder="Transaction Amount (₹)" required value={txnForm.amount} onChange={(e) => setTxnForm({ ...txnForm, amount: e.target.value })} style={{ padding: '10px', borderRadius: '6px', border: '1px solid #cbd5e1' }} />
                <input type="text" placeholder="शेरा (Remarks)" value={txnForm.remarks} onChange={(e) => setTxnForm({ ...txnForm, remarks: e.target.value })} style={{ padding: '10px', borderRadius: '6px', border: '1px solid #cbd5e1' }} />
                <button type="submit" style={{ gridColumn: '1/-1', padding: '12px', background: '#14b8a6', color: 'white', border: 'none', borderRadius: '6px', fontWeight: 'bold', cursor: 'pointer' }}>व्यवहार नोंदवा</button>
              </form>

              <h3>अलीकडील २५ व्यवहार</h3>
              <table border="1" cellPadding="10" style={{ width: '100%', borderCollapse: 'collapse', borderColor: '#e2e8f0', fontSize: '14px' }}>
                <thead><tr style={{ background: '#14b8a6', color: 'white' }}><th>तारीख</th><th>खाते क्र.</th><th>सभासद</th><th>Credit/Debit</th><th>रक्कम (₹)</th><th>पावती</th></tr></thead>
                <tbody>
                  {transactions.map((t) => (
                    <tr key={t.transaction_id} style={{ textAlign: 'center' }}>
                      <td>{new Date(t.transaction_date).toLocaleDateString('en-GB', {timeZone: 'Asia/Kolkata'}).replace(/\//g, '-')}</td>
                      <td>{t.account_number}</td><td style={{ textAlign: 'left' }}>{t.full_name}</td>
                      <td style={{ color: t.transaction_type === 'CREDIT' ? 'green' : 'red', fontWeight: 'bold' }}>{t.transaction_type === 'CREDIT' ? 'Credit (+)' : 'Debit (-)'}</td>
                      <td>₹ {t.amount}</td>
                      <td><button onClick={() => printReceipt(t)} style={{ padding: '5px 12px', background: '#0284c7', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold' }}>🖨️ प्रिंट</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {/* टॅब ४: कर्ज वाटप व EMI */}
          {activeTab === 'loans' && allowedTabs.includes('loans') && (
            <div>
              {currentUser.role !== 'CASHIER' && (
                <form onSubmit={handleLoanSubmit} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '12px', marginBottom: '25px', background: '#f8fafc', padding: '20px', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                  <h3 style={{ gridColumn: '1/-1', margin: '0 0 5px 0', color: '#1e293b' }}>📈 नवीन कर्ज वाटप (Admin / Manager)</h3>
                  <select required value={loanForm.member_id} onChange={(e) => setLoanForm({ ...loanForm, member_id: e.target.value })} style={{ padding: '10px', borderRadius: '6px', border: '1px solid #cbd5e1' }}>
                    <option value="">-- कर्जदार सभासद निवडा --</option>
                    {members.map((m) => (<option key={m.member_id} value={m.member_id}>{m.full_name} [KYC: #{m.kyc_number || m.member_id}]</option>))}
                  </select>
                  <select value={loanForm.loan_type} onChange={(e) => setLoanForm({ ...loanForm, loan_type: e.target.value })} style={{ padding: '10px', borderRadius: '6px', border: '1px solid #cbd5e1' }}>
                    <option value="PERSONAL">वैयक्तिक कर्ज</option><option value="GOLD">सोने तारण कर्ज</option><option value="VEHICLE">वाहन कर्ज</option><option value="BUSINESS">व्यवसाय कर्ज</option>
                  </select>
                  <input type="number" placeholder="कर्ज रक्कम (₹)" required value={loanForm.principal_amount} onChange={(e) => setLoanForm({ ...loanForm, principal_amount: e.target.value })} style={{ padding: '10px', borderRadius: '6px', border: '1px solid #cbd5e1' }} />
                  <input type="number" step="0.1" placeholder="वार्षिक व्याजदर (%)" required value={loanForm.interest_rate} onChange={(e) => setLoanForm({ ...loanForm, interest_rate: e.target.value })} style={{ padding: '10px', borderRadius: '6px', border: '1px solid #cbd5e1' }} />
                  <input type="number" placeholder="कालावधी (महिन्यांत)" required value={loanForm.tenure_months} onChange={(e) => setLoanForm({ ...loanForm, tenure_months: e.target.value })} style={{ padding: '10px', borderRadius: '6px', border: '1px solid #cbd5e1' }} />
                  <button type="submit" style={{ gridColumn: '1/-1', padding: '12px', background: '#e11d48', color: 'white', border: 'none', borderRadius: '6px', fontWeight: 'bold', cursor: 'pointer' }}>कर्ज मंजूर करा</button>
                </form>
              )}
              <table border="1" cellPadding="10" style={{ width: '100%', borderCollapse: 'collapse', borderColor: '#e2e8f0', fontSize: '14px' }}>
                <thead><tr style={{ background: '#e11d48', color: 'white' }}><th>ID</th><th>सभासद</th><th>प्रकार</th><th>मुद्दल</th><th>मासिक EMI</th><th>उरलेली थकबाकी</th><th>कृती</th></tr></thead>
                <tbody>
                  {filteredLoans.map((l) => (
                    <tr key={l.loan_id} style={{ textAlign: 'center' }}>
                      <td>#{l.loan_id}</td><td style={{ textAlign: 'left' }}>{l.full_name}</td><td>{l.loan_type}</td><td>₹ {l.principal_amount}</td><td><strong>₹ {l.emi_amount}</strong></td>
                      <td style={{ color: 'red', fontWeight: 'bold' }}>₹ {l.remaining_balance}</td>
                      <td>{l.status === 'ONGOING' ? <button onClick={() => handlePayEmi(l)} style={{ padding: '5px 12px', background: '#16a34a', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold' }}>हप्ता जमा करा</button> : <span style={{ color: 'green', fontWeight: 'bold' }}>पूर्ण</span>}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

                    {/* टॅब ५: Daily Reports (रोजकीर्द) */}
          {activeTab === 'daybook' && allowedTabs.includes('daybook') && (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px', background: '#f8fafc', padding: '15px', borderRadius: '8px', marginBottom: '20px', border: '1px solid #e2e8f0' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <label><strong>📅 तारीख निवडा (Daily Report):</strong></label>
                  <input type="date" value={daybookDate} onChange={(e) => setDaybookDate(e.target.value)} style={{ padding: '10px', borderRadius: '6px', border: '1px solid #cbd5e1' }} />
                </div>
                <button onClick={printDaybook} style={{ padding: '12px 20px', background: '#16a34a', color: 'white', border: 'none', borderRadius: '6px', fontWeight: 'bold', cursor: 'pointer' }}>🖨️ Day Book प्रिंट काढा</button>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px', marginBottom: '25px' }}>
                <div style={{ background: '#16a34a', color: 'white', padding: '14px', borderRadius: '8px' }}><div style={{ fontSize: '13px' }}>एकूण जमा (Total Credit)</div><div style={{ fontSize: '22px', fontWeight: 'bold', marginTop: '4px' }}>₹ {dayCredit.toLocaleString('en-IN')}</div></div>
                <div style={{ background: '#e11d48', color: 'white', padding: '14px', borderRadius: '8px' }}><div style={{ fontSize: '13px' }}>एकूण नावे (Total Debit)</div><div style={{ fontSize: '22px', fontWeight: 'bold', marginTop: '4px' }}>₹ {dayDebit.toLocaleString('en-IN')}</div></div>
                <div style={{ background: '#0284c7', color: 'white', padding: '14px', borderRadius: '8px' }}><div style={{ fontSize: '13px' }}>निव्वळ शिल्लक (Net Cash)</div><div style={{ fontSize: '22px', fontWeight: 'bold', marginTop: '4px' }}>₹ {(dayCredit - dayDebit).toLocaleString('en-IN')}</div></div>
              </div>
              <table border="1" cellPadding="10" style={{ width: '100%', borderCollapse: 'collapse', borderColor: '#e2e8f0', fontSize: '14px' }}>
                <thead><tr style={{ background: '#334155', color: 'white' }}><th>अ.क्र.</th><th>खाते क्र.</th><th>सभासद नाव</th><th>तपशील</th><th>जमा (Credit)</th><th>नावे (Debit)</th></tr></thead>
                <tbody>
                  {daybookList.length === 0 ? (
                    <tr><td colSpan="6" style={{ textAlign: 'center', padding: '20px', color: '#64748b' }}>या तारखेला कोणताही व्यवहार झालेला नाही.</td></tr>
                  ) : (
                                        daybookList.map((t, index) => (
                      <tr key={t.transaction_id} style={{ textAlign: 'center' }}>
                        <td>{index + 1}</td>
                        <td>{t.account_number}</td>
                        <td style={{ textAlign: 'left' }}>{t.full_name}</td>
                        {/* 📝 अचूक तपशील (Remarks) दाखवणारा रकाना */}
                        <td style={{ textAlign: 'left' }}>{t.remarks ? t.remarks : t.account_type + ' व्यवहार'}</td>
                        <td style={{ color: 'green', fontWeight: 'bold' }}>{t.transaction_type === 'CREDIT' ? '₹ ' + t.amount : '-'}</td>
                        <td style={{ color: 'red', fontWeight: 'bold' }}>{t.transaction_type === 'DEBIT' ? '₹ ' + t.amount : '-'}</td>
                        <td>
                          {currentUser.role === 'ADMIN' && (
                            <button onClick={() => handleDeleteTransaction(t.transaction_id)} style={{ padding: '5px 10px', background: '#ef4444', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold', fontSize: '12px' }}>🗑️ डिलीट</button>
                          )}
                        </td>
                      </tr>
                    ))

                  )}
                </tbody>
              </table>
            </div>
          )}

          {/* टॅब ६: Monthly Reports (मासिक रिपोर्ट) */}
          {activeTab === 'monthly_reports' && allowedTabs.includes('monthly_reports') && (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px', background: '#f8fafc', padding: '15px', borderRadius: '8px', marginBottom: '20px', border: '1px solid #e2e8f0' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <label><strong>📅 महिना आणि वर्ष निवडा:</strong></label>
                  <input type="month" value={monthlyFilter} onChange={(e) => setMonthlyFilter(e.target.value)} style={{ padding: '10px', borderRadius: '6px', border: '1px solid #cbd5e1' }} />
                </div>
                <button onClick={printMonthlyReport} style={{ padding: '12px 20px', background: '#7c3aed', color: 'white', border: 'none', borderRadius: '6px', fontWeight: 'bold', cursor: 'pointer' }}>🖨️ मासिक रिपोर्ट प्रिंट काढा</button>
              </div>

              <table border="1" cellPadding="10" style={{ width: '100%', borderCollapse: 'collapse', borderColor: '#e2e8f0', fontSize: '14px' }}>
                <thead>
                  <tr style={{ background: '#7c3aed', color: 'white' }}>
                    <th>अ.क्र.</th><th>तारीख</th><th>खाते क्र.</th><th>सभासद नाव</th><th>खाते प्रकार</th><th>Credit (जमा)</th><th>Debit (नावे)</th>
                  </tr>
                </thead>
                <tbody>
                  {transactions.filter((t) => {
                    const [year, month] = monthlyFilter.split('-');
                    const d = new Date(t.transaction_date);
                    return d.getFullYear() === parseInt(year) && String(d.getMonth() + 1).padStart(2, '0') === month;
                  }).length === 0 ? (
                    <tr><td colSpan="7" style={{ textAlign: 'center', padding: '20px', color: '#64748b' }}>या महिन्यात कोणताही व्यवहार झालेला नाही.</td></tr>
                  ) : (
                    transactions.filter((t) => {
                      const [year, month] = monthlyFilter.split('-');
                      const d = new Date(t.transaction_date);
                      return d.getFullYear() === parseInt(year) && String(d.getMonth() + 1).padStart(2, '0') === month;
                    }).map((t, index) => (
                      <tr key={t.transaction_id} style={{ textAlign: 'center' }}>
                        <td>{index + 1}</td>
                        <td>{new Date(t.transaction_date).toLocaleDateString('en-GB', {timeZone: 'Asia/Kolkata'}).replace(/\//g, '-')}</td>
                        <td>{t.account_number}</td>
                        <td style={{ textAlign: 'left' }}>{t.full_name}</td>
                        <td>{t.account_type}</td>
                        <td style={{ color: 'green', fontWeight: 'bold' }}>{'₹ ' + t.amount}</td>
                        <td style={{ color: 'red', fontWeight: 'bold' }}>{'₹ ' + t.amount}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}

          {/* टॅब ७: स्टाफ व्यवस्थापन */}
          {activeTab === 'staff' && currentUser.role === 'ADMIN' && (
            <div>
              <form onSubmit={handleStaffSubmit} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '12px', marginBottom: '25px', background: '#f8fafc', padding: '20px', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                <h3 style={{ gridColumn: '1/-1', margin: '0 0 5px 0', color: '#1e293b' }}>👥 नवीन स्टाफ लॉगिन तयार करा</h3>
                <input type="text" placeholder="कर्मचाऱ्याचे पूर्ण नाव" required value={staffForm.full_name} onChange={(e) => setStaffForm({ ...staffForm, full_name: e.target.value })} style={{ padding: '10px', borderRadius: '6px', border: '1px solid #cbd5e1' }} />
                <input type="text" placeholder="युजरनेम (Username)" required value={staffForm.username} onChange={(e) => setStaffForm({ ...staffForm, username: e.target.value })} style={{ padding: '10px', borderRadius: '6px', border: '1px solid #cbd5e1' }} />
                <input type="text" placeholder="पासवर्ड (Password)" required value={staffForm.password} onChange={(e) => setStaffForm({ ...staffForm, password: e.target.value })} style={{ padding: '10px', borderRadius: '6px', border: '1px solid #cbd5e1' }} />
                <select value={staffForm.role} onChange={(e) => setStaffForm({ ...staffForm, role: e.target.value })} style={{ padding: '10px', borderRadius: '6px', border: '1px solid #cbd5e1' }}>
                  <option value="MANAGER">Manager (व्यवस्थापक)</option>
                  <option value="CLERK">Clerk (लिपिक)</option>
                  <option value="CASHIER">Cashier (रोखपाल)</option>
                  <option value="ADMIN">Admin (प्रशासक)</option>
                </select>
                <button type="submit" style={{ gridColumn: '1/-1', padding: '12px', background: '#334155', color: 'white', border: 'none', borderRadius: '6px', fontWeight: 'bold', cursor: 'pointer' }}>स्टाफ युजर तयार करा</button>
              </form>
              <table border="1" cellPadding="10" style={{ width: '100%', borderCollapse: 'collapse', borderColor: '#e2e8f0', fontSize: '14px' }}>
                <thead><tr style={{ background: '#334155', color: 'white' }}><th>ID</th><th>कर्मचारी नाव</th><th>युजरनेम</th><th>पद (Role)</th><th>कृती</th></tr></thead>
                <tbody>
                  {staffUsers.map((u) => (
                    <tr key={u.user_id} style={{ textAlign: 'center' }}>
                      <td>{u.user_id}</td><td style={{ textAlign: 'left' }}>{u.full_name}</td><td>{u.username}</td><td><strong>{u.role}</strong></td>
                      <td>
                        {u.user_id !== currentUser.user_id && (
                          <button onClick={() => handleDeleteStaff(u.user_id)} style={{ padding: '5px 12px', background: '#dc3545', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold' }}>डिलीट</button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );


export default App;
