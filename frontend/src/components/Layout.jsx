import { Link, NavLink, Outlet, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';

export function Layout() {
  const { user, signOut, authenticated } = useAuth();
  const navigate = useNavigate();
  function logout() { signOut(); navigate('/login', { replace: true }); }
  return <div className="app-shell">
    <header className="topbar"><Link to={authenticated ? '/employees' : '/login'} className="brand"><span className="brand-mark">HD</span><span>HowDesk<small>Employee workspace</small></span></Link>
      {authenticated && <nav><NavLink to="/employees">Employees</NavLink><span className="nav-user">{user?.username}</span><button className="button button-quiet" onClick={logout}>Log out</button></nav>}
    </header>
    <main className="main-content"><Outlet /></main>
    <footer>HowDesk &copy; All Rights Reserved</footer>
  </div>;
}

export function ProtectedRoute({ children }) {
  const { authenticated } = useAuth();
  return authenticated ? children : <Navigate to="/login" replace />;
}
