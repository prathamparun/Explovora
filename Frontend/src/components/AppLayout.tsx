import { LogOut, Plane } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate("/login", { replace: true });
  }

  return (
    <div className="min-h-screen bg-white">
      <header className="sticky top-0 z-20 border-b border-gray-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <Link to="/dashboard" className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-100 text-blue-500">
              <Plane size={21} />
            </div>

            <span className="text-xl font-bold text-gray-900">
              Explovora
            </span>
          </Link>

          <div className="flex items-center gap-5">
            <span className="hidden text-sm text-gray-600 sm:block">
              {user?.email}
            </span>

            <button
              onClick={handleLogout}
              className="flex items-center gap-2 text-sm font-medium text-gray-600 transition hover:text-blue-500"
            >
              <LogOut size={17} />
              Logout
            </button>
          </div>
        </div>
      </header>

      {children}
    </div>
  );
}