import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Camera, Save } from 'lucide-react';
import { api, GOAL_LABELS, LEVEL_LABELS, resizeImage } from '../api';
import { useAuth } from '../AuthContext';
import Avatar from '../components/Avatar';

const WORKOUT_TYPES = ['strength', 'cardio', 'hiit', 'mobility'];

const EMPTY_PROFILE = {
  goal: 'general',
  level: 'beginner',
  days_per_week: 3,
  session_minutes: 30,
  preferred_types: [],
  equipment: [],
};

export default function Profile() {
  const { user, setUser } = useAuth();
  const [form, setForm] = useState(EMPTY_PROFILE);
  const [equipmentList, setEquipmentList] = useState([]);
  const [isNew, setIsNew] = useState(false);
  const [name, setName] = useState(user?.name || '');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const fileInput = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    api('/exercises/equipment').then((data) => setEquipmentList(data.equipment));
    api('/me').then((data) => setUser(data.user));
    api('/profile')
      .then((data) => {
        if (data.profile) setForm(data.profile);
        else setIsNew(true);
      })
      .catch((err) => setError(err.message));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  function update(field, value) {
    setForm({ ...form, [field]: value });
  }

  // add or remove a value from one of the checkbox lists
  function toggle(field, value) {
    const list = form[field];
    update(field, list.includes(value) ? list.filter((v) => v !== value) : [...list, value]);
  }

  async function changePhoto(e) {
    const file = e.target.files[0];
    if (!file) return;
    try {
      const avatar = await resizeImage(file);
      const data = await api('/me', { method: 'PUT', body: { avatar } });
      setUser(data.user);
    } catch (err) {
      setError(err.message);
    }
  }

  async function saveName() {
    if (!name.trim() || name === user.name) return;
    try {
      const data = await api('/me', { method: 'PUT', body: { name } });
      setUser(data.user);
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setMessage('');
    try {
      // saving the profile also creates a new plan on the server
      await api('/profile', { method: 'PUT', body: form });
      if (isNew) {
        navigate('/plan');
      } else {
        setMessage('Profile saved. Your plan was updated with the new answers.');
        setIsNew(false);
      }
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="profile-page">
      {/* account info */}
      <div className="card account">
        <button type="button" className="avatar-button" onClick={() => fileInput.current.click()} title="Change photo">
          <Avatar user={user} size={88} />
          <span className="camera">
            <Camera size={15} />
          </span>
        </button>
        <input ref={fileInput} type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={changePhoto} />
        <div className="account-info">
          <input
            className="name-input"
            value={name}
            onChange={(e) => setName(e.target.value)}
            onBlur={saveName}
            aria-label="Your name"
          />
          <p className="muted">{user?.email}</p>
          {user?.created_at && (
            <p className="muted small">
              Member since {new Date(user.created_at).toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}
            </p>
          )}
        </div>
      </div>

      {/* training profile */}
      <div className="card">
        <h1>{isNew ? 'Tell us about yourself' : 'Training profile'}</h1>
        <p className="muted subtitle">Your weekly plan is made from these answers.</p>
        <form onSubmit={handleSubmit}>
          <div className="row">
            <label>
              Goal
              <select value={form.goal} onChange={(e) => update('goal', e.target.value)}>
                {Object.entries(GOAL_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>{label}</option>
                ))}
              </select>
            </label>
            <label>
              Experience
              <select value={form.level} onChange={(e) => update('level', e.target.value)}>
                {Object.entries(LEVEL_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>{label}</option>
                ))}
              </select>
            </label>
          </div>

          <div className="row">
            <label>
              Training days per week
              <select value={form.days_per_week} onChange={(e) => update('days_per_week', Number(e.target.value))}>
                {[2, 3, 4, 5, 6].map((n) => <option key={n} value={n}>{n}</option>)}
              </select>
            </label>
            <label>
              Time per session
              <select value={form.session_minutes} onChange={(e) => update('session_minutes', Number(e.target.value))}>
                {[20, 30, 45, 60].map((n) => <option key={n} value={n}>{n} minutes</option>)}
              </select>
            </label>
          </div>

          <fieldset>
            <legend>Equipment you have (leave empty for bodyweight only)</legend>
            <div className="checks">
              {equipmentList.map((item) => (
                <label key={item.code} className="checkbox">
                  <input
                    type="checkbox"
                    checked={form.equipment.includes(item.code)}
                    onChange={() => toggle('equipment', item.code)}
                  />
                  {item.label}
                </label>
              ))}
            </div>
          </fieldset>

          <fieldset>
            <legend>Workout types you enjoy</legend>
            <div className="checks">
              {WORKOUT_TYPES.map((type) => (
                <label key={type} className="checkbox">
                  <input
                    type="checkbox"
                    checked={form.preferred_types.includes(type)}
                    onChange={() => toggle('preferred_types', type)}
                  />
                  {type === 'hiit' ? 'HIIT' : type.charAt(0).toUpperCase() + type.slice(1)}
                </label>
              ))}
            </div>
          </fieldset>

          {error && <p className="error">{error}</p>}
          {message && <p className="success">{message}</p>}
          <button type="submit" className="full-mobile">
            <Save size={18} /> {isNew ? 'Save and create my plan' : 'Save profile'}
          </button>
        </form>
      </div>
    </div>
  );
}
