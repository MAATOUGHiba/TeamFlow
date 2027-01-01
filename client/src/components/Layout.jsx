import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import { logout } from '../features/auth/authSlice.js'
import { useTheme } from '../context/ThemeContext.jsx'

function Layout() {
  const { user } = useSelector((state) => state.auth)
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const { theme, toggleTheme } = useTheme()

  function handleLogout() {
    dispatch(logout())
    navigate('/login')
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <NavLink to="/dashboard" className="brand" aria-label="TeamFlow, tableau de bord">
          <img className="brand-logo" src="/teamflow-logo-light.svg" alt="TeamFlow" />
        </NavLink>
        <div className="sidebar-label">ESPACE DE TRAVAIL</div>
        <nav className="main-nav">
          <NavLink to="/dashboard">Vue d’ensemble</NavLink>
          <NavLink to="/projects">Projets</NavLink>
          <NavLink to="/tasks">Mes tâches</NavLink>
          <NavLink to="/profile">Mon profil</NavLink>
          {user?.role === 'admin' && <NavLink to="/history">Historique</NavLink>}
          {user?.role === 'admin' && <NavLink to="/users">Utilisateurs</NavLink>}
        </nav>
        <div className="sidebar-user">
          <div className="avatar">{user?.name?.charAt(0).toUpperCase()}</div>
          <div className="sidebar-user-copy"><strong>{user?.name}</strong><span>{user?.role === 'admin' ? 'Administrateur' : 'Membre'}</span></div>
        </div>
      </aside>
      <div className="main-column">
        <header className="topbar">
          <span className="topbar-caption">Gestion de projets et d’équipes</span>
          <div className="topbar-actions">
            <button className="button button-quiet" onClick={toggleTheme} type="button">{theme === 'light' ? 'Mode sombre' : 'Mode clair'}</button>
            <button className="button button-quiet" onClick={handleLogout} type="button">Déconnexion</button>
          </div>
        </header>
        <main className="page-content"><Outlet /></main>
      </div>
    </div>
  )
}

export default Layout
