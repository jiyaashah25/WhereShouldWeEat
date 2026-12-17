import { NavLink } from 'react-router-dom'

export default function Navbar() {
  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <NavLink to="/" className="brand">
          <span className="brand-dot" aria-hidden="true" />
          Where Should We Eat?
        </NavLink>

        <nav className="nav-links" aria-label="Main navigation">
          <NavLink
            to="/"
            end
            className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
          >
            Home
          </NavLink>
          <NavLink
            to="/discover"
            className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
          >
            Discover
          </NavLink>
          <NavLink
            to="/add"
            className={({ isActive }) => `nav-link nav-cta ${isActive ? 'active' : ''}`}
          >
            + Add Restaurant
          </NavLink>
        </nav>
      </div>
    </header>
  )
}
