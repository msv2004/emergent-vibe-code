import React, { useState, useEffect, createContext, useContext } from "react";
import "./App.css";
import axios from "axios";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

// Auth Context
const AuthContext = createContext();

const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem('token'));

  useEffect(() => {
    if (token) {
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
    }
  }, [token]);

  const login = async (username, password) => {
    try {
      const response = await axios.post(`${API}/login`, { username, password });
      const { access_token, user: userData } = response.data;
      
      setToken(access_token);
      setUser(userData);
      localStorage.setItem('token', access_token);
      axios.defaults.headers.common['Authorization'] = `Bearer ${access_token}`;
      
      return true;
    } catch (error) {
      console.error('Login failed:', error);
      return false;
    }
  };

  const register = async (username, email, password, aadharNumber, phoneNumber) => {
    try {
      const response = await axios.post(`${API}/register`, { 
        username, 
        email, 
        password,
        aadhar_number: aadharNumber,
        phone_number: phoneNumber
      });
      const { access_token, user: userData } = response.data;
      
      setToken(access_token);
      setUser(userData);
      localStorage.setItem('token', access_token);
      axios.defaults.headers.common['Authorization'] = `Bearer ${access_token}`;
      
      return true;
    } catch (error) {
      console.error('Registration failed:', error);
      return false;
    }
  };

  const logout = () => {
    setToken(null);
    setUser(null);
    localStorage.removeItem('token');
    delete axios.defaults.headers.common['Authorization'];
  };

  return (
    <AuthContext.Provider value={{ user, login, register, logout, isAuthenticated: !!token }}>
      {children}
    </AuthContext.Provider>
  );
};

const useAuth = () => useContext(AuthContext);

// Components
const Login = ({ onSwitchToRegister }) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    const success = await login(username, password);
    if (!success) {
      alert('Login failed. Please check your credentials.');
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-mono-bg flex items-center justify-center p-4">
      <div className="bg-mono-card backdrop-blur-lg rounded-2xl p-8 w-full max-w-md border border-mono-border shadow-mono">
        <div className="text-center mb-8">
          <div className="mx-auto w-20 h-20 bg-mono-accent rounded-2xl flex items-center justify-center mb-4 shadow-mono election-logo">
            <svg className="w-12 h-12 text-mono-bg" fill="currentColor" viewBox="0 0 24 24">
              <path d="M12 2L2 7v10c0 5.55 3.84 9.74 9 11 5.16-1.26 9-5.45 9-11V7l-10-5z"/>
            </svg>
          </div>
          <h2 className="text-3xl font-bold text-mono-text mb-2 font-heading">BLOCK VOTES</h2>
          <p className="text-mono-text-secondary">🇮🇳 Secure Digital Election Platform</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <input
              type="text"
              placeholder="Username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full px-4 py-3 rounded-lg bg-mono-input border border-mono-border text-mono-text placeholder-mono-text-secondary focus:outline-none focus:ring-2 focus:ring-mono-accent focus:border-transparent"
              required
            />
          </div>
          <div>
            <input
              type="password"
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-4 py-3 rounded-lg bg-mono-input border border-mono-border text-mono-text placeholder-mono-text-secondary focus:outline-none focus:ring-2 focus:ring-mono-accent focus:border-transparent"
              required
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-mono-accent text-mono-bg py-3 rounded-lg font-semibold hover:bg-mono-accent-hover transform hover:scale-105 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none shadow-mono"
          >
            {loading ? 'Signing In...' : 'Sign In'}
          </button>
        </form>

        <div className="mt-6 text-center">
          <button
            onClick={onSwitchToRegister}
            className="text-mono-accent hover:text-mono-accent-hover transition-colors"
          >
            Don't have an account? Register here
          </button>
          <div className="mt-4 p-4 bg-mono-input/50 rounded-lg border border-mono-border">
            <p className="text-sm text-mono-text-secondary mb-2">Demo Credentials:</p>
            <p className="text-xs text-mono-text">Admin: admin / admin123</p>
          </div>
        </div>
      </div>
    </div>
  );
};

