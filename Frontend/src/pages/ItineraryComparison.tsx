import { useEffect, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  CalendarDays,
  Clock,
  MapPin,
  CheckCircle2,
  Route,
  Sparkles,
  AlertCircle,
} from "lucide-react";
import AppLayout from "../components/AppLayout";
import { apiRequest } from "../api/api";
import type { Itinerary } from "../types/itinerary";

interface LocationState {
  itineraries?: Itinerary[];
  failures?: {
    strategy: string;
    reason: string;
  }[];
}

interface TripItinerariesResponse {
  success: boolean;
  data: {
    itineraries: Itinerary[];
  };
}

const strategyDetails = {
  BALANCED: {
    title: "Balanced",
    description:
      "A balance between sightseeing, travel time and relaxation.",
  },
  RELAXED: {
    title: "Relaxed",
    description:
      "Fewer destinations with a more comfortable schedule.",
  },
  MAXIMUM_COVERAGE: {
    title: "Maximum Coverage",
    description:
      "Prioritizes visiting as many destinations as possible.",
  },
};

function formatDuration(minutes: number | null | undefined) {
  if (minutes == null) return "N/A";

  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;

  if (hours === 0) return `${remainingMinutes} min`;

  return remainingMinutes
    ? `${hours} hr ${remainingMinutes} min`
    : `${hours} hr`;
}

function formatDistance(meters: number | null | undefined) {
  if (meters == null) return "N/A";

  return meters >= 1000
    ? `${(meters / 1000).toFixed(1)} km`
    : `${Math.round(meters)} m`;
}

