import { useState, useEffect } from 'react';
import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

function App() {
  const [members, setMembers] = useState([]);
  const [formData, setFormData] = useState({
    full_name: '',
    mobile_number: '',
    aadhaar_last4: '',
    pan_number: '',
    address: '',
    share_capital: ''
  });

  const fetchMembers = async () => {
    try {
      const res = await axios.get(`${API_URL}/api/members`);
      setMembers(res.data);
    } catch (err) {
      console.error('डेटा लोड करताना त्रुटी:', err);
    }
  };

  useEffect(() => {
    fetchMembers();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await axios.post(`${API_URL}/api/members`, formData);
      alert('नवीन सभासद यशस्वीरित्या नोंदवला गेला!');
      setFormData({ full_name: '', mobile_number: '', aadhaar_last4: '', pan_number: '', address: '', share_capital: '' });
      fetchMembers();
    } catch (err) {
      alert('नोंदणी अयशस्वी! मोबाईल नंबर तपासा.');
    }
  };

  return (
    <div style={{ padding: '20px', fontFamily: 'sans-serif', maxWidth: '900px', margin: 'auto' }}>
      <h1>🏦 पतसंस्था मॅनेजमेंट सॉफ्टवेअर</h1>

      <form onSubmit={handleSubmit} style={{ display: 'grid', gap: '10px', marginBottom: '30px', background: '#f4f4f4', padding: '20px', borderRadius: '8px' }}>
        <h3>नवीन सभासद नोंदणी (Member Registration)</h3>
        <input type="text" placeholder="पूर्ण नाव" required value={formData.full_name} onChange={(e) => setFormData({ ...formData, full_name: e.target.value })} style={{ padding: '8px' }} />
        <input type="text" placeholder="मोबाईल नंबर" required value={formData.mobile_number} onChange={(e) => setFormData({ ...formData, mobile_number: e.target.value })} style={{ padding: '8px' }} />
        <input type="text" placeholder="आधार शेवटचे ४ अंक" maxLength="4" value={formData.aadhaar_last4} onChange={(e) => setFormData({ ...formData, aadhaar_last4: e.target.value })} style={{ padding: '8px' }} />
        <input type="text" placeholder="पॅन नंबर (PAN)" maxLength="10" value={formData.pan_number} onChange={(e) => setFormData({ ...formData, pan_number: e.target.value })} style={{ padding: '8px' }} />
        <input type="text" placeholder="पत्ता" value={formData.address} onChange={(e) => setFormData({ ...formData, address: e.target.value })} style={{ padding: '8px' }} />
        <input type="number" placeholder="भागभांडवल रक्कम (₹)" value={formData.share_capital} onChange={(e) => setFormData({ ...formData, share_capital: e.target.value })} style={{ padding: '8px' }} />
        <button type="submit" style={{ padding: '10px', background: '#007bff', color: 'white', border: 'none', borderRadius: '5px', cursor: 'pointer' }}>
          सभासद जतन करा
        </button>
      </form>

      <h3>नोंदणीकृत सभासदांची यादी ({members.length})</h3>
      <table border="1" cellPadding="10" style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
        <thead>
          <tr style={{ background: '#007bff', color: 'white' }}>
            <th>ID</th>
            <th>नाव</th>
            <th>मोबाईल</th>
            <th>पत्ता</th>
            <th>भागभांडवल (₹)</th>
          </tr>
        </thead>
        <tbody>
          {members.map((m) => (
            <tr key={m.member_id}>
              <td>{m.member_id}</td>
              <td>{m.full_name}</td>
              <td>{m.mobile_number}</td>
              <td>{m.address}</td>
              <td>₹ {m.share_capital}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default App;