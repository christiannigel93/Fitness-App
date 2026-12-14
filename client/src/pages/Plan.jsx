import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, ClipboardCheck, Info, RefreshCw } from 'lucide-react';
import { api, todayIndex } from '../api';

export default function Plan() {
  const [plan, setPlan] = useState(null);
  const [notes, setNotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  // the server makes this week's plan automatically if there isn't one yet
  useEffect(() => {
    api('/plans/current')
      .then((data) => setPlan(data.plan))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  // same rules, different exercise choices
  async function anotherVersion() {
    setError('');
    setBusy(true);
    try {
      const data = await api('/plans/generate', { method: 'POST' });
      setPlan(data.plan);
      setNotes(data.plan.notes || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  if (loading) return <p className="muted">Loading your plan...</p>;

  if (!plan) {
    return (
      <div className="card empty">
        <h1>No plan yet</h1>
        <p className="muted">
          Fill in your <Link to="/profile">profile</Link> and your weekly plan will be created automatically.
        </p>
      </div>
    );
  }

  const today = todayIndex();

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Your weekly plan</h1>
          <p className="muted">
            {plan.splitName} &middot; week of {plan.weekStart} &middot; version {plan.variant + 1}
          </p>
        </div>
        <button onClick={anotherVersion} disabled={busy} className="full-mobile">
          <RefreshCw size={16} className={busy ? 'spin' : ''} /> Show another version
        </button>
      </div>

      {error && <p className="error">{error}</p>}
      {notes.length > 0 && (
        <div className="notice">
          <Info size={18} />
          <div>
            {notes.map((n) => <div key={n}>{n}</div>)}
          </div>
        </div>
      )}

      <div className="days">
        {plan.days.map((day) => (
          <div className={`card day ${day.dayIndex === today ? 'today' : ''}`} key={day.dayIndex}>
            <div className="day-header">
              <h2>{day.label}</h2>
              {day.dayIndex === today && <span className="tag today-tag">Today</span>}
              {day.status === 'done' && <span className="tag done-tag"><Check size={12} /> Done</span>}
              {day.status === 'skipped' && <span className="tag skipped">Skipped</span>}
            </div>
            <table>
              <thead>
                <tr>
                  <th>Exercise</th>
                  <th>Sets</th>
                  <th>Reps</th>
                  <th>Rest</th>
                </tr>
              </thead>
              <tbody>
                {day.items.map((item) => (
                  <tr key={item.id}>
                    <td>
                      {item.name}
                      <div className="tag">{item.muscleGroup}</div>
                    </td>
                    <td>{item.sets}</td>
                    <td>{item.reps}</td>
                    <td>{item.restSeconds ? `${item.restSeconds}s` : '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <Link className="button" to={`/log/${day.dayIndex}`}>
              <ClipboardCheck size={16} /> Log this workout
            </Link>
          </div>
        ))}
      </div>
    </div>
  );
}
