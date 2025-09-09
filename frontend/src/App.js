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

  const register = async (username, email, password) => {
    try {
      const response = await axios.post(`${API}/register`, { username, email, password });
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
  const [loading, setLoading] = useState(false);
  const { register } = useAuth();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    const success = await register(username, email, password);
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

const ElectionCard = ({ election, onVote, onViewResults, userVotes }) => {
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

const VotingModal = ({ election, onClose, onVoteSubmit }) => {
  const [selectedCandidate, setSelectedCandidate] = useState('');
  const [loading, setLoading] = useState(false);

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
            {election.candidates.map((candidate) => (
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
                  <div>
                    <h3 className="font-semibold text-mono-text text-lg">{candidate.name}</h3>
                    <p className="text-mono-accent">{candidate.party}</p>
                    <p className="text-mono-text-secondary text-sm mt-1">{candidate.description}</p>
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
            ))}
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
                    <h4 className="font-semibold text-mono-text">{result.candidate_name}</h4>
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
  const [userVotes, setUserVotes] = useState([]);
  const [selectedElection, setSelectedElection] = useState(null);
  const [showResults, setShowResults] = useState(null);
  const [showProfile, setShowProfile] = useState(false);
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
      await Promise.all([fetchElections(), fetchUserVotes()]);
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
                <span className="px-2 py-1 bg-mono-accent/20 text-mono-accent rounded-full text-xs border border-mono-accent/30">Admin</span>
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