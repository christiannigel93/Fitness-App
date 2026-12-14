import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './AuthContext';
import Navbar from './components/Navbar';
import Login from './pages/Login';
import Register from './pages/Register';
import Profile from './pages/Profile';
import Plan from './pages/Plan';
import LogWorkout from './pages/LogWorkout';
import History from './pages/History';

// pages that need a logged in user
function Private({ children }) {
  const { user } = useAuth();
  return user ? children : <Navigate to="/login" replace />;
}

export default function App() {
  const { user } = useAuth();

  return (
    <>
      <Navbar />
      <main className="container">
        <Routes>
          <Route path="/" element={<Navigate to={user ? '/plan' : '/login'} replace />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/profile" element={<Private><Profile /></Private>} />
          <Route path="/plan" element={<Private><Plan /></Private>} />
          <Route path="/log/:dayIndex" element={<Private><LogWorkout /></Private>} />
          <Route path="/history" element={<Private><History /></Private>} />
          <Route path="*" element={<p>Page not found.</p>} />
        </Routes>
      </main>
      <footer className="footer">
        FitPlan gives general fitness suggestions only. It is not medical advice. If you have an
        injury or a health condition, talk to a doctor or physiotherapist first.
      </footer>
    </>
  );
}
