import { useState } from "react";
import { Link, NavLink } from "react-router-dom";
import {
  Plane,
  MapPin,
  Clock,
  Route,
  Sparkles,
  ArrowRight,
  CheckCircle2,
  Compass,
  Navigation,
  Menu,
  X,
  UserRound,
  LogOut,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";

export default function Landing() {
  const { user, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);

  const desktopNavClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center justify-center gap-2 rounded-lg px-5 py-2.5 text-sm font-semibold transition ${
      isActive
        ? "bg-blue-50 text-blue-600"
        : "text-gray-700 hover:bg-gray-100"
    }`;

  const mobileNavClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-2 text-sm font-semibold transition ${
      isActive
        ? "text-blue-600"
        : "text-gray-700 hover:text-blue-500"
    }`;

  const handleLogout = () => {
    logout();
    setMenuOpen(false);
  };

  const features = [
    {
      icon: <Sparkles size={24} />,
      title: "AI-Powered Planning",
      description:
        "Generate personalized travel itineraries based on your interests, preferences, and available time.",
    },
    {
      icon: <Route size={24} />,
      title: "Smart Route Optimization",
      description:
        "Plan efficient routes using real-world distances, travel times, and location data.",
    },
    {
      icon: <Compass size={24} />,
      title: "Three Travel Styles",
      description:
        "Compare Balanced, Relaxed, and Maximum Coverage itineraries to find your ideal travel experience.",
    },
  ];

  const steps = [
    {
      number: "01",
      title: "Choose your destinations",
      description:
        "Select the places you want to explore and build your travel list.",
    },
    {
      number: "02",
      title: "Set your preferences",
      description:
        "Tell us about your interests, transportation, group, and schedule.",
    },
    {
      number: "03",
      title: "Generate your itineraries",
      description:
        "Let Explovora create three optimized travel plans for your trip.",
    },
    {
      number: "04",
      title: "Choose your journey",
      description:
        "Compare your options and select the itinerary that suits you best.",
    },
  ];

  return (
    <div className="min-h-screen bg-white text-gray-900">
      {/* Navbar */}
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
            <a
              href="#home"
              className="text-sm font-medium text-gray-600 transition hover:text-blue-500"
            >
              Home
            </a>

            <a
              href="#features"
              className="text-sm font-medium text-gray-600 transition hover:text-blue-500"
            >
              Features
            </a>

            <a
              href="#how-it-works"
              className="text-sm font-medium text-gray-600 transition hover:text-blue-500"
            >
              How It Works
            </a>
          </div>

          {/* Desktop Actions */}
          <div className="hidden items-center gap-3 md:flex">
            {user ? (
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
            ) : (
              <>
                <Link
                  to="/login"
                  className="rounded-lg px-5 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-100"
                >
                  Sign In
                </Link>

                <Link
                  to="/register"
                  className="rounded-lg bg-blue-500 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-600"
                >
                  Get Started
                </Link>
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
              <a
                href="#home"
                onClick={() => setMenuOpen(false)}
                className="text-sm font-medium text-gray-700 hover:text-blue-500"
              >
                Home
              </a>

              <a
                href="#features"
                onClick={() => setMenuOpen(false)}
                className="text-sm font-medium text-gray-700 hover:text-blue-500"
              >
                Features
              </a>

              <a
                href="#how-it-works"
                onClick={() => setMenuOpen(false)}
                className="text-sm font-medium text-gray-700 hover:text-blue-500"
              >
                How It Works
              </a>

              {user ? (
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
              ) : (
                <>
                  <Link
                    to="/login"
                    onClick={() => setMenuOpen(false)}
                    className="text-sm font-medium text-gray-700 hover:text-blue-500"
                  >
                    Sign In
                  </Link>

                  <Link
                    to="/register"
                    onClick={() => setMenuOpen(false)}
                    className="rounded-lg bg-blue-500 px-5 py-3 text-center text-sm font-semibold text-white"
                  >
                    Get Started
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      {/* Hero */}
      <section
        id="home"
        className="relative overflow-hidden bg-gradient-to-br from-blue-50 via-white to-indigo-50"
      >
        <div className="pointer-events-none absolute -right-32 -top-32 h-96 w-96 rounded-full bg-blue-100/60 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-40 -left-32 h-96 w-96 rounded-full bg-indigo-100/50 blur-3xl" />

        <div className="relative mx-auto grid max-w-7xl items-center gap-16 px-6 py-24 lg:grid-cols-2 lg:px-8 lg:py-32">
          <div>
            <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-blue-100 bg-white px-4 py-2 text-sm font-medium text-blue-600 shadow-sm">
              <Sparkles size={16} />
              Smarter travel starts here
            </div>

            <h1 className="max-w-2xl text-5xl font-bold leading-tight tracking-tight text-gray-950 sm:text-6xl lg:text-7xl">
              Explore More.
              <span className="mt-2 block text-blue-500">
                Plan Smarter.
              </span>
              Travel Better.
            </h1>

            <p className="mt-7 max-w-xl text-lg leading-8 text-gray-600">
              Turn your travel ideas into intelligently organized journeys.
              Explovora combines AI-powered planning with real-world travel
              data to create personalized itineraries that match your
              interests, schedule, and travel style.
            </p>

            <div className="mt-10 flex flex-wrap gap-4">
              <Link
                to={user ? "/trips/new" : "/register"}
                className="inline-flex items-center gap-2 rounded-xl bg-blue-500 px-7 py-4 font-semibold text-white shadow-lg shadow-blue-200 transition hover:-translate-y-1 hover:bg-blue-600"
              >
                {user ? "Plan a Trip" : "Get Started"}
                <ArrowRight size={19} />
              </Link>

              <a
                href="#how-it-works"
                className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-7 py-4 font-semibold text-gray-700 transition hover:border-blue-200 hover:bg-blue-50"
              >
                Explore Features
              </a>
            </div>

            <div className="mt-10 flex flex-wrap gap-x-7 gap-y-3 text-sm text-gray-500">
              <span className="flex items-center gap-2">
                <CheckCircle2 size={17} className="text-green-500" />
                Personalized itineraries
              </span>

              <span className="flex items-center gap-2">
                <CheckCircle2 size={17} className="text-green-500" />
                Optimized travel routes
              </span>
            </div>
          </div>

          {/* Hero Visual */}
          <div className="relative mx-auto w-full max-w-lg">
            <div className="absolute inset-5 rounded-[2rem] bg-blue-200/40 blur-2xl" />

            <div className="relative rounded-3xl border border-white bg-white p-6 shadow-2xl shadow-blue-100">
              <div className="flex items-center justify-between border-b border-gray-100 pb-5">
                <div>
                  <p className="text-sm text-gray-500">
                    Your next adventure
                  </p>

                  <h3 className="mt-1 text-xl font-bold text-gray-900">
                    Explore your way
                  </h3>
                </div>

                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-500">
                  <MapPin size={23} />
                </div>
              </div>

              <div className="mt-6 rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 p-6 text-white">
                <div className="flex items-center gap-2 text-sm text-blue-100">
                  <Sparkles size={16} />
                  AI-generated travel plan
                </div>

                <h3 className="mt-3 text-2xl font-bold">
                  Your journey, optimized.
                </h3>

                <p className="mt-2 text-sm leading-6 text-blue-100">
                  A travel plan built around your preferences and available
                  time.
                </p>

                <div className="mt-6 grid grid-cols-3 gap-2">
                  {["Balanced", "Relaxed", "Maximum"].map((style) => (
                    <div
                      key={style}
                      className="rounded-xl border border-white/20 bg-white/10 px-2 py-3 text-center text-xs font-semibold"
                    >
                      {style}
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-6 space-y-5">
                <div className="flex items-center gap-4">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-500">
                    <MapPin size={21} />
                  </div>

                  <div className="flex-1">
                    <p className="font-semibold text-gray-800">
                      Discover destinations
                    </p>
                    <p className="text-sm text-gray-500">
                      Select places you want to visit
                    </p>
                  </div>

                  <CheckCircle2 size={19} className="text-green-500" />
                </div>

                <div className="flex items-center gap-4">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-500">
                    <Route size={21} />
                  </div>

                  <div className="flex-1">
                    <p className="font-semibold text-gray-800">
                      Optimize your routes
                    </p>
                    <p className="text-sm text-gray-500">
                      Travel efficiently between destinations
                    </p>
                  </div>

                  <CheckCircle2 size={19} className="text-green-500" />
                </div>

                <div className="flex items-center gap-4">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-500">
                    <Clock size={21} />
                  </div>

                  <div className="flex-1">
                    <p className="font-semibold text-gray-800">
                      Make time count
                    </p>
                    <p className="text-sm text-gray-500">
                      Fit your journey into your schedule
                    </p>
                  </div>

                  <CheckCircle2 size={19} className="text-green-500" />
                </div>
              </div>
            </div>

            <div className="absolute -left-7 top-28 hidden items-center gap-3 rounded-xl border border-gray-100 bg-white p-4 shadow-lg sm:flex">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-green-50 text-green-600">
                <Navigation size={20} />
              </div>

              <div>
                <p className="text-xs text-gray-500">Smart routes</p>
                <p className="text-sm font-bold text-gray-800">
                  Less travel time
                </p>
              </div>
            </div>

            <div className="absolute -right-6 bottom-24 hidden items-center gap-3 rounded-xl border border-gray-100 bg-white p-4 shadow-lg sm:flex">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-purple-50 text-purple-600">
                <Sparkles size={20} />
              </div>

              <div>
                <p className="text-xs text-gray-500">AI-powered</p>
                <p className="text-sm font-bold text-gray-800">
                  Personalized plans
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="bg-white px-6 py-24 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="mx-auto max-w-2xl text-center">
            <span className="text-sm font-bold uppercase tracking-widest text-blue-500">
              Why Explovora
            </span>

            <h2 className="mt-4 text-3xl font-bold tracking-tight text-gray-900 sm:text-4xl">
              Everything you need for a smarter journey
            </h2>

            <p className="mt-5 leading-7 text-gray-500">
              Spend less time figuring out your trip and more time enjoying
              the places you visit.
            </p>
          </div>

          <div className="mt-16 grid gap-7 md:grid-cols-3">
            {features.map((feature) => (
              <div
                key={feature.title}
                className="rounded-2xl border border-gray-100 bg-white p-8 shadow-sm transition hover:-translate-y-2 hover:border-blue-100 hover:shadow-xl hover:shadow-blue-50"
              >
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-blue-500">
                  {feature.icon}
                </div>

                <h3 className="mt-7 text-xl font-bold text-gray-900">
                  {feature.title}
                </h3>

                <p className="mt-4 leading-7 text-gray-500">
                  {feature.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section
        id="how-it-works"
        className="bg-gray-50 px-6 py-24 lg:px-8"
      >
        <div className="mx-auto max-w-7xl">
          <div className="mx-auto max-w-2xl text-center">
            <span className="text-sm font-bold uppercase tracking-widest text-blue-500">
              Simple process
            </span>

            <h2 className="mt-4 text-3xl font-bold tracking-tight text-gray-900 sm:text-4xl">
              From travel ideas to ready-to-go plans
            </h2>

            <p className="mt-5 leading-7 text-gray-500">
              Your next journey is just four simple steps away.
            </p>
          </div>

          <div className="mt-16 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {steps.map((step) => (
              <div key={step.number} className="relative">
                <span className="text-5xl font-bold text-blue-100">
                  {step.number}
                </span>

                <h3 className="mt-5 text-lg font-bold text-gray-900">
                  {step.title}
                </h3>

                <p className="mt-3 leading-7 text-gray-500">
                  {step.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="px-6 py-24 lg:px-8">
        <div className="mx-auto max-w-5xl overflow-hidden rounded-3xl bg-gradient-to-r from-blue-600 to-indigo-600 px-8 py-16 text-center shadow-xl shadow-blue-100 sm:px-16">
          <Sparkles className="mx-auto text-blue-100" size={34} />

          <h2 className="mt-6 text-3xl font-bold text-white sm:text-4xl">
            Your next adventure starts here.
          </h2>

          <p className="mx-auto mt-5 max-w-2xl leading-7 text-blue-100">
            Stop juggling destinations, routes, and schedules. Let
            Explovora bring your entire journey together.
          </p>

          <Link
            to={user ? "/trips/new" : "/register"}
            className="mt-9 inline-flex items-center gap-2 rounded-xl bg-white px-8 py-4 font-semibold text-blue-600 shadow-sm transition hover:-translate-y-1 hover:bg-blue-50"
          >
            {user ? "Plan Your Trip" : "Get Started"}
            <ArrowRight size={19} />
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-gray-100 bg-white px-6 py-8 lg:px-8">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-5 sm:flex-row">
          <Link to="/" className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-500 text-white">
              <Plane size={17} />
            </div>

            <span className="text-lg font-bold text-gray-900">
              Explovora
            </span>
          </Link>

          <p className="text-center text-sm text-gray-500">
            Explore More. Plan Smarter. Travel Better.
          </p>

          <p className="text-sm text-gray-400">
            © {new Date().getFullYear()} Explovora.
          </p>
        </div>
      </footer>
    </div>
  );
}