function formatDate(date: string) {
  return new Date(date).toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

export default function ItineraryComparison() {
  const { tripId } = useParams<{ tripId: string }>();
  const location = useLocation();
  const navigate = useNavigate();

  const state = location.state as LocationState | null;

  const [itineraries, setItineraries] = useState<Itinerary[]>(
    state?.itineraries ?? [],
  );

  const [failures] = useState(state?.failures ?? []);

  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selectingId, setSelectingId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    if (!tripId) {
      setError("Invalid trip ID.");
      setLoading(false);
      return;
    }

    let cancelled = false;

    async function loadItineraries() {
      setLoading(true);
      setError("");

      try {
        const response = await apiRequest<TripItinerariesResponse>(
          `/trips/${tripId}/itineraries`,
          {},
          true,
        );

        if (cancelled) return;

        setItineraries(response.data.itineraries);

        const selected = response.data.itineraries.find(
          (item) => item.status === "SELECTED",
        );

        setSelectedId(selected?.id ?? null);
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load itineraries.",
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadItineraries();

    return () => {
      cancelled = true;
    };
  }, [tripId]);

  async function handleSelectItinerary(itineraryId: string) {
    setSelectingId(itineraryId);
    setError("");
    setSuccess("");

    try {
      await apiRequest(
        `/itineraries/${itineraryId}/select`,
        { method: "POST" },
        true,
      );

      setSelectedId(itineraryId);

      setItineraries((current) =>
        current.map((item) => ({
          ...item,
          status:
            item.id === itineraryId ? "SELECTED" : "DRAFT",
        })),
      );

      setSuccess("Your itinerary has been selected successfully.");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to select this itinerary.",
      );
    } finally {
      setSelectingId(null);
    }
  }

  if (loading) {
    return (
      <AppLayout>
        <div className="flex min-h-[70vh] items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-blue-200 border-t-blue-500" />
        </div>
      </AppLayout>
    );
  }

  if (error && itineraries.length === 0) {
    return (
      <AppLayout>
        <main className="mx-auto max-w-7xl px-6 py-16">
          <div className="rounded-2xl border border-gray-200 p-10 text-center">
            <AlertCircle
              size={36}
              className="mx-auto text-red-500"
            />

            <h1 className="mt-4 text-xl font-bold text-gray-900">
              Unable to load itineraries
            </h1>

            <p className="mt-2 text-sm text-gray-500">
              {error}
            </p>

            <button
              onClick={() => navigate(`/trips/${tripId}`)}
              className="mt-6 rounded-lg bg-blue-500 px-5 py-3 font-semibold text-white hover:bg-blue-600"
            >
              Return to trip
            </button>
          </div>
        </main>
      </AppLayout>
    );
  }

  if (itineraries.length === 0) {
    return (
      <AppLayout>
        <main className="mx-auto max-w-7xl px-6 py-16">
          <div className="rounded-2xl border border-gray-200 p-10 text-center">
            <AlertCircle
              size={36}
              className="mx-auto text-amber-500"
            />

            <h1 className="mt-4 text-xl font-bold text-gray-900">
              No itineraries available
            </h1>

            <p className="mt-2 text-sm text-gray-500">
              Generate itineraries from your trip workspace to view them here.
            </p>

            <button
              onClick={() => navigate(`/trips/${tripId}`)}
              className="mt-6 rounded-lg bg-blue-500 px-5 py-3 font-semibold text-white hover:bg-blue-600"
            >
              Return to trip
            </button>
          </div>
        </main>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <main className="mx-auto max-w-7xl px-6 py-10">
        <button
          onClick={() => navigate(`/trips/${tripId}`)}
          className="mb-7 flex items-center gap-2 text-sm font-medium text-gray-500 hover:text-blue-500"
        >
          <ArrowLeft size={17} />
          Back to trip
        </button>

        <div className="border-b border-gray-200 pb-8">
          <p className="text-sm font-semibold text-blue-500">
            YOUR TRAVEL PLAN
          </p>

          <h1 className="mt-2 text-3xl font-bold text-gray-900">
            Compare your itineraries
          </h1>

          <p className="mt-3 text-gray-500">
            Explore different approaches to your journey and select
            the one that suits you best.
          </p>
        </div>

        {success && (
          <div className="mt-6 rounded-lg bg-green-50 p-4 text-sm text-green-700">
            {success}
          </div>
        )}

        {error && (
          <div className="mt-6 rounded-lg bg-red-50 p-4 text-sm text-red-600">
            {error}
          </div>
        )}

        {failures.length > 0 && (
          <div className="mt-6 rounded-xl border border-amber-200 bg-amber-50 p-5">
            <h2 className="font-semibold text-amber-900">
              Some strategies could not be generated
            </h2>

            {failures.map((failure) => (
              <p
                key={failure.strategy}
                className="mt-2 text-sm text-amber-800"
              >
                <strong>{failure.strategy}:</strong> {failure.reason}
              </p>
            ))}
          </div>
        )}

        <section className="mt-8 grid gap-5 lg:grid-cols-3">
          {itineraries.map((itinerary) => {
            const details = strategyDetails[itinerary.strategy];
            const isSelected = selectedId === itinerary.id;

            const totalStops = itinerary.days.reduce(
              (total, day) => total + day.stops.length,
              0,
            );

            return (
              <div
                key={itinerary.id}
                className={`rounded-2xl border p-6 ${
                  isSelected
                    ? "border-blue-400 bg-blue-50/40"
                    : "border-gray-200 bg-white"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="rounded-full bg-blue-100 px-3 py-1 text-xs font-semibold text-blue-700">
                    {details.title}
                  </span>

                  {isSelected && (
                    <CheckCircle2
                      size={21}
                      className="text-blue-500"
                    />
                  )}
                </div>

                <h2 className="mt-5 text-xl font-bold text-gray-900">
                  {details.title}
                </h2>

                <p className="mt-2 min-h-12 text-sm text-gray-500">
                  {details.description}
                </p>

                <div className="mt-6 grid grid-cols-2 gap-3">
                  <div className="rounded-xl bg-gray-50 p-4">
                    <MapPin size={18} className="text-blue-500" />
                    <p className="mt-2 text-xl font-bold text-gray-900">
                      {totalStops}
                    </p>
                    <p className="text-xs text-gray-500">
                      Total stops
                    </p>
                  </div>

                  <div className="rounded-xl bg-gray-50 p-4">
                    <CalendarDays size={18} className="text-blue-500" />
                    <p className="mt-2 text-xl font-bold text-gray-900">
                      {itinerary.days.length}
                    </p>
                    <p className="text-xs text-gray-500">
                      Travel days
                    </p>
                  </div>
                </div>

                {itinerary.aiContent?.summary && (
                  <div className="mt-5">
                    <div className="flex items-center gap-2 text-sm font-semibold text-gray-800">
                      <Sparkles size={17} className="text-blue-500" />
                      AI Overview
                    </div>

                    <p className="mt-2 text-sm leading-6 text-gray-600">
                      {itinerary.aiContent.summary}
                    </p>
                  </div>
                )}

                <button
                  disabled={selectingId !== null || isSelected}
                  onClick={() => handleSelectItinerary(itinerary.id)}
                  className={`mt-6 w-full rounded-lg px-4 py-3 text-sm font-semibold transition ${
                    isSelected
                      ? "cursor-default bg-green-100 text-green-700"
                      : "bg-blue-500 text-white hover:bg-blue-600 disabled:opacity-50"
                  }`}
                >
                  {isSelected
                    ? "Selected itinerary"
                    : selectingId === itinerary.id
                      ? "Selecting..."
                      : "Select this itinerary"}
                </button>
              </div>
            );
          })}
        </section>

        <section className="mt-12">
          <div className="mb-7">
            <h2 className="text-2xl font-bold text-gray-900">
              Daily schedules
            </h2>

            <p className="mt-2 text-sm text-gray-500">
              Review the destinations and estimated timings for each strategy.
            </p>
          </div>

          <div className="space-y-12">
            {itineraries.map((itinerary) => (
              <div key={itinerary.id}>
                <div className="mb-5 flex items-center gap-3">
                  <div className="rounded-lg bg-blue-100 p-2">
                    <Route size={20} className="text-blue-600" />
                  </div>

                  <div>
                    <h3 className="text-xl font-bold text-gray-900">
                      {strategyDetails[itinerary.strategy].title}
                    </h3>

                    <p className="text-sm text-gray-500">
                      {itinerary.days.length} days ·{" "}
                      {itinerary.days.reduce(
                        (total, day) => total + day.stops.length,
                        0,
                      )}{" "}
                      destinations
                    </p>
                  </div>
                </div>

                <div className="space-y-5">
                  {itinerary.days.map((day, index) => {
                    const aiDay = itinerary.aiContent?.days?.find(
                      (item) =>
                        item.date.slice(0, 10) ===
                        String(day.date).slice(0, 10),
                    );

                    return (
                      <div
                        key={day.id}
                        className="overflow-hidden rounded-xl border border-gray-200"
                      >
                        <div className="border-b border-gray-100 bg-gray-50 px-5 py-4">
                          <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                            <div>
                              <p className="text-xs font-semibold text-blue-500">
                                DAY {index + 1}
                              </p>

                              <h4 className="mt-1 font-semibold text-gray-900">
                                {formatDate(String(day.date))}
                              </h4>
                            </div>

                            <p className="flex items-center gap-2 text-sm text-gray-500">
                              <Clock size={16} />
                              {day.startTime} – {day.endTime}
                            </p>
                          </div>

                          {aiDay?.description && (
                            <p className="mt-3 text-sm leading-6 text-gray-600">
                              {aiDay.description}
                            </p>
                          )}
                        </div>

                        <div className="divide-y divide-gray-100">
                          {day.stops.map((stop) => {
                            const aiStop = aiDay?.stops?.find(
                              (item) =>
                                item.destinationId === stop.destinationId,
                            );

                            return (
                              <div key={stop.id} className="p-5">
                                <div className="flex items-start gap-4">
                                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-50 text-sm font-bold text-blue-600">
                                    {stop.sequence}
                                  </div>

                                  <div className="min-w-0 flex-1">
                                    <h5 className="font-semibold text-gray-900">
                                      {stop.destination.name}
                                    </h5>

                                    <p className="mt-1 text-sm text-gray-500">
                                      {stop.destination.address}
                                    </p>

                                    {aiStop?.description && (
                                      <p className="mt-2 text-sm leading-6 text-gray-600">
                                        {aiStop.description}
                                      </p>
                                    )}

                                    <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                                      <div>
                                        <p className="text-xs text-gray-400">
                                          Arrival
                                        </p>
                                        <p className="mt-1 text-sm font-semibold text-gray-800">
                                          {stop.arrivalTime}
                                        </p>
                                      </div>

                                      <div>
                                        <p className="text-xs text-gray-400">
                                          Visit starts
                                        </p>
                                        <p className="mt-1 text-sm font-semibold text-gray-800">
                                          {stop.visitStartTime ?? "N/A"}
                                        </p>
                                      </div>

                                      <div>
                                        <p className="text-xs text-gray-400">
                                          Visit duration
                                        </p>
                                        <p className="mt-1 text-sm font-semibold text-gray-800">
                                          {formatDuration(stop.visitDurationMinutes)}
                                        </p>
                                      </div>

                                      <div>
                                        <p className="text-xs text-gray-400">
                                          Departure
                                        </p>
                                        <p className="mt-1 text-sm font-semibold text-gray-800">
                                          {stop.departureTime}
                                        </p>
                                      </div>
                                    </div>

                                    {stop.waitingDurationMinutes > 0 && (
                                      <p className="mt-3 text-xs text-amber-600">
                                        Waiting time:{" "}
                                        {formatDuration(stop.waitingDurationMinutes)}
                                      </p>
                                    )}

                                    {stop.travelDurationFromPrevious != null && (
                                      <div className="mt-3 flex flex-wrap gap-4 text-xs text-gray-500">
                                        <span className="flex items-center gap-1">
                                          <Clock size={14} />
                                          Travel:{" "}
                                          {formatDuration(stop.travelDurationFromPrevious)}
                                        </span>

                                        <span className="flex items-center gap-1">
                                          <Route size={14} />
                                          Distance:{" "}
                                          {formatDistance(stop.travelDistanceFromPrevious)}
                                        </span>
                                      </div>
                                    )}
                                  </div>
                                </div>
                              </div>
                            );
                          })}

                          {day.stops.length === 0 && (
                            <p className="p-5 text-sm text-gray-500">
                              No destinations scheduled for this day.
                            </p>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </section>
      </main>
    </AppLayout>
  );
}