import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  CalendarDays,
  Clock,
  MapPin,
  Plus,
  Trash2,
  Users,
  ArrowRight,
  Plane,
  Compass,
  Sparkles,
  RefreshCw,
} from "lucide-react";

import AppLayout from "../components/AppLayout";
import { deleteTrip, fetchTrips } from "../api/tripApi";
import type { Trip } from "../types/trip";

function formatDate(date: string) {
  return new Date(date).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

function getDuration(start: string, end: string) {
  const first = new Date(`${start.slice(0, 10)}T00:00:00Z`);
  const last = new Date(`${end.slice(0, 10)}T00:00:00Z`);

  return (
    Math.round(
      (last.getTime() - first.getTime()) / (1000 * 60 * 60 * 24),
    ) + 1
  );
}

function formatStyle(style: string | null) {
  if (!style) return "Not selected";

  return style
    .split("_")
    .map(
      (word) => word.charAt(0) + word.slice(1).toLowerCase(),
    )
    .join(" ");
}

export default function Dashboard() {
  const [trips, setTrips] = useState<Trip[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [deletingId, setDeletingId] = useState<string | null>(null);

  async function loadTrips() {
    setLoading(true);
    setError("");

    try {
      const data = await fetchTrips();
      setTrips(data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load trips.",
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadTrips();
  }, []);

  async function handleDelete(tripId: string) {
    const confirmed = window.confirm(
      "Are you sure you want to delete this trip? This action cannot be undone.",
    );

    if (!confirmed) return;

    setDeletingId(tripId);
    setError("");

    try {
      await deleteTrip(tripId);

      setTrips((current) =>
        current.filter((trip) => trip.id !== tripId),
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to delete trip.",
      );
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <AppLayout>
      <main className="min-h-screen bg-gradient-to-br from-blue-50/60 via-white to-indigo-50/40">
        <div className="mx-auto max-w-7xl px-6 py-12 lg:px-8">

          {/* Page Header */}
          <section className="flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full border border-blue-100 bg-white px-4 py-2 text-sm font-semibold text-blue-600 shadow-sm">
                <Compass size={16} />
                YOUR TRAVEL SPACE
              </div>

              <h1 className="mt-5 text-3xl font-bold tracking-tight text-gray-950 sm:text-4xl">
                Your trips
              </h1>

              <p className="mt-3 max-w-lg text-base leading-7 text-gray-500">
                Manage your journeys, organize your destinations, and
                plan your next adventure with Explovora.
              </p>
            </div>

            <Link
              to="/trips/new"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-500 to-indigo-600 px-6 py-3.5 font-semibold text-white shadow-lg shadow-blue-200/60 transition hover:-translate-y-0.5 hover:from-blue-600 hover:to-indigo-700 hover:shadow-xl"
            >
              <Plus size={19} />
              Create new trip
            </Link>
          </section>

          {/* Statistics */}
          <section className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">

            {/* Total Trips */}
            <div className="group rounded-2xl border border-gray-100 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-lg hover:shadow-blue-100/50">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-500">
                    Total trips
                  </p>

                  <p className="mt-3 text-3xl font-bold text-gray-900">
                    {loading ? "—" : trips.length}
                  </p>

                  <p className="mt-1 text-sm text-gray-400">
                    Your planned journeys
                  </p>
                </div>

                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-blue-500 transition group-hover:bg-blue-100">
                  <MapPin size={25} />
                </div>
              </div>
            </div>

            {/* Travel Styles */}
            <div className="group rounded-2xl border border-gray-100 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-lg hover:shadow-indigo-100/50">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-500">
                    Travel styles
                  </p>

                  <p className="mt-3 text-3xl font-bold text-gray-900">
                    3
                  </p>

                  <p className="mt-1 text-sm text-gray-400">
                    Relaxed, Balanced, Maximum Coverage
                  </p>
                </div>

                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-500 transition group-hover:bg-indigo-100">
                  <Compass size={25} />
                </div>
              </div>
            </div>

            {/* Planning Platform */}
            <div className="group rounded-2xl border border-gray-100 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-lg hover:shadow-purple-100/50 sm:col-span-2 lg:col-span-1">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-500">
                    Planning platform
                  </p>

                  <p className="mt-3 text-2xl font-bold text-gray-900">
                    AI-powered
                  </p>

                  <p className="mt-1 text-sm text-gray-400">
                    Personalized travel planning
                  </p>
                </div>

                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-purple-50 text-purple-500 transition group-hover:bg-purple-100">
                  <Sparkles size={25} />
                </div>
              </div>
            </div>
          </section>

          {/* Trips Section */}
          <section className="mt-14">

            {/* Section Header */}
            <div className="mb-7 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <div>
                <h2 className="text-2xl font-bold tracking-tight text-gray-900">
                  All journeys
                </h2>

                <p className="mt-1 text-sm text-gray-500">
                  Your travel plans, all in one place.
                </p>
              </div>

              <span className="inline-flex w-fit items-center rounded-full border border-blue-100 bg-blue-50 px-4 py-2 text-sm font-semibold text-blue-600">
                {trips.length} {trips.length === 1 ? "trip" : "trips"}
              </span>
            </div>

            {/* Error Message */}
            {error && (
              <div className="mb-6 flex flex-col justify-between gap-3 rounded-xl border border-red-100 bg-red-50 p-4 sm:flex-row sm:items-center">
                <p className="text-sm text-red-600">
                  {error}
                </p>

                <button
                  onClick={loadTrips}
                  disabled={loading}
                  className="inline-flex items-center gap-2 text-sm font-semibold text-red-600 transition hover:text-red-700 disabled:opacity-50"
                >
                  <RefreshCw size={15} />
                  Retry
                </button>
              </div>
            )}

            {/* Loading State */}
            {loading ? (
              <div className="flex flex-col items-center justify-center rounded-2xl border border-gray-100 bg-white py-24 shadow-sm">
                <div className="h-10 w-10 animate-spin rounded-full border-4 border-blue-100 border-t-blue-500" />

                <p className="mt-5 text-sm font-medium text-gray-500">
                  Loading your journeys...
                </p>
              </div>
            ) : trips.length === 0 ? (

              /* Empty State */
              <div className="overflow-hidden rounded-3xl border border-gray-100 bg-white shadow-sm">
                <div className="relative overflow-hidden bg-gradient-to-r from-blue-500 to-indigo-600 px-6 py-12 text-center sm:py-16">
                  <div className="absolute -left-16 -top-20 h-56 w-56 rounded-full bg-white/10 blur-2xl" />
                  <div className="absolute -bottom-24 -right-16 h-64 w-64 rounded-full bg-indigo-300/20 blur-2xl" />

                  <div className="relative">
                    <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-white/20 bg-white/15 text-white shadow-lg backdrop-blur">
                      <Plane size={30} />
                    </div>

                    <h3 className="mt-6 text-2xl font-bold text-white">
                      Your next adventure awaits.
                    </h3>

                    <p className="mx-auto mt-3 max-w-md leading-7 text-blue-100">
                      You haven't created any trips yet. Start planning
                      your journey and let Explovora help organize your
                      travel experience.
                    </p>

                    <Link
                      to="/trips/new"
                      className="mt-7 inline-flex items-center gap-2 rounded-xl bg-white px-6 py-3.5 font-semibold text-blue-600 shadow-lg transition hover:-translate-y-0.5 hover:bg-blue-50"
                    >
                      <Plus size={19} />
                      Create your first trip
                    </Link>
                  </div>
                </div>
              </div>

            ) : (

              /* Trip Cards */
              <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {trips.map((trip) => (
                  <article
                    key={trip.id}
                    className="group overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm transition duration-300 hover:-translate-y-1 hover:border-blue-200 hover:shadow-xl hover:shadow-blue-100/50"
                  >
                    {/* Card Header */}
                    <div className="flex items-start justify-between bg-gradient-to-r from-blue-50 to-indigo-50/70 p-6">
                      <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white text-blue-500 shadow-sm">
                        <MapPin size={23} />
                      </div>

                      <button
                        onClick={() => handleDelete(trip.id)}
                        disabled={deletingId === trip.id}
                        aria-label={`Delete ${trip.name}`}
                        title="Delete trip"
                        className="rounded-xl bg-white p-2.5 text-gray-400 shadow-sm transition hover:bg-red-50 hover:text-red-500 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {deletingId === trip.id ? (
                          <div className="h-[18px] w-[18px] animate-spin rounded-full border-2 border-red-200 border-t-red-500" />
                        ) : (
                          <Trash2 size={18} />
                        )}
                      </button>
                    </div>

                    {/* Card Body */}
                    <div className="p-6">
                      <h3
                        className="truncate text-xl font-bold text-gray-900"
                        title={trip.name}
                      >
                        {trip.name}
                      </h3>

                      <div className="mt-5 space-y-4">

                        <div className="flex items-center gap-3 text-sm text-gray-500">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-500">
                            <CalendarDays size={17} />
                          </div>

                          <div>
                            <p className="text-xs text-gray-400">
                              Travel dates
                            </p>

                            <p className="mt-0.5 font-medium text-gray-700">
                              {formatDate(trip.startDate)} –{" "}
                              {formatDate(trip.endDate)}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-3 text-sm text-gray-500">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-500">
                            <Clock size={17} />
                          </div>

                          <div>
                            <p className="text-xs text-gray-400">
                              Duration
                            </p>

                            <p className="mt-0.5 font-medium text-gray-700">
                              {getDuration(
                                trip.startDate,
                                trip.endDate,
                              )}{" "}
                              days
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-3 text-sm text-gray-500">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-purple-50 text-purple-500">
                            <Users size={17} />
                          </div>

                          <div>
                            <p className="text-xs text-gray-400">
                              Group size
                            </p>

                            <p className="mt-0.5 font-medium text-gray-700">
                              {trip.groupSize}{" "}
                              {trip.groupSize === 1
                                ? "traveller"
                                : "travellers"}
                            </p>
                          </div>
                        </div>
                      </div>

                      {/* Card Footer */}
                      <div className="mt-6 flex items-center justify-between gap-3 border-t border-gray-100 pt-5">
                        <span className="max-w-[60%] truncate rounded-full border border-blue-100 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-600">
                          {formatStyle(trip.travelStyle)}
                        </span>

                        <Link
                          to={`/trips/${trip.id}`}
                          className="inline-flex shrink-0 items-center gap-1.5 text-sm font-semibold text-blue-500 transition group-hover:gap-2.5 group-hover:text-blue-600"
                        >
                          Open trip
                          <ArrowRight size={16} />
                        </Link>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>

          {/* Bottom CTA */}
          {!loading && trips.length > 0 && (
            <section className="mt-14 overflow-hidden rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 px-6 py-8 shadow-lg shadow-blue-100 sm:px-10">
              <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
                <div>
                  <div className="flex items-center gap-2 text-sm font-medium text-blue-100">
                    <Sparkles size={16} />
                    Ready for another adventure?
                  </div>

                  <h3 className="mt-2 text-xl font-bold text-white sm:text-2xl">
                    Start planning your next journey.
                  </h3>

                  <p className="mt-2 text-sm leading-6 text-blue-100">
                    Create another trip and explore new destinations.
                  </p>
                </div>

                <Link
                  to="/trips/new"
                  className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-white px-6 py-3.5 font-semibold text-blue-600 shadow-sm transition hover:-translate-y-0.5 hover:bg-blue-50"
                >
                  <Plus size={18} />
                  Create new trip
                </Link>
              </div>
            </section>
          )}
        </div>
      </main>
    </AppLayout>
  );
}