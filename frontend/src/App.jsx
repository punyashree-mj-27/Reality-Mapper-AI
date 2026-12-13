import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';

const API = 'http://127.0.0.1:8000';
const api = axios.create({ baseURL: API });
function App() {
  const [token, setToken] = useState(localStorage.getItem('rmai_token') || '');
  const [user, setUser] = useState(JSON.parse(localStorage.getItem('rmai_user') || 'null'));
  const [mode, setMode] = useState('login');
  const [auth, setAuth] = useState({ name: '', email: '', password: '' });
  const [reports, setReports] = useState([]);
  const [stats, setStats] = useState(null);
  const [message, setMessage] = useState('');
  const [form, setForm] = useState({ title: '', description: '', location: '', latitude: '', longitude: '', category: 'Auto detect' });
  const [image, setImage] = useState(null);
  const [busy, setBusy] = useState(false);
  const headers = { Authorization: `Bearer ${token}` };

  async function load() {
    try {
      const r = await api.get('/api/reports', { headers }); setReports(r.data);
      if (user?.role !== 'user') { const s = await api.get('/api/admin/stats', { headers }); setStats(s.data); }
    } catch (e) { setMessage(e.response?.data?.detail || 'Could not load reports.'); }
  }
  useEffect(() => { if (token && user) load(); }, [token, user?.id]);

  async function submitAuth(e) {
    e.preventDefault(); setBusy(true); setMessage('');
    try {
      const endpoint = mode === 'login' ? '/api/auth/login' : '/api/auth/register';
      const { data } = await api.post(endpoint, auth);
      localStorage.setItem('rmai_token', data.access_token); localStorage.setItem('rmai_user', JSON.stringify(data.user));
      setToken(data.access_token); setUser(data.user); setMessage('Welcome to Reality Mapper AI!');
    } catch (e) { setMessage(e.response?.data?.detail || 'Authentication failed.'); }
    finally { setBusy(false); }
  }
  function logout() { localStorage.removeItem('rmai_token'); localStorage.removeItem('rmai_user'); setToken(''); setUser(null); setReports([]); setStats(null); }

  async function submitReport(e) {
    e.preventDefault(); setBusy(true); setMessage('');
    const body = new FormData(); Object.entries(form).forEach(([k,v]) => body.append(k, v)); if (image) body.append('image', image);
    try { await api.post('/api/reports', body, { headers: { ...headers, 'Content-Type': 'multipart/form-data' } }); setMessage('Report submitted successfully.'); setForm({ title:'', description:'', location:'', latitude:'', longitude:'', category:'Auto detect' }); setImage(null); await load(); }
    catch (e) { setMessage(e.response?.data?.detail || 'Could not submit report.'); }
    finally { setBusy(false); }
  }
  async function updateReport(id, status) {
    try { await api.patch(`/api/reports/${id}/status`, { status, assigned_department: 'Maintenance Department' }, { headers }); setMessage(`Report #${id} updated.`); await load(); }
    catch (e) { setMessage(e.response?.data?.detail || 'Status update failed.'); }
  }
  if (!token || !user) return <main className="auth-page"><section className="auth-card"><div className="brand-mark">RM</div><p className="eyebrow">SMART COMMUNITY • SMARTER ACTION</p><h1>Reality Mapper <span>AI</span></h1><p className="muted">Report real-world problems. Track action. Build better places.</p><form onSubmit={submitAuth} className="stack">{mode === 'register' && <input placeholder="Full name" required value={auth.name} onChange={e=>setAuth({...auth,name:e.target.value})}/>}<input type="email" placeholder="Email address" required value={auth.email} onChange={e=>setAuth({...auth,email:e.target.value})}/><input type="password" placeholder="Password (minimum 8 characters)" required minLength="8" value={auth.password} onChange={e=>setAuth({...auth,password:e.target.value})}/><button disabled={busy}>{busy?'Please wait…':mode==='login'?'Sign in':'Create account'}</button></form><p className="switch">{mode==='login'?"New here?":"Already registered?"} <a onClick={()=>setMode(mode==='login'?'register':'login')}>{mode==='login'?'Create an account':'Sign in'}</a></p>{message && <p className="notice">{message}</p>}<p className="tiny">Campus pilot • Kannada and English reporting roadmap</p></section></main>;

  return <div className="app-shell"><header className="topbar"><div className="brand"><div className="brand-mark small">RM</div><div><b>Reality Mapper AI</b><small>Community issue intelligence</small></div></div><div className="user-area"><span>{user.name} · {user.role}</span><button className="outline" onClick={logout}>Sign out</button></div></header>
    <main className="content"><section className="welcome"><div><p className="eyebrow">YOUR COMMUNITY, IMPROVED</p><h1>See a problem? <span>Map it.</span></h1><p className="muted">Report issues and follow them from submission to resolution.</p></div><div className="welcome-icon">⌖</div></section>
      {message && <div className="notice">{message}</div>}
      {stats && <section className="stats-grid">{[['Total reports',stats.total],['Submitted',stats.submitted],['In progress',stats.in_progress],['Resolved',stats.resolved],['High priority',stats.high_priority]].map(([label,val])=><article className="stat" key={label}><small>{label}</small><strong>{val}</strong></article>)}</section>}
      <div className="main-grid"><section className="panel"><div className="panel-heading"><div><p className="eyebrow">NEW REPORT</p><h2>Report an issue</h2></div><span className="step-tag">01 / SUBMIT</span></div><form className="stack" onSubmit={submitReport}><label>Problem title<input required placeholder="e.g. Large pothole near main gate" value={form.title} onChange={e=>setForm({...form,title:e.target.value})}/></label><label>Description<textarea required rows="4" placeholder="Describe what happened, its condition and any safety risk…" value={form.description} onChange={e=>setForm({...form,description:e.target.value})}/></label><label>Category<select value={form.category} onChange={e=>setForm({...form,category:e.target.value})}>{['Auto detect','Pothole','Streetlight','Water Leakage','Garbage','Damaged Road','Infrastructure','Other'].map(x=><option key={x}>{x}</option>)}</select></label><label>Location / landmark<input placeholder="e.g. College main gate, Hubballi" value={form.location} onChange={e=>setForm({...form,location:e.target.value})}/></label><div className="two-col"><label>Latitude (optional)<input placeholder="15.3647" value={form.latitude} onChange={e=>setForm({...form,latitude:e.target.value})}/></label><label>Longitude (optional)<input placeholder="75.1240" value={form.longitude} onChange={e=>setForm({...form,longitude:e.target.value})}/></label></div><label>Upload photo (JPG, PNG, WEBP; max 5 MB)<input type="file" accept="image/png,image/jpeg,image/webp" onChange={e=>setImage(e.target.files?.[0] || null)}/></label><button disabled={busy}>{busy?'Submitting…':'Submit problem report'}</button><p className="tiny">AI category and priority in this first version are rule-based demo estimates, not a trained model.</p></form></section>
      <section className="panel reports-panel"><div className="panel-heading"><div><p className="eyebrow">ISSUE TRACKER</p><h2>{user.role==='user'?'Your reports':'All community reports'}</h2></div><span className="count">{reports.length} issues</span></div>{reports.length===0?<div className="empty">No reports yet. Submit your first issue to get started.</div>:<div className="report-list">{reports.map(r=><article className="report-card" key={r.id}><div className="report-top"><span className="category">{r.category}</span><span className={`priority ${r.priority.toLowerCase()}`}>{r.priority} priority</span></div><h3>#{r.id} · {r.title}</h3><p>{r.description}</p><div className="report-meta"><span>⌖ {r.location || 'Location not provided'}</span><span>{r.status}</span></div>{r.duplicate_of && <p className="duplicate">Possible duplicate of report #{r.duplicate_of}</p>}{r.image_path && <a href={`${API}${r.image_path}`} target="_blank" rel="noreferrer">View uploaded photo ↗</a>}{user.role!=='user' && <div className="admin-actions"><select defaultValue={r.status} onChange={e=>updateReport(r.id,e.target.value)}>{['Submitted','Accepted','In Progress','Resolved','Rejected'].map(s=><option key={s}>{s}</option>)}</select></div>}</article>)}</div>}</section></div>
      <section className="panel map-panel"><div className="panel-heading"><div><p className="eyebrow">LOCATION INTELLIGENCE</p><h2>Reported issue map</h2></div><span className="step-tag">OPEN MAP</span></div><MapContainer center={[15.3647,75.124]} zoom={12} scrollWheelZoom={true} style={{height:'340px',width:'100%',borderRadius:'14px'}}><TileLayer attribution='&copy; OpenStreetMap contributors' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"/>{reports.filter(r=>r.latitude!=null&&r.longitude!=null).map(r=><Marker key={r.id} position={[r.latitude,r.longitude]}><Popup><b>{r.title}</b><br/>{r.category} · {r.status}</Popup></Marker>)}</MapContainer><p className="tiny">Only reports with latitude and longitude appear as pins. Map tiles require an internet connection.</p></section>
      <footer>Reality Mapper AI · Final-year CSE project prototype</footer></main></div>;
}
export default App;
