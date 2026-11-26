import { useEffect, useState } from 'react';
import api from './api';

export default function App() {
  const [user, setUser] = useState(null);
  const [authMode, setAuthMode] = useState('login');
  const [authForm, setAuthForm] = useState({
    name: '',
    email: '',
    password: '',
  });
  const [authError, setAuthError] = useState('');

  const [tickets, setTickets] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [newTicket, setNewTicket] = useState({
    title: '',
    description: '',
    category: 'General',
    priority: 'medium',
  });

  const [selectedId, setSelectedId] = useState(null);
  const [detail, setDetail] = useState(null);
  const [commentText, setCommentText] = useState('');
  const [statusUpdate, setStatusUpdate] = useState('');
  const [priorityUpdate, setPriorityUpdate] = useState('');
  const [feedback, setFeedback] = useState('');

  const loadUser = async () => {
    const token = localStorage.getItem('token');
    if (!token) return;
    try {
      const res = await api.get('/auth/me');
      setUser(res.data.user);
    } catch {
      localStorage.removeItem('token');
      setUser(null);
    }
  };

  const loadTickets = async (statusVal = statusFilter, priorityVal = priorityFilter) => {
    if (!localStorage.getItem('token')) return;
    try {
      const params = {};
      if (statusVal) params.status = statusVal;
      if (priorityVal) params.priority = priorityVal;
      const res = await api.get('/tickets', { params });
      setTickets(res.data.tickets || []);
    } catch (err) {
      setFeedback(err.response?.data?.message || 'Failed to load tickets');
    }
  };

  const loadTicketDetail = async (id) => {
    if (!id) return;
    try {
      const res = await api.get(`/tickets/${id}`);
      setDetail(res.data);
      setStatusUpdate(res.data.ticket.status);
      setPriorityUpdate(res.data.ticket.priority);
    } catch (err) {
      setFeedback(err.response?.data?.message || 'Failed to load ticket details');
    }
  };

  useEffect(() => {
    loadUser();
  }, []);

  useEffect(() => {
    if (user) {
      loadTickets(statusFilter, priorityFilter);
    }
  }, [user, statusFilter, priorityFilter]);

  useEffect(() => {
    if (selectedId) {
      loadTicketDetail(selectedId);
    } else {
      setDetail(null);
    }
  }, [selectedId]);

  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    setAuthError('');
    try {
      const endpoint = authMode === 'login' ? '/auth/login' : '/auth/register';
      const payload =
        authMode === 'login'
          ? { email: authForm.email, password: authForm.password }
          : authForm;
      const res = await api.post(endpoint, payload);
      localStorage.setItem('token', res.data.token);
      setUser(res.data.user);
      setAuthForm({ name: '', email: '', password: '' });
    } catch (err) {
      setAuthError(err.response?.data?.message || 'Authentication failed');
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    setUser(null);
    setTickets([]);
    setSelectedId(null);
    setDetail(null);
  };

  const handleCreateTicket = async (e) => {
    e.preventDefault();
    setFeedback('');
    try {
      const res = await api.post('/tickets', newTicket);
      setNewTicket({
        title: '',
        description: '',
        category: 'General',
        priority: 'medium',
      });
      await loadTickets();
      setSelectedId(res.data.ticket._id);
      setFeedback('Ticket created');
    } catch (err) {
      setFeedback(err.response?.data?.message || 'Could not create ticket');
    }
  };

  const handleTicketMetaUpdate = async (e) => {
    e.preventDefault();
    if (!selectedId) return;
    setFeedback('');
    try {
      const payload = { priority: priorityUpdate };
      if (user?.role === 'admin') {
        payload.status = statusUpdate;
      }
      await api.patch(`/tickets/${selectedId}`, payload);
      await loadTickets();
      await loadTicketDetail(selectedId);
      setFeedback('Ticket updated');
    } catch (err) {
      setFeedback(err.response?.data?.message || 'Update failed');
    }
  };

  const handleAddComment = async (e) => {
    e.preventDefault();
    if (!selectedId || !commentText.trim()) return;
    setFeedback('');
    try {
      await api.post(`/tickets/${selectedId}/comments`, { message: commentText });
      setCommentText('');
      await loadTicketDetail(selectedId);
      setFeedback('Comment posted');
    } catch (err) {
      setFeedback(err.response?.data?.message || 'Could not post comment');
    }
  };

  const handleDeleteTicket = async (id) => {
    setFeedback('');
    try {
      await api.delete(`/tickets/${id}`);
      if (selectedId === id) {
        setSelectedId(null);
      }
      await loadTickets();
      setFeedback('Ticket deleted');
    } catch (err) {
      setFeedback(err.response?.data?.message || 'Could not delete ticket');
    }
  };

  if (!user) {
    return (
      <div style={{ maxWidth: 420, margin: '60px auto', fontFamily: 'sans-serif' }}>
        <h2>Support Ticket System</h2>
        <div style={{ marginBottom: 16 }}>
          <button type="button" onClick={() => setAuthMode('login')}>
            Login
          </button>
          <button
            type="button"
            onClick={() => setAuthMode('register')}
            style={{ marginLeft: 8 }}
          >
            Register
          </button>
        </div>
        <form onSubmit={handleAuthSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {authMode === 'register' && (
            <input
              type="text"
              placeholder="Full Name"
              value={authForm.name}
              onChange={(e) => setAuthForm({ ...authForm, name: e.target.value })}
              required
            />
          )}
          <input
            type="email"
            placeholder="Email"
            value={authForm.email}
            onChange={(e) => setAuthForm({ ...authForm, email: e.target.value })}
            required
          />
          <input
            type="password"
            placeholder="Password (min 6 chars)"
            value={authForm.password}
            onChange={(e) => setAuthForm({ ...authForm, password: e.target.value })}
            required
          />
          <button type="submit">
            {authMode === 'login' ? 'Sign In' : 'Create Account'}
          </button>
        </form>
        {authError && <p style={{ color: 'crimson' }}>{authError}</p>}
      </div>
    );
  }

  return (
    <div style={{ maxWidth: 1100, margin: '24px auto', padding: '0 16px', fontFamily: 'sans-serif' }}>
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h2 style={{ margin: 0 }}>Support Ticket Dashboard</h2>
          <small>
            Signed in as <strong>{user.name}</strong> ({user.role})
          </small>
        </div>
        <button type="button" onClick={handleLogout}>
          Logout
        </button>
      </header>

      {feedback && (
        <p style={{ background: '#f2f4f8', padding: '8px 12px', borderRadius: 4 }}>{feedback}</p>
      )}

      <section style={{ marginTop: 20, padding: 14, border: '1px solid #ddd', borderRadius: 6 }}>
        <h3>Create Ticket</h3>
        <form onSubmit={handleCreateTicket} style={{ display: 'grid', gap: 10 }}>
          <input
            type="text"
            placeholder="Issue title"
            value={newTicket.title}
            onChange={(e) => setNewTicket({ ...newTicket, title: e.target.value })}
            required
          />
          <textarea
            placeholder="Describe the issue"
            rows={3}
            value={newTicket.description}
            onChange={(e) => setNewTicket({ ...newTicket, description: e.target.value })}
            required
          />
          <div style={{ display: 'flex', gap: 10 }}>
            <input
              type="text"
              placeholder="Category"
              value={newTicket.category}
              onChange={(e) => setNewTicket({ ...newTicket, category: e.target.value })}
            />
            <select
              value={newTicket.priority}
              onChange={(e) => setNewTicket({ ...newTicket, priority: e.target.value })}
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
              <option value="urgent">Urgent</option>
            </select>
            <button type="submit">Submit Ticket</button>
          </div>
        </form>
      </section>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.2fr', gap: 20, marginTop: 24 }}>
        <section style={{ padding: 14, border: '1px solid #ddd', borderRadius: 6 }}>
          <h3>Tickets ({tickets.length})</h3>
          <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="">All Statuses</option>
              <option value="open">Open</option>
              <option value="in_progress">In Progress</option>
              <option value="resolved">Resolved</option>
              <option value="closed">Closed</option>
            </select>
            <select value={priorityFilter} onChange={(e) => setPriorityFilter(e.target.value)}>
              <option value="">All Priorities</option>
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
              <option value="urgent">Urgent</option>
            </select>
          </div>

          <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
            {tickets.map((t) => (
              <li
                key={t._id}
                style={{
                  borderBottom: '1px solid #eee',
                  padding: '10px 0',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <div onClick={() => setSelectedId(t._id)} style={{ cursor: 'pointer' }}>
                  <strong>{t.title}</strong>
                  <div>
                    <small>
                      Status: {t.status} | Priority: {t.priority} | Category: {t.category}
                    </small>
                  </div>
                </div>
                <button type="button" onClick={() => handleDeleteTicket(t._id)}>
                  Delete
                </button>
              </li>
            ))}
          </ul>
        </section>

        <section style={{ padding: 14, border: '1px solid #ddd', borderRadius: 6 }}>
          <h3>Ticket Details & Activity</h3>
          {!detail ? (
            <p>Select a ticket from the list to view comments and activity events.</p>
          ) : (
            <div>
              <h4>{detail.ticket.title}</h4>
              <p>{detail.ticket.description}</p>
              <small>
                Created by: {detail.ticket.createdBy?.name} ({detail.ticket.createdBy?.email})
              </small>

              <form onSubmit={handleTicketMetaUpdate} style={{ marginTop: 12, display: 'flex', gap: 8 }}>
                {user.role === 'admin' && (
                  <select value={statusUpdate} onChange={(e) => setStatusUpdate(e.target.value)}>
                    <option value="open">open</option>
                    <option value="in_progress">in_progress</option>
                    <option value="resolved">resolved</option>
                    <option value="closed">closed</option>
                  </select>
                )}
                <select value={priorityUpdate} onChange={(e) => setPriorityUpdate(e.target.value)}>
                  <option value="low">low</option>
                  <option value="medium">medium</option>
                  <option value="high">high</option>
                  <option value="urgent">urgent</option>
                </select>
                <button type="submit">Save Changes</button>
              </form>

              <h4 style={{ marginTop: 18 }}>Comments ({detail.comments?.length || 0})</h4>
              <form onSubmit={handleAddComment} style={{ display: 'flex', gap: 8, marginBottom: 10 }}>
                <input
                  type="text"
                  placeholder="Write a comment..."
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  style={{ flex: 1 }}
                />
                <button type="submit">Post</button>
              </form>
              <ul>
                {(detail.comments || []).map((c) => (
                  <li key={c._id}>
                    <strong>{c.author?.name || 'User'}:</strong> {c.message}
                  </li>
                ))}
              </ul>

              <h4 style={{ marginTop: 18 }}>Activity & Notification Log</h4>
              <ul>
                {(detail.activities || []).map((act) => (
                  <li key={act._id}>
                    <strong>[{act.eventType}]</strong> {act.summary}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}