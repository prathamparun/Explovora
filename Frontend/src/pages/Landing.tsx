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
  CalendarDays,
  ShieldCheck,
  BrainCircuit,
  Database,
  Code2,
  MapPinned,
  ChevronRight,
  Zap,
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
      isActive ? "text-blue-600" : "text-gray-700 hover:text-blue-500"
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
        "Generate personalized multi-day itineraries based on your destinations, interests, group size and available time.",
    },
    {
      icon: <Route size={24} />,
      title: "Smart Route Optimization",
      description:
        "Generate constraint-aware travel routes using real-world distances, travel times and transportation preferences.",
    },
    {
      icon: <Compass size={24} />,
      title: "Destination Intelligence",
      description:
        "Discover destination highlights, famous attractions, must-do activities, exploration durations and practical travel tips.",
    },
    {
      icon: <ShieldCheck size={24} />,
      title: "Practical Feasibility Checks",
      description:
        "Evaluate itinerary schedules against destination availability, travel times and daily time constraints.",
    },
  ];

  const strategies = [
    {
      name: "Balanced",
      label: "BALANCED",
      description:
        "A practical mix of destination coverage, exploration and comfort.",
      color: "blue",
      icon: <Compass size={21} />,
    },
    {
      name: "Relaxed",
      label: "RELAXED",
      description:
        "Spend more time exploring each destination with a comfortable pace.",
      color: "green",
      icon: <Clock size={21} />,
    },
    {
      name: "Maximum Coverage",
      label: "MAXIMUM_COVERAGE",
      description:
        "Prioritize visiting more destinations within your available schedule.",
      color: "purple",
      icon: <Zap size={21} />,
    },
  ];

  const steps = [
    {
      number: "01",
      title: "Choose your destinations",
      description:
        "Search for places and select the destinations you want to explore.",
    },
    {
      number: "02",
      title: "Configure your trip",
      description:
        "Set your travel dates, schedule, transportation, group size and interests.",
    },
    {
      number: "03",
      title: "Generate three itineraries",
      description:
        "Explovora constructs different travel plans using destination research and route information.",
    },
    {
      number: "04",
      title: "Compare and select",
      description:
        "Review schedules, destination insights and feasibility assessments before selecting your itinerary.",
    },
  ];

  const technologies = [
    {
      name: "React",
      category: "Frontend",
      icon: <Code2 size={22} />,
    },
    {
      name: "TypeScript",
      category: "Frontend & Backend",
      icon: <Code2 size={22} />,
    },
    {
      name: "Tailwind CSS",
      category: "Styling",
      icon: <Zap size={22} />,
    },
    {
      name: "Node.js & Express",
      category: "Backend",
      icon: <Route size={22} />,
    },
    {
      name: "PostgreSQL & Prisma",
      category: "Database",
      icon: <Database size={22} />,
    },
    {
      name: "Google Places & MapBox",
      category: "Geospatial Data",
      icon: <MapPinned size={22} />,
    },
    {
      name: "Google Gemma",
      category: "LLM Integration",
      icon: <BrainCircuit size={22} />,
    },
  ];

  return (
    <div className="min-h-screen bg-white text-gray-900">
      <header className="sticky top-0 z-50 border-b border-gray-100 bg-white/95 backdrop-blur">
        <nav className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4 lg:px-8">
          <Link to="/" className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-500 text-white">
              <Plane size={22} />
            </div>

            <span className="text-2xl font-bold tracking-tight text-gray-900">
              Explovora
            </span>
          </Link>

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

            <a
              href="#technology"
              className="text-sm font-medium text-gray-600 transition hover:text-blue-500"
            >
              Technology
            </a>
          </div>

          <div className="hidden items-center gap-3 md:flex">
            {user ? (
              <>
                <NavLink to="/dashboard" className={desktopNavClass}>
                  Dashboard
                </NavLink>

                <NavLink to="/profile" className={desktopNavClass}>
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

          <button
            className="text-gray-700 md:hidden"
            onClick={() => setMenuOpen(!menuOpen)}
            aria-label="Toggle navigation"
            aria-expanded={menuOpen}
          >
            {menuOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </nav>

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

              <a
                href="#technology"
                onClick={() => setMenuOpen(false)}
                className="text-sm font-medium text-gray-700 hover:text-blue-500"
              >
                Technology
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

      <section
        id="home"
        className="relative overflow-hidden bg-gradient-to-br from-blue-50 via-white to-indigo-50"
      >
        <div className="pointer-events-none absolute -right-32 -top-32 h-96 w-96 rounded-full bg-blue-100/60 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-40 -left-32 h-96 w-96 rounded-full bg-indigo-100/50 blur-3xl" />

        <div className="relative mx-auto grid max-w-7xl items-center gap-16 px-6 py-20 lg:grid-cols-2 lg:px-8 lg:py-28">
          <div>
            <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-blue-100 bg-white px-4 py-2 text-sm font-medium text-blue-600 shadow-sm">
              <Sparkles size={16} />
              Intelligent travel planning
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
              Explovora combines generative AI with real-world geographic
              data to create personalized, constraint-aware itineraries
              around your destinations, interests and schedule.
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
                Three itinerary strategies
              </span>

              <span className="flex items-center gap-2">
                <CheckCircle2 size={17} className="text-green-500" />
                Real-world travel data
              </span>

              <span className="flex items-center gap-2">
                <CheckCircle2 size={17} className="text-green-500" />
                Practical feasibility checks
              </span>
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-lg">
            <div className="absolute inset-5 rounded-[2rem] bg-blue-200/40 blur-2xl" />

            <div className="relative rounded-3xl border border-white bg-white p-5 shadow-2xl shadow-blue-100 sm:p-6">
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

              <div className="mt-5 rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-600 p-5 text-white">
                <div className="flex items-center gap-2 text-sm text-blue-100">
                  <Sparkles size={16} />
                  Your AI-generated itinerary
                </div>

                <h3 className="mt-3 text-2xl font-bold">
                  Three ways to explore.
                </h3>

                <p className="mt-2 text-sm leading-6 text-blue-100">
                  Compare different travel strategies and choose the
                  journey that suits you.
                </p>

                <div className="mt-5 grid grid-cols-3 gap-2">
                  {[
                    { name: "Balanced", icon: <Compass size={15} /> },
                    { name: "Relaxed", icon: <Clock size={15} /> },
                    { name: "Maximum", icon: <Zap size={15} /> },
                  ].map((style) => (
                    <div
                      key={style.name}
                      className="rounded-xl border border-white/20 bg-white/10 px-2 py-3 text-center"
                    >
                      <div className="flex justify-center">
                        {style.icon}
                      </div>
                      <p className="mt-2 text-xs font-semibold">
                        {style.name}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-6">
                <div className="mb-4 flex items-center justify-between">
                  <h4 className="font-bold text-gray-900">
                    Sample daily itinerary
                  </h4>

                  <span className="rounded-full bg-green-50 px-3 py-1 text-xs font-semibold text-green-700">
                    Feasibility reviewed
                  </span>
                </div>

                <div className="space-y-4">
                  <div className="flex gap-3">
                    <div className="flex flex-col items-center">
                      <div className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-100 text-blue-600">
                        <MapPin size={17} />
                      </div>
                      <div className="mt-2 h-9 w-px bg-blue-200" />
                    </div>

                    <div className="flex-1 pb-3">
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-semibold text-gray-800">
                          First destination
                        </p>
                        <span className="text-xs text-gray-500">
                          09:00 AM
                        </span>
                      </div>

                      <p className="mt-1 text-xs text-gray-500">
                        Destination exploration
                      </p>
                    </div>
                  </div>

                  <div className="flex gap-3">
                    <div className="flex flex-col items-center">
                      <div className="flex h-9 w-9 items-center justify-center rounded-full bg-indigo-100 text-indigo-600">
                        <Route size={17} />
                      </div>
                      <div className="mt-2 h-9 w-px bg-blue-200" />
                    </div>

                    <div className="flex-1 pb-3">
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-semibold text-gray-800">
                          Travel to next stop
                        </p>
                        <span className="text-xs text-gray-500">
                          Route duration
                        </span>
                      </div>

                      <p className="mt-1 text-xs text-gray-500">
                        Travel time from route data
                      </p>
                    </div>
                  </div>

                  <div className="flex gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-full bg-amber-100 text-amber-600">
                      <MapPinned size={17} />
                    </div>

                    <div className="flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-semibold text-gray-800">
                          Next destination
                        </p>
                        <span className="text-xs text-gray-500">
                          Scheduled stop
                        </span>
                      </div>

                      <p className="mt-1 text-xs text-gray-500">
                        Continue exploring your journey
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-6 flex items-center gap-3 rounded-xl border border-green-100 bg-green-50 p-3">
                <ShieldCheck className="h-5 w-5 shrink-0 text-green-600" />

                <div>
                  <p className="text-sm font-semibold text-green-800">
                    Practical schedule assessment
                  </p>
                  <p className="mt-1 text-xs text-green-700">
                    Review timing and travel constraints before selecting a plan.
                  </p>
                </div>
              </div>
            </div>

            <div className="absolute -left-7 top-28 hidden items-center gap-3 rounded-xl border border-gray-100 bg-white p-4 shadow-lg sm:flex">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-green-50 text-green-600">
                <Navigation size={20} />
              </div>

              <div>
                <p className="text-xs text-gray-500">Route planning</p>
                <p className="text-sm font-bold text-gray-800">
                  Real-world travel data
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

      <section id="features" className="bg-white px-6 py-24 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="mx-auto max-w-2xl text-center">
            <span className="text-sm font-bold uppercase tracking-widest text-blue-500">
              Why Explovora
            </span>

            <h2 className="mt-4 text-3xl font-bold tracking-tight text-gray-900 sm:text-4xl">
              More than just an itinerary generator
            </h2>

            <p className="mt-5 leading-7 text-gray-500">
              From researching destinations to evaluating travel schedules,
              Explovora brings the essential parts of trip planning together.
            </p>
          </div>

          <div className="mt-16 grid gap-7 sm:grid-cols-2 lg:grid-cols-4">
            {features.map((feature) => (
              <div
                key={feature.title}
                className="rounded-2xl border border-gray-100 bg-white p-7 shadow-sm transition hover:-translate-y-2 hover:border-blue-100 hover:shadow-xl hover:shadow-blue-50"
              >
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-blue-500">
                  {feature.icon}
                </div>

                <h3 className="mt-7 text-lg font-bold text-gray-900">
                  {feature.title}
                </h3>

                <p className="mt-4 text-sm leading-7 text-gray-500">
                  {feature.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-gray-50 px-6 py-24 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="mx-auto max-w-2xl text-center">
            <span className="text-sm font-bold uppercase tracking-widest text-blue-500">
              Choose your experience
            </span>

            <h2 className="mt-4 text-3xl font-bold tracking-tight text-gray-900 sm:text-4xl">
              Three strategies. One journey.
            </h2>

            <p className="mt-5 leading-7 text-gray-500">
              Different travelers have different priorities. Compare three
              itinerary strategies and choose the one that matches yours.
            </p>
          </div>

          <div className="mt-14 grid gap-6 md:grid-cols-3">
            {strategies.map((strategy) => (
              <div
                key={strategy.label}
                className="rounded-2xl border border-gray-200 bg-white p-7 shadow-sm transition hover:-translate-y-1 hover:shadow-lg"
              >
                <div
                  className={`flex h-12 w-12 items-center justify-center rounded-xl ${
                    strategy.color === "blue"
                      ? "bg-blue-50 text-blue-600"
                      : strategy.color === "green"
                        ? "bg-green-50 text-green-600"
                        : "bg-purple-50 text-purple-600"
                  }`}
                >
                  {strategy.icon}
                </div>

                <h3 className="mt-6 text-xl font-bold text-gray-900">
                  {strategy.name}
                </h3>

                <p className="mt-3 min-h-[72px] text-sm leading-7 text-gray-500">
                  {strategy.description}
                </p>

                <div className="mt-6 flex items-center gap-2 border-t border-gray-100 pt-5 text-sm font-semibold text-blue-600">
                  <CheckCircle2 size={17} />
                  Separate optimized itinerary
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section
        id="how-it-works"
        className="bg-white px-6 py-24 lg:px-8"
      >
        <div className="mx-auto max-w-7xl">
          <div className="mx-auto max-w-2xl text-center">
            <span className="text-sm font-bold uppercase tracking-widest text-blue-500">
              Simple process
            </span>

            <h2 className="mt-4 text-3xl font-bold tracking-tight text-gray-900 sm:text-4xl">
              From travel ideas to organized plans
            </h2>

            <p className="mt-5 leading-7 text-gray-500">
              Plan your next journey through four straightforward steps.
            </p>
          </div>

          <div className="mt-16 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {steps.map((step) => (
              <div
                key={step.number}
                className="rounded-2xl border border-gray-100 bg-white p-6 transition hover:border-blue-100 hover:shadow-lg"
              >
                <span className="text-5xl font-bold text-blue-100">
                  {step.number}
                </span>

                <h3 className="mt-5 text-lg font-bold text-gray-900">
                  {step.title}
                </h3>

                <p className="mt-3 text-sm leading-7 text-gray-500">
                  {step.description}
                </p>

                <div className="mt-6 flex items-center text-blue-500">
                  <ChevronRight size={20} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section
        id="technology"
        className="bg-gray-50 px-6 py-24 lg:px-8"
      >
        <div className="mx-auto max-w-7xl">
          <div className="mx-auto max-w-2xl text-center">
            <span className="text-sm font-bold uppercase tracking-widest text-blue-500">
              Under the hood
            </span>

            <h2 className="mt-4 text-3xl font-bold tracking-tight text-gray-900 sm:text-4xl">
              Built with modern technologies
            </h2>

            <p className="mt-5 leading-7 text-gray-500">
              A full-stack application combining modern web technologies,
              geospatial services and generative AI.
            </p>
          </div>

          <div className="mx-auto mt-14 grid max-w-5xl gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {technologies.map((technology) => (
              <div
                key={technology.name}
                className="flex items-center gap-4 rounded-xl border border-gray-200 bg-white p-5 transition hover:border-blue-200 hover:shadow-md"
              >
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                  {technology.icon}
                </div>

                <div>
                  <h3 className="text-sm font-bold text-gray-900">
                    {technology.name}
                  </h3>

                  <p className="mt-1 text-xs text-gray-500">
                    {technology.category}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="px-6 py-24 lg:px-8">
        <div className="mx-auto max-w-5xl overflow-hidden rounded-3xl bg-gradient-to-r from-blue-600 to-indigo-600 px-8 py-16 text-center shadow-xl shadow-blue-100 sm:px-16">
          <Sparkles className="mx-auto text-blue-100" size={34} />

          <h2 className="mt-6 text-3xl font-bold text-white sm:text-4xl">
            Your next adventure starts here.
          </h2>

          <p className="mx-auto mt-5 max-w-2xl leading-7 text-blue-100">
            Bring your destinations, preferences and schedule together.
            Let Explovora help you build a journey that works for you.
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