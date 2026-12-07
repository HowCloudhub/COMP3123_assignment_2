import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import api, { imageUrl } from '../api/client';

const blank = { first_name: '', last_name: '', email: '', position: '', salary: '', date_of_joining: '', department: '' };
export default function EmployeeForm() {
  const { id } = useParams();
  const editing = Boolean(id);
  const navigate = useNavigate();
  const [form, setForm] = useState(blank);
  const [currentPicture, setCurrentPicture] = useState('');
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!editing) return;
    api.get(`/emp/employees/${id}`).then(({ data }) => {
      const value = Object.fromEntries(Object.keys(blank).map((key) => [key, data[key] ?? '']));
      value.date_of_joining = value.date_of_joining ? value.date_of_joining.slice(0, 10) : '';
      setForm(value); setCurrentPicture(data.profile_picture || '');
    }).catch((err) => setError(err.response?.data?.message || 'Could not load this employee.'));
  }, [editing, id]);

  function change(event) { setForm((old) => ({ ...old, [event.target.name]: event.target.value })); }
  function chooseFile(event) {
    const selected = event.target.files?.[0];
    setError(''); setFile(null); setPreview('');
    if (!selected) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(selected.type)) return setError('Choose a JPEG, PNG or WebP image.');
    if (selected.size > 2 * 1024 * 1024) return setError('The image must be 2 MB or smaller.');
    setFile(selected); setPreview(URL.createObjectURL(selected));
  }
  async function submit(event) {
    event.preventDefault(); setError(''); setBusy(true);
    const payload = new FormData();
    Object.entries(form).forEach(([key, value]) => payload.append(key, value));
    if (file) payload.append('profile_picture', file);
    try {
      if (editing) await api.put(`/emp/employees/${id}`, payload);
      else await api.post('/emp/employees', payload);
      navigate('/employees', { replace: true, state: { notice: editing ? 'Employee details updated.' : 'Employee created.' } });
    } catch (err) { setError(err.response?.data?.message || 'The employee could not be saved. Check your connection and try again.'); }
    finally { setBusy(false); }
  }

  return <section className="form-page"><div className="page-heading"><div><Link className="back-link" to="/employees">← Employees</Link><h1>{editing ? 'Update employee' : 'Add an employee'}</h1><p>Enter the employee details below. Required fields are marked.</p></div></div>
    <form className="card employee-form" onSubmit={submit}>
      {error && <div className="alert" role="alert">{error}</div>}
      <div className="form-grid">
        <Field label="First name" name="first_name" value={form.first_name} change={change} required />
        <Field label="Last name" name="last_name" value={form.last_name} change={change} required />
        <Field label="Email" name="email" type="email" value={form.email} change={change} required />
        <Field label="Position" name="position" value={form.position} change={change} required />
        <Field label="Department" name="department" value={form.department} change={change} required />
        <Field label="Salary" name="salary" type="number" min="1" step="0.01" value={form.salary} change={change} required />
        <Field label="Date of joining" name="date_of_joining" type="date" value={form.date_of_joining} change={change} required />
        <div className="field"><label htmlFor="profile_picture">Profile picture</label><input id="profile_picture" type="file" accept="image/jpeg,image/png,image/webp" onChange={chooseFile} /><small>JPEG, PNG or WebP; maximum 2 MB.</small></div>
      </div>
      {(preview || currentPicture) && <div className="picture-preview"><img src={preview || imageUrl(currentPicture)} alt="Selected employee profile" />{preview && <span>New picture preview</span>}</div>}
      <div className="form-actions"><Link className="button button-quiet" to="/employees">Cancel</Link><button className="button button-primary" disabled={busy}>{busy ? 'Saving…' : editing ? 'Save changes' : 'Create employee'}</button></div>
    </form>
  </section>;
}

function Field({ label, name, value, change, type = 'text', ...rest }) {
  return <div className="field"><label htmlFor={name}>{label} <span aria-hidden="true">*</span></label><input id={name} name={name} type={type} value={value} onChange={change} required {...rest} /></div>;
}
