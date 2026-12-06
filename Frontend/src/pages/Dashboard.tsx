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

  return Math.round(
    (last.getTime() - first.getTime()) / (1000 * 60 * 60 * 24),
  ) + 1;
}

function formatStyle(style: string | null) {
  if (!style) return "Not selected";

  return style
    .split("_")
    .map((word) => word.charAt(0) + word.slice(1).toLowerCase())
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

    try {
      await deleteTrip(tripId);
      setTrips((current) => current.filter((trip) => trip.id !== tripId));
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
      <main className="mx-auto max-w-7xl px-6 py-12">
        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
          <div>
            <p className="text-sm font-semibold text-blue-500">
              YOUR TRAVEL SPACE
            </p>

            <h1 className="mt-2 text-3xl font-bold tracking-tight text-gray-900">
              Your trips
            </h1>

            <p className="mt-2 text-gray-500">
              Manage your journeys and plan your next adventure.
            </p>
          </div>

          <Link
            to="/trips/new"
            className="flex items-center justify-center gap-2 rounded-lg bg-blue-400 px-5 py-3 font-semibold text-white transition hover:bg-blue-500"
          >
            <Plus size={19} />
            Create new trip
          </Link>
        </div>

        <div className="mt-10 grid gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-gray-200 p-5">
            <p className="text-sm text-gray-500">Total trips</p>
            <p className="mt-2 text-3xl font-bold text-gray-900">
              {loading ? "—" : trips.length}
            </p>
          </div>

          <div className="rounded-xl border border-gray-200 p-5">
            <p className="text-sm text-gray-500">Travel styles</p>
            <p className="mt-2 text-3xl font-bold text-gray-900">
              3
            </p>
            <p className="mt-1 text-xs text-gray-400">
              Relaxed, Balanced, Maximum Coverage
            </p>
          </div>

          <div className="rounded-xl border border-gray-200 p-5">
            <p className="text-sm text-gray-500">Planning platform</p>
            <p className="mt-2 text-xl font-bold text-gray-900">
              AI-powered
            </p>
            <p className="mt-1 text-xs text-gray-400">
              Optimized travel itineraries
            </p>
          </div>
        </div>

        <div className="mt-12">
          <div className="mb-6 flex items-center justify-between">
            <h2 className="text-xl font-semibold text-gray-900">
              All journeys
            </h2>

            <span className="text-sm text-gray-500">
              {trips.length} {trips.length === 1 ? "trip" : "trips"}
            </span>
          </div>

          {error && (
            <div className="mb-5 rounded-lg bg-red-50 p-4 text-sm text-red-600">
              {error}
              <button
                onClick={loadTrips}
                className="ml-3 font-semibold underline"
              >
                Retry
              </button>
            </div>
          )}

          {loading ? (
            <div className="flex justify-center py-20">
              <div className="h-8 w-8 animate-spin rounded-full border-4 border-blue-200 border-t-blue-500" />
            </div>
          ) : trips.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-gray-300 px-6 py-20 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-blue-50 text-blue-500">
                <MapPin size={26} />
              </div>

              <h3 className="mt-5 text-xl font-semibold text-gray-900">
                No trips yet
              </h3>

              <p className="mx-auto mt-2 max-w-md text-gray-500">
                Create your first trip and let Explovora help you build an
                optimized travel itinerary.
              </p>

              <Link
                to="/trips/new"
                className="mt-6 inline-flex items-center gap-2 rounded-lg bg-blue-400 px-6 py-3 font-semibold text-white hover:bg-blue-500"
              >
                <Plus size={18} />
                Create your first trip
              </Link>
            </div>
          ) : (
            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {trips.map((trip) => (
                <div
                  key={trip.id}
                  className="group rounded-xl border border-gray-200 bg-white p-6 transition hover:border-blue-200 hover:shadow-md"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-blue-50 text-blue-500">
                      <MapPin size={22} />
                    </div>

                    <button
                      onClick={() => handleDelete(trip.id)}
                      disabled={deletingId === trip.id}
                      aria-label={`Delete ${trip.name}`}
                      className="rounded-lg p-2 text-gray-400 transition hover:bg-red-50 hover:text-red-500 disabled:opacity-50"
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>

                  <h3 className="mt-5 truncate text-lg font-semibold text-gray-900">
                    {trip.name}
                  </h3>

                  <div className="mt-4 space-y-3 text-sm text-gray-500">
                    <div className="flex items-center gap-2">
                      <CalendarDays size={16} />
                      {formatDate(trip.startDate)} – {formatDate(trip.endDate)}
                    </div>

                    <div className="flex items-center gap-2">
                      <Clock size={16} />
                      {getDuration(trip.startDate, trip.endDate)} days
                    </div>

                    <div className="flex items-center gap-2">
                      <Users size={16} />
                      {trip.groupSize}{" "}
                      {trip.groupSize === 1 ? "traveller" : "travellers"}
                    </div>
                  </div>

                  <div className="mt-5 flex items-center justify-between border-t border-gray-100 pt-4">
                    <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-blue-600">
                      {formatStyle(trip.travelStyle)}
                    </span>

                    <Link
                      to={`/trips/${trip.id}`}
                      className="flex items-center gap-1 text-sm font-semibold text-blue-500 hover:text-blue-600"
                    >
                      Open trip
                      <ArrowRight size={16} />
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>
    </AppLayout>
  );
}