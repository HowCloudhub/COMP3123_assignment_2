import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import api, { imageUrl } from '../api/client';

export function EmployeeListPage() {
  const [employees, setEmployees] = useState([]);
  const [department, setDepartment] = useState('');
  const [position, setPosition] = useState('');
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const navigate = useNavigate();
  const location = useLocation();
  const fetchEmployees = useCallback(async (filters = {}) => {
    setBusy(true); setError('');
    try {
      const activeFilters = Object.fromEntries(Object.entries(filters).filter(([, value]) => value?.trim()));
      const hasFilters = Object.keys(activeFilters).length > 0;
      const { data } = hasFilters ? await api.get('/emp/employees/search', { params: activeFilters }) : await api.get('/emp/employees');
      setEmployees(data);
    } catch (err) { setError(err.response?.data?.message || 'Could not load employees.'); }
    finally { setBusy(false); }
  }, []);
  useEffect(() => { fetchEmployees(); }, [fetchEmployees]);
  useEffect(() => { if (location.state?.notice) setNotice(location.state.notice); }, [location.state]);
  useEffect(() => {
    const timer = setTimeout(() => fetchEmployees({ department: department.trim(), position: position.trim() }), 350);
    return () => clearTimeout(timer);
  }, [department, position, fetchEmployees]);
  async function remove(employee) {
    if (!window.confirm(`Delete ${employee.first_name} ${employee.last_name}? This cannot be undone.`)) return;
    try { await api.delete('/emp/employees', { params: { eid: employee._id } }); setNotice('Employee deleted.'); fetchEmployees({ department, position }); }
    catch (err) { setError(err.response?.data?.message || 'Could not delete this employee.'); }
  }
  const filtered = Boolean(department || position);
  return <section>
    <div className="page-heading"><div><span className="eyebrow">PEOPLE DIRECTORY</span><h1>Employees</h1><p>Browse and manage your employee records.</p></div><Link to="/employees/add" className="button button-primary">＋ Add employee</Link></div>
    <div className="toolbar card"><div className="search-title"><strong>Find an employee</strong><span>Search your records by department or position</span></div><div className="search-fields"><label><span className="sr-only">Department</span><input placeholder="Department" value={department} onChange={(e) => setDepartment(e.target.value)} /></label><label><span className="sr-only">Position</span><input placeholder="Position" value={position} onChange={(e) => setPosition(e.target.value)} /></label><button className="button button-quiet" onClick={() => { setDepartment(''); setPosition(''); fetchEmployees(); }}>Clear</button></div></div>
    {notice && <div className="success" role="status">{notice}</div>}{error && <div className="alert" role="alert">{error}</div>}
    <div className="table-card card"><div className="table-heading"><strong>{filtered ? 'Search results' : 'All employees'}</strong><span>{employees.length} {employees.length === 1 ? 'person' : 'people'}</span></div>
      {busy ? <div className="loading">Loading your employees…</div> : employees.length === 0 ? <div className="empty-state"><div className="empty-icon">◎</div><h3>{filtered ? 'No matching employees' : 'No employees yet'}</h3><p>{filtered ? 'Try a different department or position.' : 'Add your first employee to begin building your directory.'}</p>{!filtered && <Link className="button button-primary" to="/employees/add">Add employee</Link>}</div> : <div className="table-wrap"><table><thead><tr><th>Employee</th><th>Position</th><th>Department</th><th>Salary</th><th>Actions</th></tr></thead><tbody>{employees.map((person) => <tr key={person._id}><td><Link to={`/employees/${person._id}`} className="person-cell"><Avatar person={person} /><span><strong>{person.first_name} {person.last_name}</strong><small>{person.email}</small></span></Link></td><td>{person.position}</td><td><span className="tag">{person.department}</span></td><td>{Number(person.salary).toLocaleString(undefined, { style: 'currency', currency: 'CAD', maximumFractionDigits: 0 })}</td><td><div className="row-actions"><Link to={`/employees/${person._id}`}>View</Link><Link to={`/employees/${person._id}/edit`}>Edit</Link><button onClick={() => remove(person)}>Delete</button></div></td></tr>)}</tbody></table></div>}
    </div>
  </section>;
}

export function EmployeeDetailPage() {
  const { id } = useParams();
  const [person, setPerson] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => { api.get(`/emp/employees/${id}`).then(({ data }) => setPerson(data)).catch((err) => setError(err.response?.data?.message || 'Could not load this employee.')); }, [id]);
  if (error) return <div className="alert">{error} <Link to="/employees">Back to employees</Link></div>;
  if (!person) return <div className="loading">Loading employee…</div>;
  const joined = person.date_of_joining ? new Date(person.date_of_joining).toLocaleDateString() : '—';
  return <section className="detail-page"><Link className="back-link" to="/employees">← Employees</Link><div className="card detail-card"><div className="detail-banner"><Avatar person={person} large /><div><span className="eyebrow">EMPLOYEE PROFILE</span><h1>{person.first_name} {person.last_name}</h1><p>{person.position} <span>·</span> {person.department}</p></div><Link className="button button-primary" to={`/employees/${id}/edit`}>Edit profile</Link></div><div className="detail-grid"><Detail label="Email" value={person.email} /><Detail label="Department" value={person.department} /><Detail label="Position" value={person.position} /><Detail label="Salary" value={Number(person.salary).toLocaleString(undefined, { style: 'currency', currency: 'CAD' })} /><Detail label="Date of joining" value={joined} /></div></div></section>;
}

function Avatar({ person, large = false }) { return person.profile_picture ? <img className={`avatar ${large ? 'avatar-large' : ''}`} src={imageUrl(person.profile_picture)} alt="" /> : <span className={`avatar avatar-placeholder ${large ? 'avatar-large' : ''}`}>{person.first_name?.[0]}{person.last_name?.[0]}</span>; }
function Detail({ label, value }) { return <div className="detail-field"><span>{label}</span><strong>{value || '—'}</strong></div>; }
