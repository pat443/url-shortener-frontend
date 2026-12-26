import { Link, NavLink, Route, Routes } from 'react-router-dom';
import { useAuth } from './auth/AuthContext';
import { RequireAdmin, RequireAuth } from './auth/RequireAuth';
import { AdminPage } from './pages/AdminPage';
import { EditLinkPage } from './pages/EditLinkPage';
import { ErrorPage } from './pages/ErrorPage';
import { HomePage } from './pages/HomePage';
import { LinksPage } from './pages/LinksPage';
import { LoginPage } from './pages/LoginPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { RegisterPage } from './pages/RegisterPage';
import { ReportPage } from './pages/ReportPage';
import { StatsPage } from './pages/StatsPage';
import { UnlockPage } from './pages/UnlockPage';

function navLinkClass({ isActive }: { isActive: boolean }): string {
  return isActive ? 'nav-link nav-link-active' : 'nav-link';
}

export function App() {
  const { user, logout } = useAuth();

  return (
    <div className="app-shell">
      <a className="skip-link" href="#main-content">
        Preskoči na glavno vsebino
      </a>

      <header className="app-header">
        <div className="app-header-inner">
          <Link to="/" className="brand-link">
            Krajšalnik povezav
          </Link>

          <nav className="main-nav" aria-label="Glavna navigacija">
            <NavLink to="/" end className={navLinkClass}>
              Domov
            </NavLink>
            {user ? (
              <>
                <NavLink to="/links" className={navLinkClass}>
                  Moje povezave
                </NavLink>
                {user.role === 'ADMIN' ? (
                  <NavLink to="/admin" className={navLinkClass}>
                    Prijave
                  </NavLink>
                ) : null}
                <span className="user-chip" title={user.email}>
                  {user.email}
                  {user.role === 'ADMIN' ? ' · ADMIN' : ''}
                </span>
                <button type="button" className="nav-link nav-logout" onClick={logout}>
                  Odjava
                </button>
              </>
            ) : (
              <>
                <NavLink to="/login" className={navLinkClass}>
                  Prijava
                </NavLink>
                <NavLink to="/register" className={navLinkClass}>
                  Registracija
                </NavLink>
              </>
            )}
          </nav>
        </div>
      </header>

      <main className="app-main" id="main-content" tabIndex={-1}>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route
            path="/links"
            element={
              <RequireAuth>
                <LinksPage />
              </RequireAuth>
            }
          />
          <Route
            path="/links/:id/edit"
            element={
              <RequireAuth>
                <EditLinkPage />
              </RequireAuth>
            }
          />
          <Route
            path="/links/:id/stats"
            element={
              <RequireAuth>
                <StatsPage />
              </RequireAuth>
            }
          />
          <Route
            path="/admin"
            element={
              <RequireAdmin>
                <AdminPage />
              </RequireAdmin>
            }
          />
          <Route path="/unlock/:code" element={<UnlockPage />} />
          <Route path="/report/:code" element={<ReportPage />} />
          <Route path="/error" element={<ErrorPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </main>

      <footer className="app-footer">
        <div className="app-footer-inner">
          Študentski projekt · Uporabljeni so izključno izmišljeni osebni podatki (S-25).
        </div>
      </footer>
    </div>
  );
}