const Register = ({ onSwitchToLogin }) => {
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [aadharNumber, setAadharNumber] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [loading, setLoading] = useState(false);
  const [aadharVerified, setAadharVerified] = useState(false);
  const [otp, setOtp] = useState('');
  const [demoOtp, setDemoOtp] = useState('');
  const { register } = useAuth();

  const handleAadharVerify = async () => {
    if (!aadharNumber || !phoneNumber) {
      alert('Please enter Aadhar number and phone number');
      return;
    }

    if (aadharNumber.length !== 12) {
      alert('Aadhar number must be 12 digits');
      return;
    }

    try {
      const response = await axios.post(`${API}/aadhar/verify`, {
        aadhar_number: aadharNumber,
        phone_number: phoneNumber
      });
      setDemoOtp(response.data.demo_otp);
      alert(`OTP sent to ${phoneNumber}!\nDemo OTP: ${response.data.demo_otp}`);
    } catch (error) {
      alert('Failed to send OTP: ' + (error.response?.data?.detail || error.message));
    }
  };

  const handleOtpVerify = async () => {
    if (!otp) {
      alert('Please enter OTP');
      return;
    }

    try {
      await axios.post(`${API}/aadhar/verify-otp`, {
        aadhar_number: aadharNumber,
        otp: otp
      });
      setAadharVerified(true);
      alert('Aadhar verified successfully! ✅');
    } catch (error) {
      alert('OTP verification failed: ' + (error.response?.data?.detail || error.message));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    const success = await register(username, email, password, aadharNumber, phoneNumber);
    if (!success) {
      alert('Registration failed. Please try again.');
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-mono-bg flex items-center justify-center p-4">
      <div className="bg-mono-card backdrop-blur-lg rounded-2xl p-8 w-full max-w-md border border-mono-border shadow-mono">
        <div className="text-center mb-8">
          <div className="mx-auto w-20 h-20 bg-mono-accent rounded-2xl flex items-center justify-center mb-4 shadow-mono election-logo">
            <svg className="w-12 h-12 text-mono-bg" fill="currentColor" viewBox="0 0 24 24">
              <path d="M12 2L2 7v10c0 5.55 3.84 9.74 9 11 5.16-1.26 9-5.45 9-11V7l-10-5z"/>
            </svg>
          </div>
          <h2 className="text-3xl font-bold text-mono-text mb-2 font-heading">Join BLOCK VOTES</h2>
          <p className="text-mono-text-secondary">🇮🇳 Create your verified voting account</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <input
              type="text"
              placeholder="Username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full px-4 py-3 rounded-lg bg-mono-input border border-mono-border text-mono-text placeholder-mono-text-secondary focus:outline-none focus:ring-2 focus:ring-mono-accent focus:border-transparent"
              required
            />
          </div>
          <div>
            <input
              type="email"
              placeholder="Email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-4 py-3 rounded-lg bg-mono-input border border-mono-border text-mono-text placeholder-mono-text-secondary focus:outline-none focus:ring-2 focus:ring-mono-accent focus:border-transparent"
              required
            />
          </div>
          <div>
            <input
              type="password"
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-4 py-3 rounded-lg bg-mono-input border border-mono-border text-mono-text placeholder-mono-text-secondary focus:outline-none focus:ring-2 focus:ring-mono-accent focus:border-transparent"
              required
            />
          </div>
          
          {/* Aadhar Verification Section */}
          <div className="space-y-4 p-4 bg-gradient-to-r from-orange-500/10 to-green-500/10 rounded-lg border border-mono-border">
            <div className="flex items-center gap-2">
              <span className="text-2xl">🇮🇳</span>
              <h3 className="text-sm font-semibold text-mono-text">Aadhar Verification (Required for voting)</h3>
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Aadhar Number (12 digits)"
                value={aadharNumber}
                onChange={(e) => setAadharNumber(e.target.value.replace(/\D/g, ''))}
                className="flex-1 px-3 py-2 rounded-lg bg-mono-input border border-mono-border text-mono-text placeholder-mono-text-secondary focus:outline-none focus:ring-2 focus:ring-mono-accent focus:border-transparent"
                maxLength="12"
              />
            </div>
            <div className="flex gap-2">
              <input
                type="tel"
                placeholder="Phone Number (+91)"
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                className="flex-1 px-3 py-2 rounded-lg bg-mono-input border border-mono-border text-mono-text placeholder-mono-text-secondary focus:outline-none focus:ring-2 focus:ring-mono-accent focus:border-transparent"
              />
              <button
                type="button"
                onClick={handleAadharVerify}
                disabled={!aadharNumber || !phoneNumber || aadharNumber.length !== 12}
                className="px-3 py-2 bg-mono-accent text-mono-bg rounded-lg font-semibold hover:bg-mono-accent-hover transition-colors disabled:opacity-50 text-sm whitespace-nowrap"
              >
                Send OTP
              </button>
            </div>
            
            {demoOtp && (
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Enter 6-digit OTP"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                  className="flex-1 px-3 py-2 rounded-lg bg-mono-input border border-mono-border text-mono-text placeholder-mono-text-secondary focus:outline-none focus:ring-2 focus:ring-mono-accent focus:border-transparent"
                  maxLength="6"
                />
                <button
                  type="button"
                  onClick={handleOtpVerify}
                  disabled={!otp || otp.length !== 6 || aadharVerified}
                  className={`px-3 py-2 rounded-lg font-semibold transition-colors text-sm whitespace-nowrap ${
                    aadharVerified 
                      ? 'bg-mono-success text-mono-bg cursor-not-allowed' 
                      : 'bg-mono-success text-mono-bg hover:bg-mono-success/80'
                  } disabled:opacity-50`}
                >
                  {aadharVerified ? '✓ Verified' : 'Verify OTP'}
                </button>
              </div>
            )}

            {aadharVerified && (
              <div className="flex items-center gap-2 text-mono-success text-sm">
                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"/>
                </svg>
                Aadhar verified successfully! You can now vote in elections.
              </div>
            )}
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-mono-accent text-mono-bg py-3 rounded-lg font-semibold hover:bg-mono-accent-hover transform hover:scale-105 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none shadow-mono"
          >
            {loading ? 'Creating Account...' : 'Create Account'}
          </button>
        </form>

        <div className="mt-6 text-center">
          <button
            onClick={onSwitchToLogin}
            className="text-mono-accent hover:text-mono-accent-hover transition-colors"
          >
            Already have an account? Sign in here
          </button>
        </div>
      </div>
    </div>
  );
};

const AadharVerificationModal = ({ onClose, onVerified, electionId, candidateId }) => {
  const [aadharNumber, setAadharNumber] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [otp, setOtp] = useState('');
  const [demoOtp, setDemoOtp] = useState('');
  const [step, setStep] = useState(1); // 1: enter details, 2: verify OTP, 3: cast vote
  const [loading, setLoading] = useState(false);

  const handleSendOtp = async () => {
    if (!aadharNumber || !phoneNumber || aadharNumber.length !== 12) {
      alert('Please enter valid Aadhar number (12 digits) and phone number');
      return;
    }

    setLoading(true);
    try {
      const response = await axios.post(`${API}/aadhar/verify`, {
        aadhar_number: aadharNumber,
        phone_number: phoneNumber
      });
      setDemoOtp(response.data.demo_otp);
      setStep(2);
      alert(`OTP sent to ${phoneNumber}!\nDemo OTP: ${response.data.demo_otp}`);
    } catch (error) {
      alert('Failed to send OTP: ' + (error.response?.data?.detail || error.message));
    }
    setLoading(false);
  };

  const handleVerifyOtp = async () => {
    if (!otp || otp.length !== 6) {
      alert('Please enter 6-digit OTP');
      return;
    }

    setLoading(true);
    try {
      await axios.post(`${API}/aadhar/verify-otp`, {
        aadhar_number: aadharNumber,
        otp: otp
      });
      
      // Now cast the vote
      await axios.post(`${API}/vote`, {
        election_id: electionId,
        candidate_id: candidateId
      });
      
      alert('Vote cast successfully and recorded on blockchain! ✅');
      onVerified();
      onClose();
    } catch (error) {
      alert('Failed: ' + (error.response?.data?.detail || error.message));
    }
    setLoading(false);
  };

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 z-50">
      <div className="bg-mono-card backdrop-blur-lg rounded-2xl p-8 w-full max-w-md border border-mono-border shadow-mono">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl font-bold text-mono-text font-heading">🇮🇳 Aadhar Verification Required</h2>
          <button
            onClick={onClose}
            className="text-mono-text hover:text-mono-accent transition-colors"
          >
            <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20">
              <path d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"/>
            </svg>
          </button>
        </div>

        {step === 1 && (
          <div className="space-y-4">
            <p className="text-mono-text-secondary mb-4">Please verify your identity with Aadhar to cast your vote securely.</p>
            
            <input
              type="text"
              placeholder="Aadhar Number (12 digits)"
              value={aadharNumber}
              onChange={(e) => setAadharNumber(e.target.value.replace(/\D/g, ''))}
              className="w-full px-4 py-3 rounded-lg bg-mono-input border border-mono-border text-mono-text placeholder-mono-text-secondary focus:outline-none focus:ring-2 focus:ring-mono-accent"
              maxLength="12"
            />
            
            <input
              type="tel"
              placeholder="Phone Number (+91)"
              value={phoneNumber}
              onChange={(e) => setPhoneNumber(e.target.value)}
              className="w-full px-4 py-3 rounded-lg bg-mono-input border border-mono-border text-mono-text placeholder-mono-text-secondary focus:outline-none focus:ring-2 focus:ring-mono-accent"
            />
            
            <button
              onClick={handleSendOtp}
              disabled={loading || !aadharNumber || !phoneNumber || aadharNumber.length !== 12}
              className="w-full bg-mono-accent text-mono-bg py-3 rounded-lg font-semibold hover:bg-mono-accent-hover transition-colors disabled:opacity-50"
            >
              {loading ? 'Sending OTP...' : 'Send OTP'}
            </button>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4">
            <p className="text-mono-text-secondary mb-4">Enter the 6-digit OTP sent to {phoneNumber}</p>
            <p className="text-mono-success text-sm">Demo OTP: {demoOtp}</p>
            
            <input
              type="text"
              placeholder="Enter 6-digit OTP"
              value={otp}
              onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
              className="w-full px-4 py-3 rounded-lg bg-mono-input border border-mono-border text-mono-text placeholder-mono-text-secondary focus:outline-none focus:ring-2 focus:ring-mono-accent text-center text-2xl tracking-widest"
              maxLength="6"
            />
            
            <button
              onClick={handleVerifyOtp}
              disabled={loading || !otp || otp.length !== 6}
              className="w-full bg-mono-success text-mono-bg py-3 rounded-lg font-semibold hover:bg-mono-success/80 transition-colors disabled:opacity-50"
            >
              {loading ? 'Verifying & Casting Vote...' : 'Verify OTP & Cast Vote'}
            </button>
            
            <button
              onClick={() => setStep(1)}
              className="w-full px-4 py-2 text-mono-text-secondary hover:text-mono-text transition-colors"
            >
              ← Back to enter details
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

const AdminPanel = ({ onClose }) => {
  const [activeTab, setActiveTab] = useState('stats');
  const [stats, setStats] = useState(null);
  const [parties, setParties] = useState([]);
  const [users, setUsers] = useState([]);
  const [elections, setElections] = useState([]);
  const [regions, setRegions] = useState([]);
  const [loading, setLoading] = useState(false);

  // Forms state
  const [showPartyForm, setShowPartyForm] = useState(false);
  const [partyForm, setPartyForm] = useState({ name: '', symbol: '', description: '', founded_year: '', category: 'national', region: '' });

  const [showUserForm, setShowUserForm] = useState(false);
  const [userForm, setUserForm] = useState({ username: '', email: '', password: '', aadhar_number: '', phone_number: '' });

  const [showElectionForm, setShowElectionForm] = useState(false);
  const [electionForm, setElectionForm] = useState({
    title: '',
    description: '',
    start_time: '',
    end_time: '',
    constituency: '',
    election_type: 'general',
    candidates: []
  });

  const [showRegionForm, setShowRegionForm] = useState(false);
  const [regionForm, setRegionForm] = useState({ name: '', state: '', type: 'constituency', description: '' });

  useEffect(() => {
    if (activeTab === 'stats') fetchStats();
    if (activeTab === 'parties') fetchParties();
    if (activeTab === 'users') fetchUsers();
    if (activeTab === 'elections') fetchElections();
    if (activeTab === 'regions') fetchRegions();
  }, [activeTab]);

  const fetchStats = async () => {
    try {
      const response = await axios.get(`${API}/admin/stats`);
      setStats(response.data);
    } catch (error) {
      console.error('Failed to fetch stats:', error);
    }
  };

  const fetchParties = async () => {
    try {
      const response = await axios.get(`${API}/admin/parties`);
      setParties(response.data);
    } catch (error) {
      console.error('Failed to fetch parties:', error);
    }
  };

  const fetchUsers = async () => {
    try {
      const response = await axios.get(`${API}/admin/users`);
      setUsers(response.data);
    } catch (error) {
      console.error('Failed to fetch users:', error);
    }
  };

  const fetchElections = async () => {
    try {
      const response = await axios.get(`${API}/elections`);
      setElections(response.data);
    } catch (error) {
      console.error('Failed to fetch elections:', error);
    }
  };

  const fetchRegions = async () => {
    try {
      const response = await axios.get(`${API}/admin/regions`);
      setRegions(response.data);
    } catch (error) {
      console.error('Failed to fetch regions:', error);
    }
  };

  const handlePartySubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await axios.post(`${API}/admin/parties`, {
        ...partyForm,
        founded_year: partyForm.founded_year ? parseInt(partyForm.founded_year) : null
      });
      setShowPartyForm(false);
      setPartyForm({ name: '', symbol: '', description: '', founded_year: '', category: 'national', region: '' });
      fetchParties();
      alert('Party created successfully!');
    } catch (error) {
      alert('Failed to create party: ' + (error.response?.data?.detail || error.message));
    }
    setLoading(false);
  };

  const handleRegionSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await axios.post(`${API}/admin/regions`, regionForm);
      setShowRegionForm(false);
      setRegionForm({ name: '', state: '', type: 'constituency', description: '' });
      fetchRegions();
      alert('Region created successfully!');
    } catch (error) {
      alert('Failed to create region: ' + (error.response?.data?.detail || error.message));
    }
    setLoading(false);
  };

  const handleElectionSubmit = async (e) => {
    e.preventDefault();
    if (electionForm.candidates.length === 0) {
      alert('Please add at least one candidate');
      return;
    }
    
    setLoading(true);
    try {
      await axios.post(`${API}/admin/elections`, electionForm);
      setShowElectionForm(false);
      setElectionForm({
        title: '',
        description: '',
        start_time: '',
        end_time: '',
        constituency: '',
        election_type: 'general',
        candidates: []
      });
      fetchElections();
      alert('Election created successfully!');
    } catch (error) {
      alert('Failed to create election: ' + (error.response?.data?.detail || error.message));
    }
    setLoading(false);
  };

  const addCandidate = () => {
    setElectionForm({
      ...electionForm,
      candidates: [...electionForm.candidates, {
        id: Date.now().toString(),
        name: '',
        party_id: '',
        description: '',
        age: '',
        education: ''
      }]
    });
  };

  const updateCandidate = (index, field, value) => {
    const updatedCandidates = [...electionForm.candidates];
    updatedCandidates[index][field] = value;
    setElectionForm({...electionForm, candidates: updatedCandidates});
  };

  const removeCandidate = (index) => {
    const updatedCandidates = electionForm.candidates.filter((_, i) => i !== index);
    setElectionForm({...electionForm, candidates: updatedCandidates});
  };

  const tabs = [
    { id: 'stats', name: 'Dashboard', icon: '📊' },
    { id: 'parties', name: 'Parties', icon: '🏛️' },
    { id: 'users', name: 'Users', icon: '👥' },
    { id: 'elections', name: 'Elections', icon: '🗳️' },
    { id: 'regions', name: 'Regions', icon: '🌍' },
  ];

  const groupedParties = {
    national: parties.filter(p => p.category === 'national'),
    regional: parties.filter(p => p.category === 'regional'),
    international: parties.filter(p => p.category === 'international')
  };

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 z-50">
      <div className="bg-mono-card backdrop-blur-lg rounded-2xl w-full max-w-7xl max-h-[90vh] overflow-hidden border border-mono-border shadow-mono">
        <div className="flex justify-between items-center p-6 border-b border-mono-border">
          <h2 className="text-2xl font-bold text-mono-text font-heading">🇮🇳 Election Management System</h2>
          <button
            onClick={onClose}
            className="text-mono-text hover:text-mono-accent transition-colors"
          >
            <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20">
              <path d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"/>
            </svg>
          </button>
        </div>

        <div className="flex">
          {/* Sidebar */}
          <div className="w-64 bg-mono-input/30 border-r border-mono-border">
            <nav className="p-4">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`w-full text-left px-4 py-3 rounded-lg mb-2 transition-colors flex items-center gap-3 ${
                    activeTab === tab.id
                      ? 'bg-mono-accent text-mono-bg'
                      : 'text-mono-text hover:bg-mono-input/50'
                  }`}
                >
                  <span className="text-lg">{tab.icon}</span>
                  {tab.name}
                </button>
              ))}
            </nav>
          </div>

          {/* Content */}
          <div className="flex-1 p-6 overflow-y-auto max-h-[calc(90vh-100px)]">
            {activeTab === 'stats' && stats && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <div className="bg-mono-input/20 rounded-lg p-6 border border-mono-border">
                  <h3 className="text-lg font-semibold text-mono-text mb-2">Total Users</h3>
                  <p className="text-3xl font-bold text-mono-accent">{stats.total_users}</p>
                </div>
                <div className="bg-mono-input/20 rounded-lg p-6 border border-mono-border">
                  <h3 className="text-lg font-semibold text-mono-text mb-2">Total Parties</h3>
                  <p className="text-3xl font-bold text-mono-accent">{stats.total_parties}</p>
                </div>
                <div className="bg-mono-input/20 rounded-lg p-6 border border-mono-border">
                  <h3 className="text-lg font-semibold text-mono-text mb-2">Total Elections</h3>
                  <p className="text-3xl font-bold text-mono-accent">{stats.total_elections}</p>
                </div>
                <div className="bg-mono-input/20 rounded-lg p-6 border border-mono-border">
                  <h3 className="text-lg font-semibold text-mono-text mb-2">Total Votes</h3>
                  <p className="text-3xl font-bold text-mono-accent">{stats.total_votes}</p>
                </div>
              </div>
            )}

            {activeTab === 'parties' && (
              <div>
                <div className="flex justify-between items-center mb-6">
                  <h3 className="text-xl font-semibold text-mono-text">Party Management</h3>
                  <button
                    onClick={() => setShowPartyForm(true)}
                    className="bg-mono-accent text-mono-bg px-4 py-2 rounded-lg font-semibold hover:bg-mono-accent-hover transition-colors"
                  >
                    Add Party
                  </button>
                </div>

                {showPartyForm && (
                  <div className="mb-6 bg-mono-input/20 rounded-lg p-6 border border-mono-border">
                    <h4 className="text-lg font-semibold text-mono-text mb-4">Create New Party</h4>
                    <form onSubmit={handlePartySubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <input
                        type="text"
                        placeholder="Party Name"
                        value={partyForm.name}
                        onChange={(e) => setPartyForm({...partyForm, name: e.target.value})}
                        className="px-4 py-2 rounded-lg bg-mono-input border border-mono-border text-mono-text placeholder-mono-text-secondary focus:outline-none focus:ring-2 focus:ring-mono-accent"
                        required
                      />
                      <input
                        type="text"
                        placeholder="Symbol"
                        value={partyForm.symbol}
                        onChange={(e) => setPartyForm({...partyForm, symbol: e.target.value})}
                        className="px-4 py-2 rounded-lg bg-mono-input border border-mono-border text-mono-text placeholder-mono-text-secondary focus:outline-none focus:ring-2 focus:ring-mono-accent"
                        required
                      />
                      <select
                        value={partyForm.category}
                        onChange={(e) => setPartyForm({...partyForm, category: e.target.value})}
                        className="px-4 py-2 rounded-lg bg-mono-input border border-mono-border text-mono-text focus:outline-none focus:ring-2 focus:ring-mono-accent"
                      >
                        <option value="national">National</option>
                        <option value="regional">Regional</option>
                        <option value="international">International</option>
                      </select>
                      <input
                        type="text"
                        placeholder="Region (for regional parties)"
                        value={partyForm.region}
                        onChange={(e) => setPartyForm({...partyForm, region: e.target.value})}
                        className="px-4 py-2 rounded-lg bg-mono-input border border-mono-border text-mono-text placeholder-mono-text-secondary focus:outline-none focus:ring-2 focus:ring-mono-accent"
                      />
                      <input
                        type="text"
                        placeholder="Description"
                        value={partyForm.description}
                        onChange={(e) => setPartyForm({...partyForm, description: e.target.value})}
                        className="px-4 py-2 rounded-lg bg-mono-input border border-mono-border text-mono-text placeholder-mono-text-secondary focus:outline-none focus:ring-2 focus:ring-mono-accent"
                      />
                      <input
                        type="number"
                        placeholder="Founded Year"
                        value={partyForm.founded_year}
                        onChange={(e) => setPartyForm({...partyForm, founded_year: e.target.value})}
                        className="px-4 py-2 rounded-lg bg-mono-input border border-mono-border text-mono-text placeholder-mono-text-secondary focus:outline-none focus:ring-2 focus:ring-mono-accent"
                      />
                      <div className="flex gap-2">
                        <button
                          type="submit"
                          disabled={loading}
                          className="bg-mono-accent text-mono-bg px-4 py-2 rounded-lg font-semibold hover:bg-mono-accent-hover transition-colors disabled:opacity-50"
                        >
                          {loading ? 'Creating...' : 'Create Party'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setShowPartyForm(false)}
                          className="bg-mono-input text-mono-text px-4 py-2 rounded-lg hover:bg-mono-input/80 transition-colors border border-mono-border"
                        >
                          Cancel
                        </button>
                      </div>
                    </form>
                  </div>
                )}

                {/* Display parties by category */}
                {Object.entries(groupedParties).map(([category, categoryParties]) => (
                  categoryParties.length > 0 && (
                    <div key={category} className="mb-8">
                      <h4 className="text-lg font-semibold text-mono-text mb-4 capitalize flex items-center gap-2">
                        {category === 'national' && '🇮🇳'} 
                        {category === 'regional' && '🏛️'} 
                        {category === 'international' && '🌍'} 
                        {category} Parties ({categoryParties.length})
                      </h4>
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {categoryParties.map((party) => (
                          <div key={party.id} className="bg-mono-input/20 rounded-lg p-4 border border-mono-border">
                            <div className="flex justify-between items-start mb-2">
                              <h5 className="font-semibold text-mono-text">{party.name}</h5>
                              <button
                                onClick={() => console.log('Delete party:', party.id)}
                                className="text-mono-error hover:text-mono-error/80 transition-colors"
                              >
                                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                                  <path fillRule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd"/>
                                </svg>
                              </button>
                            </div>
                            <p className="text-mono-text-secondary text-sm mb-2">Symbol: {party.symbol}</p>
                            {party.region && <p className="text-mono-text-secondary text-sm mb-2">Region: {party.region}</p>}
                            <p className="text-mono-text-secondary text-sm">{party.description}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )
                ))}
              </div>
            )}

            {activeTab === 'elections' && (
              <div>
                <div className="flex justify-between items-center mb-6">
                  <h3 className="text-xl font-semibold text-mono-text">Election Management</h3>
                  <button
                    onClick={() => setShowElectionForm(true)}
                    className="bg-mono-accent text-mono-bg px-4 py-2 rounded-lg font-semibold hover:bg-mono-accent-hover transition-colors"
                  >
                    Create Election
                  </button>
                </div>

                {showElectionForm && (
                  <div className="mb-6 bg-mono-input/20 rounded-lg p-6 border border-mono-border">
                    <h4 className="text-lg font-semibold text-mono-text mb-4">Create New Election</h4>
                    <form onSubmit={handleElectionSubmit} className="space-y-4">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <input
                          type="text"
                          placeholder="Election Title"
                          value={electionForm.title}
                          onChange={(e) => setElectionForm({...electionForm, title: e.target.value})}
                          className="px-4 py-2 rounded-lg bg-mono-input border border-mono-border text-mono-text placeholder-mono-text-secondary focus:outline-none focus:ring-2 focus:ring-mono-accent"
                          required
                        />
                        <select
                          value={electionForm.constituency}
                          onChange={(e) => setElectionForm({...electionForm, constituency: e.target.value})}
                          className="px-4 py-2 rounded-lg bg-mono-input border border-mono-border text-mono-text focus:outline-none focus:ring-2 focus:ring-mono-accent"
                        >
                          <option value="">Select Constituency</option>
                          {regions.map((region) => (
                            <option key={region.id} value={region.name}>{region.name}, {region.state}</option>
                          ))}
                        </select>
                      </div>
                      
                      <textarea
                        placeholder="Election Description"
                        value={electionForm.description}
                        onChange={(e) => setElectionForm({...electionForm, description: e.target.value})}
                        className="w-full px-4 py-2 rounded-lg bg-mono-input border border-mono-border text-mono-text placeholder-mono-text-secondary focus:outline-none focus:ring-2 focus:ring-mono-accent"
                        rows="3"
                        required
                      />
                      
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-mono-text text-sm mb-1">Start Date & Time</label>
                          <input
                            type="datetime-local"
                            value={electionForm.start_time}
                            onChange={(e) => setElectionForm({...electionForm, start_time: e.target.value})}
                            className="w-full px-4 py-2 rounded-lg bg-mono-input border border-mono-border text-mono-text focus:outline-none focus:ring-2 focus:ring-mono-accent"
                            required
                          />
                        </div>
                        <div>
                          <label className="block text-mono-text text-sm mb-1">End Date & Time</label>
                          <input
                            type="datetime-local"
                            value={electionForm.end_time}
                            onChange={(e) => setElectionForm({...electionForm, end_time: e.target.value})}
                            className="w-full px-4 py-2 rounded-lg bg-mono-input border border-mono-border text-mono-text focus:outline-none focus:ring-2 focus:ring-mono-accent"
                            required
                          />
                        </div>
                      </div>

                      {/* Candidates Section */}
                      <div>
                        <div className="flex justify-between items-center mb-4">
                          <h5 className="text-lg font-semibold text-mono-text">Candidates</h5>
                          <button
                            type="button"
                            onClick={addCandidate}
                            className="bg-mono-success text-mono-bg px-3 py-1 rounded-lg text-sm font-semibold hover:bg-mono-success/80 transition-colors"
                          >
                            Add Candidate
                          </button>
                        </div>
                        
                        {electionForm.candidates.map((candidate, index) => (
                          <div key={index} className="bg-mono-input/30 p-4 rounded-lg mb-4 border border-mono-border">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                              <input
                                type="text"
                                placeholder="Candidate Name"
                                value={candidate.name}
                                onChange={(e) => updateCandidate(index, 'name', e.target.value)}
                                className="px-3 py-2 rounded-lg bg-mono-input border border-mono-border text-mono-text placeholder-mono-text-secondary focus:outline-none focus:ring-2 focus:ring-mono-accent"
                                required
                              />
                              <select
                                value={candidate.party_id}
                                onChange={(e) => updateCandidate(index, 'party_id', e.target.value)}
                                className="px-3 py-2 rounded-lg bg-mono-input border border-mono-border text-mono-text focus:outline-none focus:ring-2 focus:ring-mono-accent"
                                required
                              >
                                <option value="">Select Party</option>
                                {parties.map((party) => (
                                  <option key={party.id} value={party.id}>{party.name} ({party.symbol})</option>
                                ))}
                              </select>
                              <input
                                type="number"
                                placeholder="Age"
                                value={candidate.age}
                                onChange={(e) => updateCandidate(index, 'age', e.target.value)}
                                className="px-3 py-2 rounded-lg bg-mono-input border border-mono-border text-mono-text placeholder-mono-text-secondary focus:outline-none focus:ring-2 focus:ring-mono-accent"
                              />
                              <input
                                type="text"
                                placeholder="Education"
                                value={candidate.education}
                                onChange={(e) => updateCandidate(index, 'education', e.target.value)}
                                className="px-3 py-2 rounded-lg bg-mono-input border border-mono-border text-mono-text placeholder-mono-text-secondary focus:outline-none focus:ring-2 focus:ring-mono-accent"
                              />
                              <div className="md:col-span-2">
                                <textarea
                                  placeholder="Candidate Description"
                                  value={candidate.description}
                                  onChange={(e) => updateCandidate(index, 'description', e.target.value)}
                                  className="w-full px-3 py-2 rounded-lg bg-mono-input border border-mono-border text-mono-text placeholder-mono-text-secondary focus:outline-none focus:ring-2 focus:ring-mono-accent"
                                  rows="2"
                                />
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => removeCandidate(index)}
                              className="mt-2 text-mono-error hover:text-mono-error/80 transition-colors text-sm"
                            >
                              Remove Candidate
                            </button>
                          </div>
                        ))}
                      </div>

                      <div className="flex gap-2">
                        <button
                          type="submit"
                          disabled={loading}
                          className="bg-mono-accent text-mono-bg px-6 py-3 rounded-lg font-semibold hover:bg-mono-accent-hover transition-colors disabled:opacity-50"
                        >
                          {loading ? 'Creating...' : 'Create Election'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setShowElectionForm(false)}
                          className="bg-mono-input text-mono-text px-6 py-3 rounded-lg hover:bg-mono-input/80 transition-colors border border-mono-border"
                        >
                          Cancel
                        </button>
                      </div>
                    </form>
                  </div>
                )}

                <div className="space-y-4">
                  {elections.map((election) => (
                    <div key={election.id} className="bg-mono-input/20 rounded-lg p-6 border border-mono-border">
                      <div className="flex justify-between items-start mb-4">
                        <div>
                          <h4 className="text-lg font-semibold text-mono-text">{election.title}</h4>
                          <p className="text-mono-text-secondary">{election.description}</p>
                        </div>
                        <div className="flex gap-2">
                          {!election.is_declared && (
                            <button
                              onClick={() => console.log('Declare election:', election.id)}
                              className="bg-mono-success text-mono-bg px-3 py-1 rounded-lg text-sm font-semibold hover:bg-mono-success/80 transition-colors"
                            >
                              Declare Results
                            </button>
                          )}
                          <span className={`px-2 py-1 rounded-full text-xs ${election.is_declared ? 'bg-mono-success/20 text-mono-success' : 'bg-mono-warning/20 text-mono-warning'}`}>
                            {election.is_declared ? 'Declared' : 'Pending'}
                          </span>
                        </div>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-mono-text-secondary">
                        <p>Start: {new Date(election.start_time).toLocaleString()}</p>
                        <p>End: {new Date(election.end_time).toLocaleString()}</p>
                        <p>Candidates: {election.candidates.length}</p>
                        <p>Constituency: {election.constituency || 'Not specified'}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeTab === 'regions' && (
              <div>
                <div className="flex justify-between items-center mb-6">
                  <h3 className="text-xl font-semibold text-mono-text">Region Management</h3>
                  <button
                    onClick={() => setShowRegionForm(true)}
                    className="bg-mono-accent text-mono-bg px-4 py-2 rounded-lg font-semibold hover:bg-mono-accent-hover transition-colors"
                  >
                    Add Region
                  </button>
                </div>

                {showRegionForm && (
                  <div className="mb-6 bg-mono-input/20 rounded-lg p-6 border border-mono-border">
                    <h4 className="text-lg font-semibold text-mono-text mb-4">Create New Region</h4>
                    <form onSubmit={handleRegionSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <input
                        type="text"
                        placeholder="Region Name"
                        value={regionForm.name}
                        onChange={(e) => setRegionForm({...regionForm, name: e.target.value})}
                        className="px-4 py-2 rounded-lg bg-mono-input border border-mono-border text-mono-text placeholder-mono-text-secondary focus:outline-none focus:ring-2 focus:ring-mono-accent"
                        required
                      />
                      <input
                        type="text"
                        placeholder="State"
                        value={regionForm.state}
                        onChange={(e) => setRegionForm({...regionForm, state: e.target.value})}
                        className="px-4 py-2 rounded-lg bg-mono-input border border-mono-border text-mono-text placeholder-mono-text-secondary focus:outline-none focus:ring-2 focus:ring-mono-accent"
                        required
                      />
                      <select
                        value={regionForm.type}
                        onChange={(e) => setRegionForm({...regionForm, type: e.target.value})}
                        className="px-4 py-2 rounded-lg bg-mono-input border border-mono-border text-mono-text focus:outline-none focus:ring-2 focus:ring-mono-accent"
                      >
                        <option value="constituency">Constituency</option>
                        <option value="state">State</option>
                        <option value="district">District</option>
                      </select>
                      <input
                        type="text"
                        placeholder="Description"
                        value={regionForm.description}
                        onChange={(e) => setRegionForm({...regionForm, description: e.target.value})}
                        className="px-4 py-2 rounded-lg bg-mono-input border border-mono-border text-mono-text placeholder-mono-text-secondary focus:outline-none focus:ring-2 focus:ring-mono-accent"
                      />
                      <div className="flex gap-2">
                        <button
                          type="submit"
                          disabled={loading}
                          className="bg-mono-accent text-mono-bg px-4 py-2 rounded-lg font-semibold hover:bg-mono-accent-hover transition-colors disabled:opacity-50"
                        >
                          {loading ? 'Creating...' : 'Create Region'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setShowRegionForm(false)}
                          className="bg-mono-input text-mono-text px-4 py-2 rounded-lg hover:bg-mono-input/80 transition-colors border border-mono-border"
                        >
                          Cancel
                        </button>
                      </div>
                    </form>
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {regions.map((region) => (
                    <div key={region.id} className="bg-mono-input/20 rounded-lg p-4 border border-mono-border">
                      <div className="flex justify-between items-start mb-2">
                        <h4 className="font-semibold text-mono-text">{region.name}</h4>
                        <button
                          onClick={() => console.log('Delete region:', region.id)}
                          className="text-mono-error hover:text-mono-error/80 transition-colors"
                        >
                          <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd"/>
                          </svg>
                        </button>
                      </div>
                      <p className="text-mono-text-secondary text-sm mb-2">State: {region.state}</p>
                      <p className="text-mono-text-secondary text-sm mb-2">Type: {region.type}</p>
                      <p className="text-mono-text-secondary text-sm">{region.description}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeTab === 'users' && (
              <div>
                <div className="flex justify-between items-center mb-6">
                  <h3 className="text-xl font-semibold text-mono-text">User Management</h3>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full bg-mono-input/20 rounded-lg border border-mono-border">
                    <thead>
                      <tr className="border-b border-mono-border">
                        <th className="text-left p-4 text-mono-text">Username</th>
                        <th className="text-left p-4 text-mono-text">Email</th>
                        <th className="text-left p-4 text-mono-text">Role</th>
                        <th className="text-left p-4 text-mono-text">Verified</th>
                        <th className="text-left p-4 text-mono-text">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {users.map((user) => (
                        <tr key={user.id} className="border-b border-mono-border/50">
                          <td className="p-4 text-mono-text">{user.username}</td>
                          <td className="p-4 text-mono-text-secondary">{user.email}</td>
                          <td className="p-4">
                            <span className={`px-2 py-1 rounded-full text-xs ${user.is_admin ? 'bg-mono-accent/20 text-mono-accent' : 'bg-mono-input text-mono-text'}`}>
                              {user.is_admin ? 'Admin' : 'User'}
                            </span>
                          </td>
                          <td className="p-4">
                            <span className={`px-2 py-1 rounded-full text-xs ${user.is_verified ? 'bg-mono-success/20 text-mono-success' : 'bg-mono-warning/20 text-mono-warning'}`}>
                              {user.is_verified ? 'Verified' : 'Unverified'}
                            </span>
                          </td>
                          <td className="p-4">
                            <div className="flex gap-2">
                              <button
                                onClick={() => console.log('Toggle admin:', user.id)}
                                className="text-mono-accent hover:text-mono-accent-hover transition-colors text-sm"
                              >
                                {user.is_admin ? 'Demote' : 'Promote'}
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

const UserProfile = ({ onClose }) => {
  const { user, logout } = useAuth();
  const [userVotes, setUserVotes] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchUserVotes();
  }, []);

  const fetchUserVotes = async () => {
    try {
      const response = await axios.get(`${API}/user/votes`);
      setUserVotes(response.data);
    } catch (error) {
      console.error('Failed to fetch user votes:', error);
    }
    setLoading(false);
  };

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 z-50">
      <div className="bg-mono-card backdrop-blur-lg rounded-2xl p-8 w-full max-w-2xl max-h-[80vh] overflow-y-auto border border-mono-border shadow-mono">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-bold text-mono-text font-heading">User Profile</h2>
          <button
            onClick={onClose}
            className="text-mono-text hover:text-mono-accent transition-colors"
          >
            <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20">
              <path d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"/>
            </svg>
          </button>
        </div>

        <div className="mb-6 p-4 bg-mono-input/30 rounded-lg border border-mono-border">
          <h3 className="font-semibold text-mono-text mb-2">Account Information</h3>
          <div className="space-y-2">
            <p className="text-mono-text-secondary">Username: <span className="text-mono-text">{user?.username}</span></p>
            <p className="text-mono-text-secondary">Role: <span className="text-mono-text">{user?.is_admin ? 'Administrator' : 'Voter'}</span></p>
          </div>
        </div>

        <div className="mb-6">
          <h3 className="font-semibold text-mono-text mb-4">Voting History</h3>
          {loading ? (
            <div className="text-center py-4 text-mono-text-secondary">Loading...</div>
          ) : userVotes.length === 0 ? (
            <div className="text-center py-8">
              <div className="mx-auto w-16 h-16 bg-mono-input/30 rounded-full flex items-center justify-center mb-4">
                <svg className="w-8 h-8 text-mono-text-secondary" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/>
                </svg>
              </div>
              <p className="text-mono-text-secondary">No votes cast yet</p>
            </div>
          ) : (
            <div className="space-y-3">
              {userVotes.map((vote) => (
                <div key={vote.vote_id} className="flex justify-between items-center p-4 bg-mono-input/20 rounded-lg border border-mono-border">
                  <div>
                    <h4 className="font-semibold text-mono-text">{vote.election_title}</h4>
                    <p className="text-mono-text-secondary">Voted for: {vote.candidate_name}</p>
                    <p className="text-mono-text-secondary text-sm">{new Date(vote.timestamp).toLocaleString()}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-mono-text-secondary font-mono">{vote.block_hash.substring(0, 16)}...</p>
                    <button
                      onClick={() => alert(`Vote verified!\nBlock Hash: ${vote.block_hash}`)}
                      className="text-mono-accent hover:text-mono-accent-hover text-sm mt-1 transition-colors"
                    >
                      Verify Vote
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="flex gap-4">
          <button
            onClick={onClose}
            className="flex-1 px-6 py-3 bg-mono-input text-mono-text rounded-lg hover:bg-mono-input/80 transition-colors border border-mono-border"
          >
            Close
          </button>
          <button
            onClick={() => {
              logout();
              onClose();
            }}
            className="flex-1 bg-mono-accent text-mono-bg py-3 rounded-lg font-semibold hover:bg-mono-accent-hover transition-colors shadow-mono"
          >
            Logout
          </button>
        </div>
      </div>
    </div>
  );
};

const ElectionCard = ({ election, onVote, onViewResults, userVotes, parties }) => {
  const hasVoted = userVotes.some(vote => vote.election_id === election.id);
  const now = new Date();
  const startTime = new Date(election.start_time);
  const endTime = new Date(election.end_time);
  
  const isActive = now >= startTime && now <= endTime;
  const isUpcoming = now < startTime;
  const isEnded = now > endTime;

  const getStatusBadge = () => {
    if (isUpcoming) return <span className="px-3 py-1 bg-mono-warning/20 text-mono-warning rounded-full text-sm border border-mono-warning/30">Upcoming</span>;
    if (isActive) return <span className="px-3 py-1 bg-mono-success/20 text-mono-success rounded-full text-sm border border-mono-success/30">🔴 Live</span>;
    if (isEnded) return <span className="px-3 py-1 bg-mono-error/20 text-mono-error rounded-full text-sm border border-mono-error/30">Ended</span>;
  };

  const partyMap = parties.reduce((acc, party) => {
    acc[party.id] = party;
    return acc;
  }, {});

  return (
    <div className="bg-mono-card backdrop-blur-lg rounded-xl p-6 border border-mono-border hover:border-mono-accent/50 transition-all duration-300 shadow-mono">
      <div className="flex justify-between items-start mb-4">
        <h3 className="text-xl font-bold text-mono-text font-heading">{election.title}</h3>
        {getStatusBadge()}
      </div>
      
      <p className="text-mono-text-secondary mb-4">{election.description}</p>
      
      <div className="space-y-2 mb-4">
        <p className="text-sm text-mono-text-secondary">Start: <span className="text-mono-text">{new Date(election.start_time).toLocaleString()}</span></p>
        <p className="text-sm text-mono-text-secondary">End: <span className="text-mono-text">{new Date(election.end_time).toLocaleString()}</span></p>
        <p className="text-sm text-mono-text-secondary">Candidates: <span className="text-mono-text">{election.candidates.length}</span></p>
        {election.constituency && (
          <p className="text-sm text-mono-text-secondary">Constituency: <span className="text-mono-text">{election.constituency}</span></p>
        )}
      </div>

      {/* Candidate Preview */}
      <div className="mb-4">
        <p className="text-sm text-mono-text-secondary mb-2">Candidates:</p>
        <div className="space-y-1">
          {election.candidates.slice(0, 3).map((candidate) => {
            const party = partyMap[candidate.party_id];
            return (
              <div key={candidate.id} className="flex items-center gap-2 text-sm">
                <span className="text-mono-text">{candidate.name}</span>
                {party && (
                  <span className="text-mono-text-secondary">({party.symbol} {party.name})</span>
                )}
              </div>
            );
          })}
          {election.candidates.length > 3 && (
            <p className="text-xs text-mono-text-secondary">+{election.candidates.length - 3} more candidates</p>
          )}
        </div>
      </div>

      {hasVoted && (
        <div className="mb-4 p-3 bg-mono-success/10 border border-mono-success/30 rounded-lg">
          <p className="text-mono-success text-sm flex items-center">
            <svg className="w-4 h-4 mr-2" fill="currentColor" viewBox="0 0 20 20">
              <path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/>
            </svg>
            You have voted in this election
          </p>
        </div>
      )}

      <div className="flex gap-2">
        <button
          onClick={() => onVote(election)}
          disabled={!isActive || hasVoted}
          className="flex-1 bg-mono-accent text-mono-bg py-2 px-4 rounded-lg font-semibold hover:bg-mono-accent-hover transform hover:scale-105 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none shadow-mono"
        >
          {hasVoted ? 'Already Voted' : '🗳️ Vote Now'}
        </button>
        <button
          onClick={() => onViewResults(election.id)}
          className="px-4 py-2 bg-mono-input text-mono-text rounded-lg hover:bg-mono-input/80 transition-colors border border-mono-border"
        >
          Results
        </button>
      </div>
    </div>
  );
};

const VotingModal = ({ election, onClose, onVoteSubmit, parties }) => {
  const [selectedCandidate, setSelectedCandidate] = useState('');
  const [showAadharVerification, setShowAadharVerification] = useState(false);

  const partyMap = parties.reduce((acc, party) => {
    acc[party.id] = party;
    return acc;
  }, {});

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedCandidate) return;

    // Show Aadhar verification modal
    setShowAadharVerification(true);
  };

  const handleVoteVerified = () => {
    onVoteSubmit();
    setShowAadharVerification(false);
    onClose();
  };

  return (
    <>
      <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 z-50">
        <div className="bg-mono-card backdrop-blur-lg rounded-2xl p-8 w-full max-w-2xl max-h-[80vh] overflow-y-auto border border-mono-border shadow-mono">
          <div className="flex justify-between items-center mb-6">
            <div>
              <h2 className="text-2xl font-bold text-mono-text font-heading">{election.title}</h2>
              <p className="text-mono-text-secondary">🇮🇳 Secure Digital Voting</p>
            </div>
            <button
              onClick={onClose}
              className="text-mono-text hover:text-mono-accent transition-colors"
            >
              <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20">
                <path d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"/>
              </svg>
            </button>
          </div>

          <p className="text-mono-text-secondary mb-6">{election.description}</p>

          <form onSubmit={handleSubmit}>
            <div className="space-y-4 mb-6">
              {election.candidates.map((candidate) => {
                const party = partyMap[candidate.party_id];
                return (
                  <label
                    key={candidate.id}
                    className={`block p-4 rounded-lg border-2 cursor-pointer transition-all duration-200 ${
                      selectedCandidate === candidate.id
                        ? 'border-mono-accent bg-mono-accent/10'
                        : 'border-mono-border bg-mono-input/20 hover:border-mono-accent/50'
                    }`}
                  >
                    <input
                      type="radio"
                      name="candidate"
                      value={candidate.id}
                      checked={selectedCandidate === candidate.id}
                      onChange={(e) => setSelectedCandidate(e.target.value)}
                      className="sr-only"
                    />
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4">
                        {party && (
                          <div className="w-12 h-12 bg-mono-input rounded-full flex items-center justify-center text-2xl">
                            {party.symbol === 'Lotus' && '🪷'}
                            {party.symbol === 'Hand' && '✋'}
                            {party.symbol === 'Broom' && '🧹'}
                            {party.symbol === 'Flower' && '🌸'}
                            {party.symbol === 'Rising Sun' && '🌅'}
                            {party.symbol === 'Bow and Arrow' && '🏹'}
                            {party.symbol === 'Cricket Ball' && '🏏'}
                          </div>
                        )}
                        <div>
                          <h3 className="font-semibold text-mono-text text-lg">{candidate.name}</h3>
                          {party && (
                            <p className="text-mono-accent">
                              {party.symbol} - {party.name}
                            </p>
                          )}
                          <p className="text-mono-text-secondary text-sm mt-1">{candidate.description}</p>
                          {candidate.age && (
                            <p className="text-mono-text-secondary text-xs">Age: {candidate.age} • Education: {candidate.education}</p>
                          )}
                        </div>
                      </div>
                      {selectedCandidate === candidate.id && (
                        <div className="w-6 h-6 bg-mono-accent rounded-full flex items-center justify-center">
                          <svg className="w-4 h-4 text-mono-bg" fill="currentColor" viewBox="0 0 20 20">
                            <path d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"/>
                          </svg>
                        </div>
                      )}
                    </div>
                  </label>
                );
              })}
            </div>

            <div className="bg-orange-500/10 p-4 rounded-lg border border-orange-500/30 mb-6">
              <div className="flex items-center gap-2 mb-2">
                <span className="text-2xl">🇮🇳</span>
                <p className="text-mono-text font-semibold">Aadhar Verification Required</p>
              </div>
              <p className="text-mono-text-secondary text-sm">Your identity will be verified with Aadhar and OTP before casting your vote to ensure election security.</p>
            </div>

            <div className="flex gap-4">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 px-6 py-3 bg-mono-input text-mono-text rounded-lg hover:bg-mono-input/80 transition-colors border border-mono-border"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!selectedCandidate}
                className="flex-1 bg-mono-accent text-mono-bg py-3 rounded-lg font-semibold hover:bg-mono-accent-hover transform hover:scale-105 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none shadow-mono"
              >
                🇮🇳 Verify & Cast Vote
              </button>
            </div>
          </form>
        </div>
      </div>

      {showAadharVerification && (
        <AadharVerificationModal
          onClose={() => setShowAadharVerification(false)}
          onVerified={handleVoteVerified}
          electionId={election.id}
          candidateId={selectedCandidate}
        />
      )}
    </>
  );
};

const ResultsModal = ({ electionId, onClose }) => {
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchResults();
  }, [electionId]);

  const fetchResults = async () => {
    try {
      const response = await axios.get(`${API}/elections/${electionId}/results`);
      setResults(response.data);
    } catch (error) {
      console.error('Failed to fetch results:', error);
      alert('Failed to fetch election results');
    }
    setLoading(false);
  };

  if (loading) {
    return (
      <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 z-50">
        <div className="bg-mono-card backdrop-blur-lg rounded-2xl p-8 border border-mono-border shadow-mono">
          <div className="text-center text-mono-text">Loading results...</div>
        </div>
      </div>
    );
  }

  if (!results) {
    return (
      <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 z-50">
        <div className="bg-mono-card backdrop-blur-lg rounded-2xl p-8 border border-mono-border shadow-mono">
          <div className="text-center text-mono-error">Failed to load results</div>
          <button onClick={onClose} className="mt-4 bg-mono-accent text-mono-bg px-4 py-2 rounded-lg">Close</button>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 z-50">
      <div className="bg-mono-card backdrop-blur-lg rounded-2xl p-8 w-full max-w-3xl max-h-[80vh] overflow-y-auto border border-mono-border shadow-mono">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-bold text-mono-text font-heading">🇮🇳 Election Results</h2>
          <button
            onClick={onClose}
            className="text-mono-text hover:text-mono-accent transition-colors"
          >
            <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20">
              <path d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"/>
            </svg>
          </button>
        </div>

        <div className="mb-6">
          <h3 className="text-xl font-semibold text-mono-text mb-2">{results.election_title}</h3>
          <div className="flex items-center gap-4 text-sm text-mono-text-secondary">
            <span>Total Votes: <span className="text-mono-text font-semibold">{results.total_votes}</span></span>
            <span className={`px-2 py-1 rounded-full text-xs ${results.is_finalized ? 'bg-mono-success/20 text-mono-success border border-mono-success/30' : 'bg-mono-warning/20 text-mono-warning border border-mono-warning/30'}`}>
              {results.is_finalized ? 'Final Results' : 'Live Results'}
            </span>
          </div>
        </div>

        {results.total_votes === 0 ? (
          <div className="text-center py-8">
            <div className="mx-auto w-16 h-16 bg-mono-input/30 rounded-full flex items-center justify-center mb-4">
              <svg className="w-8 h-8 text-mono-text-secondary" fill="currentColor" viewBox="0 0 20 20">
                <path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/>
              </svg>
            </div>
            <p className="text-mono-text-secondary">No votes cast yet</p>
          </div>
        ) : (
          <div className="space-y-4 mb-6">
            {results.results.map((result, index) => (
              <div key={result.candidate_id} className="p-4 bg-mono-input/20 rounded-lg border border-mono-border">
                <div className="flex justify-between items-center mb-2">
                  <div className="flex items-center gap-3">
                    <span className={`px-3 py-1 rounded-full text-sm font-bold ${index === 0 ? 'bg-mono-accent text-mono-bg' : 'bg-mono-input text-mono-text'}`}>
                      #{index + 1}
                    </span>
                    <div>
                      <h4 className="font-semibold text-mono-text">{result.candidate_name}</h4>
                      <p className="text-mono-text-secondary text-sm">{result.party_name}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-lg font-bold text-mono-text">{result.vote_count} votes</div>
                    <div className="text-sm text-mono-text-secondary">{result.percentage}%</div>
                  </div>
                </div>
                <div className="w-full bg-mono-input/50 rounded-full h-3 overflow-hidden">
                  <div 
                    className={`h-full transition-all duration-1000 ease-out ${index === 0 ? 'bg-mono-accent' : 'bg-mono-text-secondary'}`}
                    style={{ width: `${result.percentage}%` }}
                  ></div>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="flex justify-end">
          <button
            onClick={onClose}
            className="px-6 py-3 bg-mono-accent text-mono-bg rounded-lg font-semibold hover:bg-mono-accent-hover transition-colors shadow-mono"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

const Dashboard = () => {
  const [elections, setElections] = useState([]);
  const [parties, setParties] = useState([]);
  const [userVotes, setUserVotes] = useState([]);
  const [selectedElection, setSelectedElection] = useState(null);
  const [showResults, setShowResults] = useState(null);
  const [showProfile, setShowProfile] = useState(false);
  const [showAdminPanel, setShowAdminPanel] = useState(false);
  const [loading, setLoading] = useState(true);
  const { user, logout } = useAuth();

  const fetchElections = async () => {
    try {
      const response = await axios.get(`${API}/elections`);
      setElections(response.data);
    } catch (error) {
      console.error('Failed to fetch elections:', error);
    }
  };

  const fetchParties = async () => {
    try {
      const response = await axios.get(`${API}/parties`);
      setParties(response.data);
    } catch (error) {
      console.error('Failed to fetch parties:', error);
    }
  };

  const fetchUserVotes = async () => {
    try {
      const response = await axios.get(`${API}/user/votes`);
      setUserVotes(response.data);
    } catch (error) {
      console.error('Failed to fetch user votes:', error);
    }
  };

  useEffect(() => {
    const loadData = async () => {
      await Promise.all([fetchElections(), fetchParties(), fetchUserVotes()]);
      setLoading(false);
    };
    loadData();
  }, []);

  const handleVote = (election) => {
    setSelectedElection(election);
  };

  const handleVoteSubmit = () => {
    fetchUserVotes(); // Refresh user votes
  };

  const handleViewResults = (electionId) => {
    setShowResults(electionId);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-mono-bg flex items-center justify-center">
        <div className="text-mono-text text-xl">Loading...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-mono-bg">
      <nav className="bg-mono-card backdrop-blur-lg border-b border-mono-border shadow-mono">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center">
              <div className="w-10 h-10 bg-mono-accent rounded-2xl flex items-center justify-center mr-3 election-logo">
                <svg className="w-6 h-6 text-mono-bg" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M12 2L2 7v10c0 5.55 3.84 9.74 9 11 5.16-1.26 9-5.45 9-11V7l-10-5z"/>
                </svg>
              </div>
              <div>
                <h1 className="text-xl font-bold text-mono-text font-heading">BLOCK VOTES</h1>
                <p className="text-xs text-mono-text-secondary">🇮🇳 Digital Election Platform</p>
              </div>
            </div>
            
            <div className="flex items-center space-x-4">
              <span className="text-mono-text">Welcome, {user?.username}</span>
              {user?.is_admin && (
                <>
                  <span className="px-2 py-1 bg-mono-accent/20 text-mono-accent rounded-full text-xs border border-mono-accent/30">Admin</span>
                  <button
                    onClick={() => setShowAdminPanel(true)}
                    className="p-2 bg-mono-accent/20 text-mono-accent rounded-lg hover:bg-mono-accent/30 transition-colors border border-mono-accent/30"
                    title="Admin Panel"
                  >
                    <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M11.49 3.17c-.38-1.56-2.6-1.56-2.98 0a1.532 1.532 0 01-2.286.948c-1.372-.836-2.942.734-2.106 2.106.54.886.061 2.042-.947 2.287-1.561.379-1.561 2.6 0 2.978a1.532 1.532 0 01.947 2.287c-.836 1.372.734 2.942 2.106 2.106a1.532 1.532 0 012.287.947c.379 1.561 2.6 1.561 2.978 0a1.533 1.533 0 012.287-.947c1.372.836 2.942-.734 2.106-2.106a1.533 1.533 0 01.947-2.287c1.561-.379 1.561-2.6 0-2.978a1.532 1.532 0 01-.947-2.287c.836-1.372-.734-2.942-2.106-2.106a1.532 1.532 0 01-2.287-.947zM10 13a3 3 0 100-6 3 3 0 000 6z" clipRule="evenodd"/>
                    </svg>
                  </button>
                </>
              )}
              <button
                onClick={() => setShowProfile(true)}
                className="p-2 bg-mono-input text-mono-text rounded-lg hover:bg-mono-input/80 transition-colors border border-mono-border"
                title="User Profile"
              >
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clipRule="evenodd"/>
                </svg>
              </button>
              <button
                onClick={logout}
                className="px-4 py-2 bg-mono-error/20 text-mono-error rounded-lg hover:bg-mono-error/30 transition-colors border border-mono-error/30"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h2 className="text-3xl font-bold text-mono-text mb-2 font-heading">🇮🇳 Elections Dashboard</h2>
          <p className="text-mono-text-secondary">Participate in secure, Aadhar-verified blockchain voting</p>
        </div>

        {elections.length === 0 ? (
          <div className="text-center py-12">
            <div className="mx-auto w-24 h-24 bg-mono-input/30 rounded-full flex items-center justify-center mb-4">
              <svg className="w-12 h-12 text-mono-text-secondary" fill="currentColor" viewBox="0 0 20 20">
                <path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/>
              </svg>
            </div>
            <h3 className="text-xl font-semibold text-mono-text mb-2">No Elections Available</h3>
            <p className="text-mono-text-secondary">Check back later for upcoming elections</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {elections.map((election) => (
              <ElectionCard
                key={election.id}
                election={election}
                onVote={handleVote}
                onViewResults={handleViewResults}
                userVotes={userVotes}
                parties={parties}
              />
            ))}
          </div>
        )}
      </main>

      {selectedElection && (
        <VotingModal
          election={selectedElection}
          onClose={() => setSelectedElection(null)}
          onVoteSubmit={handleVoteSubmit}
          parties={parties}
        />
      )}

      {showResults && (
        <ResultsModal
          electionId={showResults}
          onClose={() => setShowResults(null)}
        />
      )}

      {showProfile && (
        <UserProfile onClose={() => setShowProfile(false)} />
      )}

      {showAdminPanel && (
        <AdminPanel onClose={() => setShowAdminPanel(false)} />
      )}
    </div>
  );
};

function App() {
  const [showRegister, setShowRegister] = useState(false);
  
  return (
    <AuthProvider>
      <div className="App">
        <AuthenticatedApp 
          showRegister={showRegister}
          setShowRegister={setShowRegister}
        />
      </div>
    </AuthProvider>
  );
}

const AuthenticatedApp = ({ showRegister, setShowRegister }) => {
  const { isAuthenticated } = useAuth();

  if (!isAuthenticated) {
    return showRegister ? (
      <Register onSwitchToLogin={() => setShowRegister(false)} />
    ) : (
      <Login onSwitchToRegister={() => setShowRegister(true)} />
    );
  }

  return <Dashboard />;
};

export default App;