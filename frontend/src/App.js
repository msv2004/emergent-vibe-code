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
    <div className="min-h-screen bg-gradient-to-br from-blue-900 via-purple-900 to-indigo-900 flex items-center justify-center p-4">
      <div className="bg-white/10 backdrop-blur-lg rounded-2xl p-8 w-full max-w-md border border-white/20">
        <div className="text-center mb-8">
          <div className="mx-auto w-16 h-16 bg-gradient-to-r from-blue-400 to-purple-500 rounded-full flex items-center justify-center mb-4">
            <svg className="w-8 h-8 text-white" fill="currentColor" viewBox="0 0 20 20">
              <path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/>
            </svg>
          </div>
          <h2 className="text-3xl font-bold text-white mb-2">VoteChain</h2>
          <p className="text-blue-200">Secure Blockchain Voting</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <input
              type="text"
              placeholder="Username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full px-4 py-3 rounded-lg bg-white/10 border border-white/20 text-white placeholder-blue-200 focus:outline-none focus:ring-2 focus:ring-blue-400"
              required
            />
          </div>
          <div>
            <input
              type="password"
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-4 py-3 rounded-lg bg-white/10 border border-white/20 text-white placeholder-blue-200 focus:outline-none focus:ring-2 focus:ring-blue-400"
              required
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-gradient-to-r from-blue-500 to-purple-600 text-white py-3 rounded-lg font-semibold hover:from-blue-600 hover:to-purple-700 transform hover:scale-105 transition-all duration-200 disabled:opacity-50"
          >
            {loading ? 'Signing In...' : 'Sign In'}
          </button>
        </form>

        <div className="mt-6 text-center">
          <button
            onClick={onSwitchToRegister}
            className="text-blue-300 hover:text-blue-200 transition-colors"
          >
            Don't have an account? Register here
          </button>
          <div className="mt-4 p-4 bg-blue-900/30 rounded-lg border border-blue-500/30">
            <p className="text-sm text-blue-200 mb-2">Demo Credentials:</p>
            <p className="text-xs text-blue-300">Admin: admin / admin123</p>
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
    <div className="min-h-screen bg-gradient-to-br from-blue-900 via-purple-900 to-indigo-900 flex items-center justify-center p-4">
      <div className="bg-white/10 backdrop-blur-lg rounded-2xl p-8 w-full max-w-md border border-white/20">
        <div className="text-center mb-8">
          <div className="mx-auto w-16 h-16 bg-gradient-to-r from-blue-400 to-purple-500 rounded-full flex items-center justify-center mb-4">
            <svg className="w-8 h-8 text-white" fill="currentColor" viewBox="0 0 20 20">
              <path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/>
            </svg>
          </div>
          <h2 className="text-3xl font-bold text-white mb-2">Join VoteChain</h2>
          <p className="text-blue-200">Create your secure voting account</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <input
              type="text"
              placeholder="Username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full px-4 py-3 rounded-lg bg-white/10 border border-white/20 text-white placeholder-blue-200 focus:outline-none focus:ring-2 focus:ring-blue-400"
              required
            />
          </div>
          <div>
            <input
              type="email"
              placeholder="Email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-4 py-3 rounded-lg bg-white/10 border border-white/20 text-white placeholder-blue-200 focus:outline-none focus:ring-2 focus:ring-blue-400"
              required
            />
          </div>
          <div>
            <input
              type="password"
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-4 py-3 rounded-lg bg-white/10 border border-white/20 text-white placeholder-blue-200 focus:outline-none focus:ring-2 focus:ring-blue-400"
              required
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-gradient-to-r from-blue-500 to-purple-600 text-white py-3 rounded-lg font-semibold hover:from-blue-600 hover:to-purple-700 transform hover:scale-105 transition-all duration-200 disabled:opacity-50"
          >
            {loading ? 'Creating Account...' : 'Create Account'}
          </button>
        </form>

        <div className="mt-6 text-center">
          <button
            onClick={onSwitchToLogin}
            className="text-blue-300 hover:text-blue-200 transition-colors"
          >
            Already have an account? Sign in here
          </button>
        </div>
      </div>
    </div>
  );
};

