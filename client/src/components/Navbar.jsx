import { Link, NavLink, useNavigate } from 'react-router-dom';
import { CalendarDays, Dumbbell, History, LogIn, LogOut, User, UserPlus } from 'lucide-react';
import { useAuth } from '../AuthContext';
import Avatar from './Avatar';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/login');
  }

  return (
    <>
      <header className="navbar">
        <Link to="/" className="logo">
          <span className="logo-icon">
            <Dumbbell size={18} />
          </span>
          FitPlan
        </Link>

        {user ? (
          <>
            {/* on phones these links move to the bottom bar (see CSS) */}
            <nav className="top-links">
              <NavLink to="/plan"><CalendarDays size={18} /> My plan</NavLink>
              <NavLink to="/history"><History size={18} /> History</NavLink>
              <NavLink to="/profile"><User size={18} /> Profile</NavLink>
              <button className="link-button" onClick={handleLogout}>
                <LogOut size={18} /> Log out
              </button>
            </nav>
            <Link to="/profile" className="mobile-avatar" aria-label="Profile">
              <Avatar user={user} size={34} />
            </Link>
          </>
        ) : (
          <nav className="top-links always">
            <NavLink to="/login"><LogIn size={18} /> Log in</NavLink>
            <NavLink to="/register"><UserPlus size={18} /> Sign up</NavLink>
          </nav>
        )}
      </header>

      {user && (
        <nav className="bottom-nav">
          <NavLink to="/plan"><CalendarDays size={22} /> Plan</NavLink>
          <NavLink to="/history"><History size={22} /> History</NavLink>
          <NavLink to="/profile"><User size={22} /> Profile</NavLink>
        </nav>
      )}
    </>
  );
}
