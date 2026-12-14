import { useEffect, useState } from 'react';
import { CalendarCheck, CheckCircle2, Dumbbell } from 'lucide-react';
import { api, RATING_LABELS } from '../api';

export default function History() {
  const [sessions, setSessions] = useState([]);
  const [stats, setStats] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([api('/sessions'), api('/sessions/stats')])
      .then(([s, st]) => {
        setSessions(s.sessions);
        setStats(st);
      })
      .catch((err) => setError(err.message));
  }, []);

  if (error) return <p className="error">{error}</p>;
  if (!stats) return <p className="muted">Loading...</p>;

  const completionRate = stats.total ? Math.round((stats.completed / stats.total) * 100) : 0;
  const maxWeekly = Math.max(1, ...stats.weekly.map((w) => w.workouts));

  return (
    <div>
      <h1>Progress</h1>

      <div className="stats">
        <div className="stat">
          <CalendarCheck className="stat-icon" />
          <strong>{stats.this_week}</strong>
          <span>workouts this week</span>
        </div>
        <div className="stat">
          <Dumbbell className="stat-icon" />
          <strong>{stats.completed}</strong>
          <span>workouts done in total</span>
        </div>
        <div className="stat">
          <CheckCircle2 className="stat-icon" />
          <strong>{completionRate}%</strong>
          <span>of logged workouts finished</span>
        </div>
      </div>

      <div className="card">
        <h2>Workouts per week</h2>
        {stats.weekly.map((w) => (
          <div className="bar-row" key={w.week}>
            <span className="bar-label">{w.week}</span>
            <div className="bar-track">
              <div className="bar" style={{ width: `${(w.workouts / maxWeekly) * 100}%` }} />
            </div>
            <span className="bar-count">{w.workouts}</span>
          </div>
        ))}
      </div>

      <div className="card">
        <h2>History</h2>
        {sessions.length === 0 && <p className="muted">No workouts logged yet.</p>}
        {sessions.map((s) => (
          <div className="history-item" key={s.id}>
            <div className="history-top">
              <strong>{s.day_label || 'Workout'}</strong>
              {s.completed ? (
                <span className="tag done-tag">{RATING_LABELS[s.rating] || 'done'}</span>
              ) : (
                <span className="tag skipped">skipped</span>
              )}
            </div>
            <div className="muted small">{s.date}</div>
            {s.exercises.length > 0 && (
              <ul>
                {s.exercises.map((e, i) => (
                  <li key={i}>
                    {e.name}: {e.sets} x {e.reps}
                    {e.weight ? ` @ ${Number(e.weight)} kg` : ''}
                  </li>
                ))}
              </ul>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
