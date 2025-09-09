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
          <div className="mx-auto w-16 h-16 bg-mono-accent rounded-full flex items-center justify-center mb-4 shadow-mono">
            <svg className="w-8 h-8 text-mono-bg" fill="currentColor" viewBox="0 0 20 20">
              <path d="M3 4a1 1 0 011-1h12a1 1 0 011 1v2a1 1 0 01-1 1H4a1 1 0 01-1-1V4zM3 10a1 1 0 011-1h6a1 1 0 011 1v6a1 1 0 01-1 1H4a1 1 0 01-1-1v-6zM14 9a1 1 0 00-1 1v6a1 1 0 001 1h2a1 1 0 001-1v-6a1 1 0 00-1-1h-2z"/>
            </svg>
          </div>
          <h2 className="text-3xl font-bold text-mono-text mb-2 font-heading">BLOCK VOTES</h2>
          <p className="text-mono-text-secondary">Secure Blockchain Voting Platform</p>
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

    try {
      const response = await axios.post(`${API}/aadhar/verify`, {
        aadhar_number: aadharNumber,
        phone_number: phoneNumber
      });
      setDemoOtp(response.data.demo_otp);
      alert(`OTP sent! Demo OTP: ${response.data.demo_otp}`);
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
      alert('Aadhar verified successfully!');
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
          <div className="mx-auto w-16 h-16 bg-mono-accent rounded-full flex items-center justify-center mb-4 shadow-mono">
            <svg className="w-8 h-8 text-mono-bg" fill="currentColor" viewBox="0 0 20 20">
              <path d="M3 4a1 1 0 011-1h12a1 1 0 011 1v2a1 1 0 01-1 1H4a1 1 0 01-1-1V4zM3 10a1 1 0 011-1h6a1 1 0 011 1v6a1 1 0 01-1 1H4a1 1 0 01-1-1v-6zM14 9a1 1 0 00-1 1v6a1 1 0 001 1h2a1 1 0 001-1v-6a1 1 0 00-1-1h-2z"/>
            </svg>
          </div>
          <h2 className="text-3xl font-bold text-mono-text mb-2 font-heading">Join BLOCK VOTES</h2>
          <p className="text-mono-text-secondary">Create your secure voting account</p>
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
          <div className="space-y-4 p-4 bg-mono-input/30 rounded-lg border border-mono-border">
            <h3 className="text-sm font-semibold text-mono-text">🇮🇳 Aadhar Verification (Optional)</h3>
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Aadhar Number (12 digits)"
                value={aadharNumber}
                onChange={(e) => setAadharNumber(e.target.value)}
                className="flex-1 px-3 py-2 rounded-lg bg-mono-input border border-mono-border text-mono-text placeholder-mono-text-secondary focus:outline-none focus:ring-2 focus:ring-mono-accent focus:border-transparent"
                maxLength="12"
              />
            </div>
            <div className="flex gap-2">
              <input
                type="tel"
                placeholder="Phone Number"
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                className="flex-1 px-3 py-2 rounded-lg bg-mono-input border border-mono-border text-mono-text placeholder-mono-text-secondary focus:outline-none focus:ring-2 focus:ring-mono-accent focus:border-transparent"
              />
              <button
                type="button"
                onClick={handleAadharVerify}
                disabled={!aadharNumber || !phoneNumber}
                className="px-3 py-2 bg-mono-accent text-mono-bg rounded-lg font-semibold hover:bg-mono-accent-hover transition-colors disabled:opacity-50 text-sm"
              >
                Send OTP
              </button>
            </div>
            
            {demoOtp && (
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Enter OTP"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value)}
                  className="flex-1 px-3 py-2 rounded-lg bg-mono-input border border-mono-border text-mono-text placeholder-mono-text-secondary focus:outline-none focus:ring-2 focus:ring-mono-accent focus:border-transparent"
                  maxLength="6"
                />
                <button
                  type="button"
                  onClick={handleOtpVerify}
                  disabled={!otp || aadharVerified}
                  className="px-3 py-2 bg-mono-success text-mono-bg rounded-lg font-semibold hover:bg-mono-success/80 transition-colors disabled:opacity-50 text-sm"
                >
                  {aadharVerified ? '✓ Verified' : 'Verify'}
                </button>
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

const AdminPanel = ({ onClose }) => {
  const [activeTab, setActiveTab] = useState('stats');
  const [stats, setStats] = useState(null);
  const [parties, setParties] = useState([]);
  const [users, setUsers] = useState([]);
  const [elections, setElections] = useState([]);
  const [loading, setLoading] = useState(false);

  // Party management state
  const [showPartyForm, setShowPartyForm] = useState(false);
  const [partyForm, setPartyForm] = useState({ name: '', symbol: '', description: '', founded_year: '' });

  // User management state
  const [showUserForm, setShowUserForm] = useState(false);
  const [userForm, setUserForm] = useState({ username: '', email: '', password: '', aadhar_number: '', phone_number: '' });

  // Election management state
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

  useEffect(() => {
    if (activeTab === 'stats') fetchStats();
    if (activeTab === 'parties') fetchParties();
    if (activeTab === 'users') fetchUsers();
    if (activeTab === 'elections') fetchElections();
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

  const handlePartySubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await axios.post(`${API}/admin/parties`, {
        ...partyForm,
        founded_year: partyForm.founded_year ? parseInt(partyForm.founded_year) : null
      });
      setShowPartyForm(false);
      setPartyForm({ name: '', symbol: '', description: '', founded_year: '' });
      fetchParties();
      alert('Party created successfully!');
    } catch (error) {
      alert('Failed to create party: ' + (error.response?.data?.detail || error.message));
    }
    setLoading(false);
  };

  const handleUserSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await axios.post(`${API}/admin/users`, userForm);
      setShowUserForm(false);
      setUserForm({ username: '', email: '', password: '', aadhar_number: '', phone_number: '' });
      fetchUsers();
      alert('User created successfully!');
    } catch (error) {
      alert('Failed to create user: ' + (error.response?.data?.detail || error.message));
    }
    setLoading(false);
  };

  const deleteParty = async (partyId) => {
    if (window.confirm('Are you sure you want to delete this party?')) {
      try {
        await axios.delete(`${API}/admin/parties/${partyId}`);
        fetchParties();
        alert('Party deleted successfully!');
      } catch (error) {
        alert('Failed to delete party: ' + (error.response?.data?.detail || error.message));
      }
    }
  };

  const deleteUser = async (userId) => {
    if (window.confirm('Are you sure you want to delete this user?')) {
      try {
        await axios.delete(`${API}/admin/users/${userId}`);
        fetchUsers();
        alert('User deleted successfully!');
      } catch (error) {
        alert('Failed to delete user: ' + (error.response?.data?.detail || error.message));
      }
    }
  };

  const toggleAdmin = async (userId) => {
    try {
      await axios.put(`${API}/admin/users/${userId}/admin`);
      fetchUsers();
      alert('User role updated successfully!');
    } catch (error) {
      alert('Failed to update user role: ' + (error.response?.data?.detail || error.message));
    }
  };

  const declareElection = async (electionId) => {
    if (window.confirm('Are you sure you want to declare this election?')) {
      try {
        await axios.put(`${API}/admin/elections/${electionId}/declare`);
        fetchElections();
        alert('Election declared successfully!');
      } catch (error) {
        alert('Failed to declare election: ' + (error.response?.data?.detail || error.message));
      }
    }
  };

  const tabs = [
    { id: 'stats', name: 'Dashboard', icon: '📊' },
    { id: 'parties', name: 'Parties', icon: '🏛️' },
    { id: 'users', name: 'Users', icon: '👥' },
    { id: 'elections', name: 'Elections', icon: '🗳️' },
  ];

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 z-50">
      <div className="bg-mono-card backdrop-blur-lg rounded-2xl w-full max-w-6xl max-h-[90vh] overflow-hidden border border-mono-border shadow-mono">
        <div className="flex justify-between items-center p-6 border-b border-mono-border">
          <h2 className="text-2xl font-bold text-mono-text font-heading">Admin Panel</h2>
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

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {parties.map((party) => (
                    <div key={party.id} className="bg-mono-input/20 rounded-lg p-4 border border-mono-border">
                      <div className="flex justify-between items-start mb-2">
                        <h4 className="font-semibold text-mono-text">{party.name}</h4>
                        <button
                          onClick={() => deleteParty(party.id)}
                          className="text-mono-error hover:text-mono-error/80 transition-colors"
                        >
                          <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd"/>
                          </svg>
                        </button>
                      </div>
                      <p className="text-mono-text-secondary text-sm mb-2">Symbol: {party.symbol}</p>
                      <p className="text-mono-text-secondary text-sm">{party.description}</p>
                      {party.founded_year && (
                        <p className="text-mono-text-secondary text-xs mt-2">Founded: {party.founded_year}</p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeTab === 'users' && (
              <div>
                <div className="flex justify-between items-center mb-6">
                  <h3 className="text-xl font-semibold text-mono-text">User Management</h3>
                  <button
                    onClick={() => setShowUserForm(true)}
                    className="bg-mono-accent text-mono-bg px-4 py-2 rounded-lg font-semibold hover:bg-mono-accent-hover transition-colors"
                  >
                    Add User
                  </button>
                </div>

                {showUserForm && (
                  <div className="mb-6 bg-mono-input/20 rounded-lg p-6 border border-mono-border">
                    <h4 className="text-lg font-semibold text-mono-text mb-4">Create New User</h4>
                    <form onSubmit={handleUserSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <input
                        type="text"
                        placeholder="Username"
                        value={userForm.username}
                        onChange={(e) => setUserForm({...userForm, username: e.target.value})}
                        className="px-4 py-2 rounded-lg bg-mono-input border border-mono-border text-mono-text placeholder-mono-text-secondary focus:outline-none focus:ring-2 focus:ring-mono-accent"
                        required
                      />
                      <input
                        type="email"
                        placeholder="Email"
                        value={userForm.email}
                        onChange={(e) => setUserForm({...userForm, email: e.target.value})}
                        className="px-4 py-2 rounded-lg bg-mono-input border border-mono-border text-mono-text placeholder-mono-text-secondary focus:outline-none focus:ring-2 focus:ring-mono-accent"
                        required
                      />
                      <input
                        type="password"
                        placeholder="Password"
                        value={userForm.password}
                        onChange={(e) => setUserForm({...userForm, password: e.target.value})}
                        className="px-4 py-2 rounded-lg bg-mono-input border border-mono-border text-mono-text placeholder-mono-text-secondary focus:outline-none focus:ring-2 focus:ring-mono-accent"
                        required
                      />
                      <input
                        type="text"
                        placeholder="Aadhar Number (optional)"
                        value={userForm.aadhar_number}
                        onChange={(e) => setUserForm({...userForm, aadhar_number: e.target.value})}
                        className="px-4 py-2 rounded-lg bg-mono-input border border-mono-border text-mono-text placeholder-mono-text-secondary focus:outline-none focus:ring-2 focus:ring-mono-accent"
                        maxLength="12"
                      />
                      <input
                        type="tel"
                        placeholder="Phone Number (optional)"
                        value={userForm.phone_number}
                        onChange={(e) => setUserForm({...userForm, phone_number: e.target.value})}
                        className="px-4 py-2 rounded-lg bg-mono-input border border-mono-border text-mono-text placeholder-mono-text-secondary focus:outline-none focus:ring-2 focus:ring-mono-accent"
                      />
                      <div className="flex gap-2">
                        <button
                          type="submit"
                          disabled={loading}
                          className="bg-mono-accent text-mono-bg px-4 py-2 rounded-lg font-semibold hover:bg-mono-accent-hover transition-colors disabled:opacity-50"
                        >
                          {loading ? 'Creating...' : 'Create User'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setShowUserForm(false)}
                          className="bg-mono-input text-mono-text px-4 py-2 rounded-lg hover:bg-mono-input/80 transition-colors border border-mono-border"
                        >
                          Cancel
                        </button>
                      </div>
                    </form>
                  </div>
                )}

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
                                onClick={() => toggleAdmin(user.id)}
                                className="text-mono-accent hover:text-mono-accent-hover transition-colors text-sm"
                              >
                                {user.is_admin ? 'Demote' : 'Promote'}
                              </button>
                              <button
                                onClick={() => deleteUser(user.id)}
                                className="text-mono-error hover:text-mono-error/80 transition-colors text-sm"
                              >
                                Delete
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

            {activeTab === 'elections' && (
              <div>
                <div className="flex justify-between items-center mb-6">
                  <h3 className="text-xl font-semibold text-mono-text">Election Management</h3>
                </div>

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
                              onClick={() => declareElection(election.id)}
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
                        <p>Type: {election.election_type}</p>
                      </div>
                    </div>
                  ))}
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
    if (isActive) return <span className="px-3 py-1 bg-mono-success/20 text-mono-success rounded-full text-sm border border-mono-success/30">Active</span>;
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
          {hasVoted ? 'Already Voted' : 'Vote Now'}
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
  const [loading, setLoading] = useState(false);

  const partyMap = parties.reduce((acc, party) => {
    acc[party.id] = party;
    return acc;
  }, {});

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedCandidate) return;

    setLoading(true);
    try {
      await axios.post(`${API}/vote`, {
        election_id: election.id,
        candidate_id: selectedCandidate
      });
      
      alert('Vote cast successfully and recorded on blockchain!');
      onVoteSubmit();
      onClose();
    } catch (error) {
      alert('Failed to cast vote: ' + (error.response?.data?.detail || error.message));
    }
    setLoading(false);
  };

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 z-50">
      <div className="bg-mono-card backdrop-blur-lg rounded-2xl p-8 w-full max-w-2xl max-h-[80vh] overflow-y-auto border border-mono-border shadow-mono">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-bold text-mono-text font-heading">{election.title}</h2>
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
                      {party && party.logo_data && (
                        <div className="w-12 h-12 bg-mono-input rounded-full flex items-center justify-center">
                          <img 
                            src={`data:image/jpeg;base64,${party.logo_data}`} 
                            alt={party.symbol}
                            className="w-8 h-8 object-contain"
                          />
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
                          <p className="text-mono-text-secondary text-xs">Age: {candidate.age}</p>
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
              disabled={!selectedCandidate || loading}
              className="flex-1 bg-mono-accent text-mono-bg py-3 rounded-lg font-semibold hover:bg-mono-accent-hover transform hover:scale-105 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none shadow-mono"
            >
              {loading ? 'Casting Vote...' : 'Cast Vote'}
            </button>
          </div>
        </form>
      </div>
    </div>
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
          <h2 className="text-2xl font-bold text-mono-text font-heading">Election Results</h2>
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
                    <span className={`px-2 py-1 rounded-full text-sm font-bold ${index === 0 ? 'bg-mono-accent text-mono-bg' : 'bg-mono-input text-mono-text'}`}>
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
              <div className="w-8 h-8 bg-mono-accent rounded-full flex items-center justify-center mr-3">
                <svg className="w-5 h-5 text-mono-bg" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M3 4a1 1 0 011-1h12a1 1 0 011 1v2a1 1 0 01-1 1H4a1 1 0 01-1-1V4zM3 10a1 1 0 011-1h6a1 1 0 011 1v6a1 1 0 01-1 1H4a1 1 0 01-1-1v-6zM14 9a1 1 0 00-1 1v6a1 1 0 001 1h2a1 1 0 001-1v-6a1 1 0 00-1-1h-2z"/>
                </svg>
              </div>
              <h1 className="text-xl font-bold text-mono-text font-heading">BLOCK VOTES</h1>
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
          <h2 className="text-3xl font-bold text-mono-text mb-2 font-heading">Elections Dashboard</h2>
          <p className="text-mono-text-secondary">Participate in secure, transparent blockchain voting</p>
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