import { useState } from "react";
import {
  Plane,
  Menu,
  X,
  LogOut,
  UserRound,
} from "lucide-react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  function handleLogout() {
    logout();
    setMenuOpen(false);
    navigate("/login", { replace: true });
  }

  // Desktop navigation styling
  const desktopNavClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center justify-center gap-2 rounded-lg px-5 py-2.5 text-sm font-semibold transition ${
      isActive
        ? "bg-blue-50 text-blue-600"
        : "text-gray-700 hover:bg-gray-100"
    }`;

  // Mobile navigation styling
  const mobileNavClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-2 text-sm font-semibold transition ${
      isActive
        ? "text-blue-600"
        : "text-gray-700 hover:text-blue-500"
    }`;

  return (
    <div className="min-h-screen bg-white text-gray-900">
      <header className="sticky top-0 z-50 border-b border-gray-100 bg-white/95 backdrop-blur">
        <nav className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4 lg:px-8">

          {/* Logo */}
          <Link to="/" className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-500 text-white">
              <Plane size={22} />
            </div>

            <span className="text-2xl font-bold tracking-tight text-gray-900">
              Explovora
            </span>
          </Link>

          {/* Desktop Navigation */}
          <div className="hidden items-center gap-8 md:flex">
            <Link
              to="/"
              className="text-sm font-medium text-gray-600 transition hover:text-blue-500"
            >
              Home
            </Link>

            <Link
              to="/#features"
              className="text-sm font-medium text-gray-600 transition hover:text-blue-500"
            >
              Features
            </Link>

            <Link
              to="/#how-it-works"
              className="text-sm font-medium text-gray-600 transition hover:text-blue-500"
            >
              How It Works
            </Link>
          </div>

          {/* Desktop Actions */}
          <div className="hidden items-center gap-3 md:flex">
            {user && (
              <>
                <NavLink
                  to="/dashboard"
                  className={desktopNavClass}
                >
                  Dashboard
                </NavLink>

                <NavLink
                  to="/profile"
                  className={desktopNavClass}
                >
                  <UserRound size={16} />
                  <span>Profile</span>
                </NavLink>

                <button
                  onClick={handleLogout}
                  className="flex items-center gap-2 rounded-lg border border-gray-200 px-5 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-50"
                >
                  <LogOut size={16} />
                  Sign Out
                </button>
              </>
            )}
          </div>

          {/* Mobile Menu Button */}
          <button
            className="text-gray-700 md:hidden"
            onClick={() => setMenuOpen(!menuOpen)}
            aria-label="Toggle navigation"
            aria-expanded={menuOpen}
          >
            {menuOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </nav>

        {/* Mobile Navigation */}
        {menuOpen && (
          <div className="border-t border-gray-100 bg-white px-6 py-5 md:hidden">
            <div className="flex flex-col gap-5">
              <Link
                to="/"
                onClick={() => setMenuOpen(false)}
                className="text-sm font-medium text-gray-700 hover:text-blue-500"
              >
                Home
              </Link>

              <Link
                to="/#features"
                onClick={() => setMenuOpen(false)}
                className="text-sm font-medium text-gray-700 hover:text-blue-500"
              >
                Features
              </Link>

              <Link
                to="/#how-it-works"
                onClick={() => setMenuOpen(false)}
                className="text-sm font-medium text-gray-700 hover:text-blue-500"
              >
                How It Works
              </Link>

              {user && (
                <>
                  <NavLink
                    to="/dashboard"
                    onClick={() => setMenuOpen(false)}
                    className={mobileNavClass}
                  >
                    Dashboard
                  </NavLink>

                  <NavLink
                    to="/profile"
                    onClick={() => setMenuOpen(false)}
                    className={mobileNavClass}
                  >
                    <UserRound size={16} />
                    Profile
                  </NavLink>

                  <button
                    onClick={handleLogout}
                    className="flex items-center gap-2 text-left text-sm font-medium text-gray-700 hover:text-blue-500"
                  >
                    <LogOut size={16} />
                    Sign Out
                  </button>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      {children}
    </div>
  );
}