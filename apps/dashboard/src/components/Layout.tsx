import { Link, NavLink, Outlet } from 'react-router';

export default function Layout() {
  return (
    <div className="app-shell">
      <aside className="sidebar" aria-label="Application">
        <div className="sidebar-brand">
          <Link to="/" className="sidebar-logo">
            EchoDom
          </Link>
          <span className="sidebar-badge">Dashboard</span>
        </div>
        <nav className="sidebar-nav">
          <NavLink
            to="/"
            end
            className={({ isActive }) =>
              isActive ? 'sidebar-link sidebar-link-active' : 'sidebar-link'
            }
          >
            Projects
          </NavLink>
        </nav>
        <div className="sidebar-footer">
          <p className="sidebar-footnote">
            Session replay and event stream. Point the SDK at your ingest URL and use the project ID below.
          </p>
        </div>
      </aside>
      <div className="app-main">
        <Outlet />
      </div>
    </div>
  );
}