const ElectionCard = ({ election, onVote, userVotes }) => {
  const hasVoted = userVotes.some(vote => vote.election_id === election.id);
  const now = new Date();
  const startTime = new Date(election.start_time);
  const endTime = new Date(election.end_time);
  
  const isActive = now >= startTime && now <= endTime;
  const isUpcoming = now < startTime;
  const isEnded = now > endTime;

  const getStatusBadge = () => {
    if (isUpcoming) return <span className="px-2 py-1 bg-yellow-500/20 text-yellow-300 rounded-full text-xs">Upcoming</span>;
    if (isActive) return <span className="px-2 py-1 bg-green-500/20 text-green-300 rounded-full text-xs">Active</span>;
    if (isEnded) return <span className="px-2 py-1 bg-red-500/20 text-red-300 rounded-full text-xs">Ended</span>;
  };

  return (
    <div className="bg-white/10 backdrop-blur-lg rounded-xl p-6 border border-white/20 hover:border-blue-400/50 transition-all duration-300">
      <div className="flex justify-between items-start mb-4">
        <h3 className="text-xl font-bold text-white">{election.title}</h3>
        {getStatusBadge()}
      </div>
      
      <p className="text-blue-200 mb-4">{election.description}</p>
      
      <div className="space-y-2 mb-4">
        <p className="text-sm text-blue-300">Start: {new Date(election.start_time).toLocaleString()}</p>
        <p className="text-sm text-blue-300">End: {new Date(election.end_time).toLocaleString()}</p>
        <p className="text-sm text-blue-300">Candidates: {election.candidates.length}</p>
      </div>

      {hasVoted && (
        <div className="mb-4 p-3 bg-green-500/20 border border-green-400/30 rounded-lg">
          <p className="text-green-300 text-sm flex items-center">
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
          className="flex-1 bg-gradient-to-r from-blue-500 to-purple-600 text-white py-2 px-4 rounded-lg font-semibold hover:from-blue-600 hover:to-purple-700 transform hover:scale-105 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none"
        >
          {hasVoted ? 'Already Voted' : 'Vote Now'}
        </button>
        <button
          onClick={() => window.open(`#/results/${election.id}`, '_blank')}
          className="px-4 py-2 bg-white/10 text-white rounded-lg hover:bg-white/20 transition-colors"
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
      
      alert('Vote cast successfully!');
      onVoteSubmit();
      onClose();
    } catch (error) {
      alert('Failed to cast vote: ' + (error.response?.data?.detail || error.message));
    }
    setLoading(false);
  };

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
      <div className="bg-white/10 backdrop-blur-lg rounded-2xl p-8 w-full max-w-2xl max-h-[80vh] overflow-y-auto border border-white/20">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-bold text-white">{election.title}</h2>
          <button
            onClick={onClose}
            className="text-white hover:text-red-300 transition-colors"
          >
            <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20">
              <path d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"/>
            </svg>
          </button>
        </div>

        <p className="text-blue-200 mb-6">{election.description}</p>

        <form onSubmit={handleSubmit}>
          <div className="space-y-4 mb-6">
            {election.candidates.map((candidate) => (
              <label
                key={candidate.id}
                className={`block p-4 rounded-lg border-2 cursor-pointer transition-all duration-200 ${
                  selectedCandidate === candidate.id
                    ? 'border-blue-400 bg-blue-500/20'
                    : 'border-white/20 bg-white/5 hover:border-blue-400/50'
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
                    <h3 className="font-semibold text-white text-lg">{candidate.name}</h3>
                    <p className="text-blue-300">{candidate.party}</p>
                    <p className="text-blue-200 text-sm mt-1">{candidate.description}</p>
                  </div>
                  {selectedCandidate === candidate.id && (
                    <div className="w-6 h-6 bg-blue-500 rounded-full flex items-center justify-center">
                      <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 20 20">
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
              className="flex-1 px-6 py-3 bg-white/10 text-white rounded-lg hover:bg-white/20 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!selectedCandidate || loading}
              className="flex-1 bg-gradient-to-r from-blue-500 to-purple-600 text-white py-3 rounded-lg font-semibold hover:from-blue-600 hover:to-purple-700 transform hover:scale-105 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none"
            >
              {loading ? 'Casting Vote...' : 'Cast Vote'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

const Dashboard = () => {
  const [elections, setElections] = useState([]);
  const [userVotes, setUserVotes] = useState([]);
  const [selectedElection, setSelectedElection] = useState(null);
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

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-900 via-purple-900 to-indigo-900 flex items-center justify-center">
        <div className="text-white text-xl">Loading...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-900 via-purple-900 to-indigo-900">
      <nav className="bg-white/10 backdrop-blur-lg border-b border-white/20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center">
              <div className="w-8 h-8 bg-gradient-to-r from-blue-400 to-purple-500 rounded-full flex items-center justify-center mr-3">
                <svg className="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/>
                </svg>
              </div>
              <h1 className="text-xl font-bold text-white">VoteChain</h1>
            </div>
            
            <div className="flex items-center space-x-4">
              <span className="text-white">Welcome, {user?.username}</span>
              {user?.is_admin && (
                <span className="px-2 py-1 bg-purple-500/20 text-purple-300 rounded-full text-xs">Admin</span>
              )}
              <button
                onClick={logout}
                className="px-4 py-2 bg-red-500/20 text-red-300 rounded-lg hover:bg-red-500/30 transition-colors"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h2 className="text-3xl font-bold text-white mb-2">Active Elections</h2>
          <p className="text-blue-200">Participate in secure, transparent voting</p>
        </div>

        {elections.length === 0 ? (
          <div className="text-center py-12">
            <div className="mx-auto w-24 h-24 bg-white/10 rounded-full flex items-center justify-center mb-4">
              <svg className="w-12 h-12 text-blue-300" fill="currentColor" viewBox="0 0 20 20">
                <path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/>
              </svg>
            </div>
            <h3 className="text-xl font-semibold text-white mb-2">No Elections Available</h3>
            <p className="text-blue-200">Check back later for upcoming elections</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {elections.map((election) => (
              <ElectionCard
                key={election.id}
                election={election}
                onVote={handleVote}
                userVotes={userVotes}
              />
            ))}
          </div>
        )}

        {userVotes.length > 0 && (
          <div className="mt-12">
            <h3 className="text-2xl font-bold text-white mb-6">Your Voting History</h3>
            <div className="bg-white/10 backdrop-blur-lg rounded-xl p-6 border border-white/20">
              <div className="space-y-4">
                {userVotes.map((vote) => (
                  <div key={vote.vote_id} className="flex justify-between items-center p-4 bg-white/5 rounded-lg">
                    <div>
                      <h4 className="font-semibold text-white">{vote.election_title}</h4>
                      <p className="text-blue-300">Voted for: {vote.candidate_name}</p>
                      <p className="text-blue-200 text-sm">{new Date(vote.timestamp).toLocaleString()}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-blue-300 font-mono">{vote.block_hash.substring(0, 16)}...</p>
                      <button
                        onClick={() => window.open(`#/verify/${vote.vote_id}`, '_blank')}
                        className="text-blue-400 hover:text-blue-300 text-sm mt-1"
                      >
                        Verify Vote
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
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