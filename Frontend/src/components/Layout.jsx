import { Link, NavLink } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

const navItems = [
  { to: '/expenses', label: 'Expenses' },
  { to: '/categories', label: 'Categories' },
  { to: '/stats', label: 'Stats' },
]

export default function Layout({ children }) {
  const { isAuthenticated, logout } = useAuth()

  return (
    <div className="min-h-screen bg-background text-text">
      <header className="border-b border-gray-200 bg-card">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
          <Link to="/expenses" className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-accent/15 text-accent">
              $
            </div>
            <div>
              <p className="text-xs uppercase tracking-[0.3em] text-gray-400">
                Expense Tracker
              </p>
              <p className="text-base font-semibold text-text">Single User</p>
            </div>
          </Link>

          <div className="flex items-center gap-4">
            {isAuthenticated ? (
              <nav className="hidden items-center gap-4 text-sm font-medium text-gray-500 md:flex">
                {navItems.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    className={({ isActive }) =>
                      `rounded-full px-3 py-1 transition ${
                        isActive
                          ? 'bg-primary text-white'
                          : 'hover:text-text'
                      }`
                    }
                  >
                    {item.label}
                  </NavLink>
                ))}
              </nav>
            ) : null}
            {isAuthenticated ? (
              <button
                onClick={logout}
                className="rounded-full border border-gray-200 px-4 py-2 text-sm font-semibold text-gray-600 transition hover:border-gray-300 hover:text-text"
              >
                Logout
              </button>
            ) : (
              <Link
                to="/login"
                className="rounded-full bg-primary px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700"
              >
                Login
              </Link>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6">
        {children}
      </main>
    </div>
  )
}
