import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Save } from 'lucide-react';
import { api, RATING_LABELS } from '../api';

export default function LogWorkout() {
  const { dayIndex } = useParams();
  const [plan, setPlan] = useState(null);
  const [day, setDay] = useState(null);
  const [logs, setLogs] = useState([]);
  const [completed, setCompleted] = useState(true);
  const [rating, setRating] = useState('ok');
  const [error, setError] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    api('/plans/current').then((data) => {
      if (!data.plan) return;
      const found = data.plan.days.find((d) => d.dayIndex === Number(dayIndex));
      setPlan(data.plan);
      setDay(found);
      if (found) {
        // start with the planned sets, the user changes what was different
        setLogs(
          found.items.map((item) => ({
            exerciseId: item.exerciseId,
            name: item.name,
            sets: item.sets,
            reps: parseInt(item.reps, 10) || '',
            weight: '',
          }))
        );
      }
    });
  }, [dayIndex]);

  function updateLog(index, field, value) {
    const copy = [...logs];
    copy[index] = { ...copy[index], [field]: value };
    setLogs(copy);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    try {
      await api('/sessions', {
        method: 'POST',
        body: {
          planId: plan.id,
          dayIndex: day.dayIndex,
          completed,
          rating: completed ? rating : null,
          logs: completed
            ? logs.map((l) => ({
                exerciseId: l.exerciseId,
                sets: Number(l.sets) || null,
                reps: Number(l.reps) || null,
                weight: l.weight === '' ? null : Number(l.weight),
              }))
            : [],
        },
      });
      navigate('/history');
    } catch (err) {
      setError(err.message);
    }
  }

  if (!day) return <p className="muted">Loading...</p>;

  return (
    <div className="card">
      <h1>Log workout</h1>
      <p className="muted subtitle">{day.label}</p>
      <form onSubmit={handleSubmit}>
        <label className="checkbox">
          <input type="checkbox" checked={!completed} onChange={(e) => setCompleted(!e.target.checked)} />
          I skipped this workout
        </label>

        {completed && (
          <>
            {/* table on desktop, stacked rows on phones (see CSS) */}
            <div className="log-table">
              <div className="log-row log-head">
                <span>Exercise</span>
                <span>Sets</span>
                <span>Reps</span>
                <span>Weight (kg)</span>
              </div>
              {logs.map((log, i) => (
                <div className="log-row" key={log.exerciseId}>
                  <span className="log-name">{log.name}</span>
                  <label>
                    <small>Sets</small>
                    <input type="number" min="0" value={log.sets} onChange={(e) => updateLog(i, 'sets', e.target.value)} />
                  </label>
                  <label>
                    <small>Reps</small>
                    <input type="number" min="0" value={log.reps} onChange={(e) => updateLog(i, 'reps', e.target.value)} />
                  </label>
                  <label>
                    <small>Weight (kg)</small>
                    <input type="number" min="0" step="0.5" value={log.weight} onChange={(e) => updateLog(i, 'weight', e.target.value)} />
                  </label>
                </div>
              ))}
            </div>

            <label>
              How did it feel?
              <select value={rating} onChange={(e) => setRating(e.target.value)}>
                {Object.entries(RATING_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>{label}</option>
                ))}
              </select>
            </label>
          </>
        )}

        {error && <p className="error">{error}</p>}
        <button type="submit" className="full-mobile">
          <Save size={18} /> Save
        </button>
      </form>
    </div>
  );
}
