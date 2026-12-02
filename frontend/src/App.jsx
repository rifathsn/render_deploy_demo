import { useState, useEffect } from 'react';
import './App.css';

const initialFormData = { name: '', rollNumber: '', subject: '', grade: '' };
const initialAuthForm = { username: '', password: '', confirmPassword: '' };

function App() {
  const [students, setStudents] = useState([]);
  const [formData, setFormData] = useState(initialFormData);
  const [editingId, setEditingId] = useState(null);
  const [authMode, setAuthMode] = useState('login');
  const [authForm, setAuthForm] = useState(initialAuthForm);
  const [user, setUser] = useState(() => {
    if (typeof window === 'undefined') return null;

    const storedUser = window.localStorage.getItem('student_app_user');
    return storedUser ? JSON.parse(storedUser) : null;
  });
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  const API_URL = 'http://localhost:5019/api/students';
  const AUTH_URL = 'http://localhost:5019/api/auth';

  useEffect(() => {
    if (!user) return;
    fetchStudents();
  }, [user]);

  const fetchStudents = async () => {
    try {
      const response = await fetch(API_URL, {
        headers: { Authorization: `Bearer ${user?.username || ''}` },
      });
      const data = await response.json();
      setStudents(data);
    } catch (err) {
      console.error('Failed to fetch students from API backend:', err);
    }
  };

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleAuthChange = (e) => {
    setAuthForm({ ...authForm, [e.target.name]: e.target.value });
  };

  const persistUser = (loggedInUser) => {
    window.localStorage.setItem('student_app_user', JSON.stringify(loggedInUser));
    setUser(loggedInUser);
  };

  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    setFeedback({ type: '', message: '' });

    if (!authForm.username || !authForm.password) {
      setFeedback({ type: 'error', message: 'Please enter both a username and password.' });
      return;
    }

    if (authMode === 'register') {
      if (authForm.password.length < 4) {
        setFeedback({ type: 'error', message: 'Password must be at least 4 characters long.' });
        return;
      }

      if (authForm.password !== authForm.confirmPassword) {
        setFeedback({ type: 'error', message: 'Passwords do not match.' });
        return;
      }
    }

    try {
      const endpoint = authMode === 'register' ? `${AUTH_URL}/register` : `${AUTH_URL}/login`;
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: authForm.username,
          password: authForm.password,
        }),
      });
      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Authentication failed.');
      }

      persistUser(result.user);
      setAuthForm(initialAuthForm);
      setFeedback({ type: 'success', message: authMode === 'register' ? 'Registration complete. You are now signed in.' : 'Welcome back.' });
    } catch (err) {
      setFeedback({ type: 'error', message: err.message });
    }
  };

  const handleLogout = () => {
    window.localStorage.removeItem('student_app_user');
    setUser(null);
    setFeedback({ type: 'success', message: 'You have been logged out.' });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingId) {
        const response = await fetch(`${API_URL}/${editingId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(formData),
        });
        const updatedData = await response.json();
        setStudents((currentStudents) => currentStudents.map((student) => (student._id === editingId ? updatedData : student)));
        setEditingId(null);
      } else {
        const response = await fetch(API_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(formData),
        });
        const dynamicNewStudent = await response.json();
        if (response.ok) {
          setStudents((currentStudents) => [...currentStudents, dynamicNewStudent]);
        } else {
          setFeedback({ type: 'error', message: dynamicNewStudent.error || 'Form validation error occurred.' });
        }
      }

      setFormData(initialFormData);
    } catch (err) {
      console.error('Submission failed:', err);
      setFeedback({ type: 'error', message: 'Submission failed. Please try again.' });
    }
  };

  const startEdit = (student) => {
    setEditingId(student._id);
    setFormData({ name: student.name, rollNumber: student.rollNumber, subject: student.subject, grade: student.grade });
  };

  const deleteStudent = async (id) => {
    if (!window.confirm('Are you sure you want to drop this student record?')) return;
    try {
      await fetch(`${API_URL}/${id}`, { method: 'DELETE' });
      setStudents((currentStudents) => currentStudents.filter((student) => student._id !== id));
    } catch (err) {
      console.error('Delete failed:', err);
    }
  };

  return (
    <div className="workspace">
      <header className="topbar">
        <div>
          <h1>🎓 Academy Administrator Console</h1>
          <p className="subtle">Manage student records with secure sign-in.</p>
        </div>
        {user && (
          <button type="button" className="secondary-btn" onClick={handleLogout}>
            Logout
          </button>
        )}
      </header>

      {!user ? (
        <section className="auth-card">
          <div className="auth-toggle">
            <button type="button" className={authMode === 'login' ? 'toggle-btn active' : 'toggle-btn'} onClick={() => setAuthMode('login')}>
              Login
            </button>
            <button type="button" className={authMode === 'register' ? 'toggle-btn active' : 'toggle-btn'} onClick={() => setAuthMode('register')}>
              Register
            </button>
          </div>

          {feedback.message && <div className={`feedback ${feedback.type}`}>{feedback.message}</div>}

          <form onSubmit={handleAuthSubmit} className="auth-form">
            <input type="text" name="username" placeholder="Username" value={authForm.username} onChange={handleAuthChange} required />
            <input type="password" name="password" placeholder="Password" value={authForm.password} onChange={handleAuthChange} required />
            {authMode === 'register' && (
              <input type="password" name="confirmPassword" placeholder="Confirm Password" value={authForm.confirmPassword} onChange={handleAuthChange} required />
            )}
            <button type="submit" className="primary-btn">
              {authMode === 'login' ? 'Sign In' : 'Create Account'}
            </button>
          </form>

          <p className="auth-hint">
            {authMode === 'login' ? 'Enter your username and password to access the student directory.' : 'Create an account to start managing student records.'}
          </p>
        </section>
      ) : (
        <>
          <section className="welcome-banner">
            <h2>Welcome back, {user.username}</h2>
            <p>Use the form below to add, update, or remove student records.</p>
          </section>

          <section className="form-section">
            <form onSubmit={handleSubmit} className="entry-form">
              <h3>{editingId ? 'Modify Existing Student Profile' : 'Enroll New Student'}</h3>
              <input type="text" name="name" placeholder="Full Name" value={formData.name} onChange={handleChange} required />
              <input type="text" name="rollNumber" placeholder="ID Roll Number" value={formData.rollNumber} onChange={handleChange} disabled={!!editingId} required />
              <input type="text" name="subject" placeholder="Assigned Subject" value={formData.subject} onChange={handleChange} required />
              <input type="number" name="grade" placeholder="Grade (0-100)" value={formData.grade} onChange={handleChange} min="0" max="100" required />

              <button type="submit" className="primary-btn">{editingId ? 'Save Modifications' : 'Commit Record'}</button>
              {editingId && (
                <button
                  type="button"
                  className="secondary-btn"
                  onClick={() => {
                    setEditingId(null);
                    setFormData(initialFormData);
                  }}
                >
                  Cancel
                </button>
              )}
            </form>
          </section>

          <div className="roster-view">
            <table>
              <thead>
                <tr>
                  <th>ID Roll Number</th>
                  <th>Name</th>
                  <th>Subject</th>
                  <th>Grade Performance</th>
                  <th>Management Control</th>
                </tr>
              </thead>
              <tbody>
                {students.map((student) => (
                  <tr key={student._id}>
                    <td>{student.rollNumber}</td>
                    <td>{student.name}</td>
                    <td>{student.subject}</td>
                    <td>
                      <span className="badge">{student.grade}%</span>
                    </td>
                    <td>
                      <button onClick={() => startEdit(student)} className="edit-btn">
                        Edit
                      </button>
                      <button onClick={() => deleteStudent(student._id)} className="delete-btn">
                        Drop
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}

export default App;