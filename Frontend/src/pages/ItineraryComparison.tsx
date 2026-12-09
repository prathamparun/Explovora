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
  Trophy,
  Navigation,
  Timer,
  Car,
  RefreshCw,
  X,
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
    subtitle: "The best of both worlds",
    icon: Route,
    badge: "Recommended balance",
  },
  RELAXED: {
    title: "Relaxed",
    description:
      "Fewer destinations with a more comfortable schedule.",
    subtitle: "Take your time and explore",
    icon: Clock,
    badge: "Comfort focused",
  },
  MAXIMUM_COVERAGE: {
    title: "Maximum Coverage",
    description:
      "Prioritizes visiting as many destinations as possible.",
    subtitle: "See more in less time",
    icon: Navigation,
    badge: "More destinations",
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

  // Loading State
  if (loading) {
    return (
      <AppLayout>
        <main className="flex min-h-[75vh] flex-col items-center justify-center bg-gradient-to-br from-blue-50/60 via-white to-indigo-50/40">
          <div className="h-11 w-11 animate-spin rounded-full border-4 border-blue-100 border-t-blue-500" />

          <p className="mt-5 text-sm font-medium text-gray-500">
            Preparing your itineraries...
          </p>
        </main>
      </AppLayout>
    );
  }

  // Error State
  if (error && itineraries.length === 0) {
    return (
      <AppLayout>
        <main className="flex min-h-[75vh] items-center justify-center bg-gradient-to-br from-blue-50/60 via-white to-indigo-50/40 px-6">
          <div className="w-full max-w-lg rounded-2xl border border-gray-100 bg-white p-8 text-center shadow-sm">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-red-50 text-red-500">
              <AlertCircle size={29} />
            </div>

            <h1 className="mt-5 text-xl font-bold text-gray-900">
              Unable to load itineraries
            </h1>

            <p className="mt-2 text-sm leading-6 text-gray-500">
              {error}
            </p>

            <button
              onClick={() => navigate(`/trips/${tripId}`)}
              className="mt-6 inline-flex items-center gap-2 rounded-xl bg-blue-500 px-6 py-3 font-semibold text-white transition hover:bg-blue-600"
            >
              <ArrowLeft size={17} />
              Return to trip
            </button>
          </div>
        </main>
      </AppLayout>
    );
  }

  // Empty State
  if (itineraries.length === 0) {
    return (
      <AppLayout>
        <main className="flex min-h-[75vh] items-center justify-center bg-gradient-to-br from-blue-50/60 via-white to-indigo-50/40 px-6">
          <div className="w-full max-w-lg rounded-2xl border border-gray-100 bg-white p-8 text-center shadow-sm">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-50 text-amber-500">
              <AlertCircle size={29} />
            </div>

            <h1 className="mt-5 text-xl font-bold text-gray-900">
              No itineraries available
            </h1>

            <p className="mt-2 text-sm leading-6 text-gray-500">
              Generate itineraries from your trip workspace to view
              and compare your travel plans.
            </p>

            <button
              onClick={() => navigate(`/trips/${tripId}`)}
              className="mt-6 inline-flex items-center gap-2 rounded-xl bg-blue-500 px-6 py-3 font-semibold text-white transition hover:bg-blue-600"
            >
              <ArrowLeft size={17} />
              Return to trip
            </button>
          </div>
        </main>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <main className="min-h-screen bg-gradient-to-br from-blue-50/60 via-white to-indigo-50/40">
        <div className="mx-auto max-w-7xl px-6 py-10 lg:px-8">

          {/* Back Navigation */}
          <button
            onClick={() => navigate(`/trips/${tripId}`)}
            className="mb-7 inline-flex items-center gap-2 text-sm font-semibold text-gray-500 transition hover:text-blue-600"
          >
            <ArrowLeft size={17} />
            Back to trip
          </button>

          {/* Page Header */}
          <section className="overflow-hidden rounded-3xl bg-gradient-to-r from-blue-500 to-indigo-600 shadow-xl shadow-blue-100/60">
            <div className="relative px-7 py-10 sm:px-10 sm:py-12">
              <div className="pointer-events-none absolute -right-20 -top-28 h-72 w-72 rounded-full bg-white/10 blur-2xl" />

              <div className="relative max-w-3xl">
                <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/15 px-4 py-2 text-sm font-medium text-blue-50 backdrop-blur">
                  <Sparkles size={16} />
                  YOUR TRAVEL PLAN
                </div>

                <h1 className="mt-5 text-3xl font-bold tracking-tight text-white sm:text-4xl">
                  Compare your itineraries
                </h1>

                <p className="mt-3 max-w-2xl text-sm leading-7 text-blue-100 sm:text-base">
                  Explore three different approaches to your journey.
                  Compare schedules, destinations and travel time to
                  choose the itinerary that works best for you.
                </p>

                <div className="mt-6 flex flex-wrap gap-3">
                  {["Balanced", "Relaxed", "Maximum Coverage"].map(
                    (style) => (
                      <span
                        key={style}
                        className="rounded-full border border-white/20 bg-white/10 px-4 py-2 text-xs font-semibold text-white"
                      >
                        {style}
                      </span>
                    ),
                  )}
                </div>
              </div>
            </div>
          </section>

          {/* Success Message */}
          {success && (
            <div className="mt-6 flex items-center gap-3 rounded-xl border border-green-100 bg-green-50 p-4 text-sm font-medium text-green-700">
              <CheckCircle2 size={19} className="shrink-0" />
              {success}
            </div>
          )}

          {/* Error Message */}
          {error && (
            <div className="mt-6 flex items-start gap-3 rounded-xl border border-red-100 bg-red-50 p-4 text-sm text-red-600">
              <AlertCircle size={19} className="mt-0.5 shrink-0" />
              {error}
            </div>
          )}

          {/* Strategy Failures */}
          {failures.length > 0 && (
            <section className="mt-6 rounded-2xl border border-amber-200 bg-amber-50 p-6">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-100 text-amber-600">
                  <AlertCircle size={21} />
                </div>

                <div>
                  <h2 className="font-bold text-amber-900">
                    Some strategies could not be generated
                  </h2>

                  <p className="mt-1 text-xs text-amber-700">
                    The following strategies could not produce a feasible itinerary.
                  </p>
                </div>
              </div>

              <div className="mt-4 space-y-3">
                {failures.map((failure) => (
                  <div
                    key={failure.strategy}
                    className="rounded-xl border border-amber-200/70 bg-white/60 p-4"
                  >
                    <p className="text-sm font-semibold text-amber-900">
                      {failure.strategy}
                    </p>

                    <p className="mt-1 text-sm leading-6 text-amber-800">
                      {failure.reason}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Comparison Section */}
          <section className="mt-12">
            <div className="mb-7">
              <span className="text-sm font-bold uppercase tracking-widest text-blue-500">
                Choose your travel style
              </span>

              <h2 className="mt-2 text-2xl font-bold tracking-tight text-gray-900">
                Compare travel strategies
              </h2>

              <p className="mt-2 text-sm text-gray-500">
                Each strategy offers a different approach to organizing your trip.
              </p>
            </div>

            <div className="grid gap-6 lg:grid-cols-3">
              {itineraries.map((itinerary) => {
                const details = strategyDetails[itinerary.strategy];
                const StrategyIcon = details.icon;
                const isSelected = selectedId === itinerary.id;
                const isSelecting = selectingId === itinerary.id;

                const totalStops = itinerary.days.reduce(
                  (total, day) => total + day.stops.length,
                  0,
                );

                return (
                  <article
                    key={itinerary.id}
                    className={`group relative overflow-hidden rounded-2xl border bg-white shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-xl ${
                      isSelected
                        ? "border-blue-400 shadow-lg shadow-blue-100/60"
                        : "border-gray-100 hover:border-blue-200"
                    }`}
                  >
                    {/* Selected Badge */}
                    {isSelected && (
                      <div className="absolute right-0 top-0 rounded-bl-xl bg-gradient-to-r from-blue-500 to-indigo-600 px-4 py-2 text-xs font-bold text-white">
                        <span className="flex items-center gap-1.5">
                          <CheckCircle2 size={14} />
                          SELECTED
                        </span>
                      </div>
                    )}

                    {/* Card Header */}
                    <div className="bg-gradient-to-br from-blue-50 to-indigo-50/70 p-6">
                      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-blue-500 shadow-sm">
                        <StrategyIcon size={26} />
                      </div>

                      <p className="mt-5 text-xs font-bold uppercase tracking-wider text-blue-500">
                        {details.badge}
                      </p>

                      <h3 className="mt-2 text-2xl font-bold text-gray-900">
                        {details.title}
                      </h3>

                      <p className="mt-2 min-h-12 text-sm leading-6 text-gray-500">
                        {details.description}
                      </p>
                    </div>

                    {/* Card Body */}
                    <div className="p-6">
                      <div className="grid grid-cols-2 gap-3">
                        <div className="rounded-xl border border-gray-100 bg-gray-50 p-4">
                          <div className="flex items-center gap-2 text-blue-500">
                            <MapPin size={18} />
                          </div>

                          <p className="mt-3 text-2xl font-bold text-gray-900">
                            {totalStops}
                          </p>

                          <p className="mt-1 text-xs text-gray-500">
                            Total stops
                          </p>
                        </div>

                        <div className="rounded-xl border border-gray-100 bg-gray-50 p-4">
                          <div className="flex items-center gap-2 text-indigo-500">
                            <CalendarDays size={18} />
                          </div>

                          <p className="mt-3 text-2xl font-bold text-gray-900">
                            {itinerary.days.length}
                          </p>

                          <p className="mt-1 text-xs text-gray-500">
                            Travel days
                          </p>
                        </div>
                      </div>

                      {/* AI Summary */}
                      {itinerary.aiContent?.summary && (
                        <div className="mt-6 rounded-xl border border-blue-100 bg-blue-50/60 p-4">
                          <div className="flex items-center gap-2 text-sm font-bold text-blue-700">
                            <Sparkles size={17} />
                            AI Overview
                          </div>

                          <p className="mt-3 text-sm leading-6 text-gray-600">
                            {itinerary.aiContent.summary}
                          </p>
                        </div>
                      )}

                      {/* Select Button */}
                      <button
                        disabled={selectingId !== null || isSelected}
                        onClick={() =>
                          handleSelectItinerary(itinerary.id)
                        }
                        className={`mt-6 flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3.5 text-sm font-bold transition ${
                          isSelected
                            ? "cursor-default bg-green-50 text-green-700"
                            : "bg-gradient-to-r from-blue-500 to-indigo-600 text-white shadow-md shadow-blue-100 hover:-translate-y-0.5 hover:from-blue-600 hover:to-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
                        }`}
                      >
                        {isSelected ? (
                          <>
                            <CheckCircle2 size={18} />
                            Selected itinerary
                          </>
                        ) : isSelecting ? (
                          <>
                            <RefreshCw size={17} className="animate-spin" />
                            Selecting...
                          </>
                        ) : (
                          <>
                            Select this itinerary
                            <ArrowLeft
                              size={17}
                              className="rotate-180"
                            />
                          </>
                        )}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>

          {/* Daily Schedules */}
          <section className="mt-16">
            <div className="mb-8">
              <span className="text-sm font-bold uppercase tracking-widest text-blue-500">
                Detailed breakdown
              </span>

              <h2 className="mt-2 text-2xl font-bold tracking-tight text-gray-900">
                Daily schedules
              </h2>

              <p className="mt-2 text-sm text-gray-500">
                Review the stops, timings and travel details for each strategy.
              </p>
            </div>

            <div className="space-y-14">
              {itineraries.map((itinerary) => {
                const details = strategyDetails[itinerary.strategy];
                const isSelected = selectedId === itinerary.id;

                const totalStops = itinerary.days.reduce(
                  (total, day) => total + day.stops.length,
                  0,
                );

                return (
                  <section key={itinerary.id}>
                    {/* Strategy Heading */}
                    <div className="mb-6 flex flex-col justify-between gap-4 rounded-2xl border border-gray-100 bg-white p-5 shadow-sm sm:flex-row sm:items-center">
                      <div className="flex items-center gap-4">
                        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-blue-500">
                          <Route size={23} />
                        </div>

                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-lg font-bold text-gray-900">
                              {details.title}
                            </h3>

                            {isSelected && (
                              <span className="rounded-full bg-green-50 px-3 py-1 text-xs font-semibold text-green-700">
                                Selected
                              </span>
                            )}
                          </div>

                          <p className="mt-1 text-sm text-gray-500">
                            {itinerary.days.length} travel days · {totalStops} destinations
                          </p>
                        </div>
                      </div>

                      <span className="w-fit rounded-full bg-blue-50 px-4 py-2 text-xs font-semibold text-blue-600">
                        {details.badge}
                      </span>
                    </div>

                    {/* Day Cards */}
                    <div className="space-y-6">
                      {itinerary.days.map((day, index) => {
                        const aiDay = itinerary.aiContent?.days?.find(
                          (item) =>
                            item.date.slice(0, 10) ===
                            String(day.date).slice(0, 10),
                        );

                        return (
                          <article
                            key={day.id}
                            className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm"
                          >
                            {/* Day Header */}
                            <div className="border-b border-gray-100 bg-gradient-to-r from-blue-50 to-indigo-50/50 px-6 py-5">
                              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                                <div className="flex items-center gap-4">
                                  <div className="flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 text-white shadow-sm">
                                    <span className="text-[9px] font-semibold">
                                      DAY
                                    </span>

                                    <span className="text-lg font-bold leading-none">
                                      {index + 1}
                                    </span>
                                  </div>

                                  <div>
                                    <h4 className="font-bold text-gray-900">
                                      {formatDate(String(day.date))}
                                    </h4>

                                    <p className="mt-1 text-xs text-gray-500">
                                      {day.stops.length} scheduled destinations
                                    </p>
                                  </div>
                                </div>

                                <div className="flex items-center gap-2 rounded-xl border border-white bg-white/80 px-4 py-3 text-sm font-semibold text-gray-700">
                                  <Clock size={17} className="text-blue-500" />
                                  {day.startTime} – {day.endTime}
                                </div>
                              </div>

                              {aiDay?.description && (
                                <div className="mt-5 flex items-start gap-3 rounded-xl border border-blue-100/70 bg-white/70 p-4">
                                  <Sparkles
                                    size={17}
                                    className="mt-0.5 shrink-0 text-blue-500"
                                  />

                                  <p className="text-sm leading-6 text-gray-600">
                                    {aiDay.description}
                                  </p>
                                </div>
                              )}
                            </div>

                            {/* Stops */}
                            <div className="p-5 sm:p-6">
                              {day.stops.length === 0 ? (
                                <p className="py-6 text-center text-sm text-gray-500">
                                  No destinations scheduled for this day.
                                </p>
                              ) : (
                                <div className="space-y-0">
                                  {day.stops.map((stop, stopIndex) => {
                                    const aiStop = aiDay?.stops?.find(
                                      (item) =>
                                        item.destinationId === stop.destinationId,
                                    );

                                    const isLast =
                                      stopIndex === day.stops.length - 1;

                                    return (
                                      <div
                                        key={stop.id}
                                        className="relative flex gap-4 sm:gap-5"
                                      >
                                        {/* Timeline */}
                                        <div className="flex flex-col items-center">
                                          <div className="z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-sm font-bold text-blue-600 ring-4 ring-white">
                                            {stop.sequence}
                                          </div>

                                          {!isLast && (
                                            <div className="min-h-full w-px bg-gradient-to-b from-blue-200 to-indigo-100" />
                                          )}
                                        </div>

                                        {/* Stop Details */}
                                        <div className="min-w-0 flex-1 pb-8">
                                          <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-start">
                                            <div className="min-w-0">
                                              <h5 className="text-base font-bold text-gray-900">
                                                {stop.destination.name}
                                              </h5>

                                              <p className="mt-1 text-sm leading-6 text-gray-500">
                                                {stop.destination.address}
                                              </p>
                                            </div>

                                            <span className="w-fit shrink-0 rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-600">
                                              Stop {stop.sequence}
                                            </span>
                                          </div>

                                          {aiStop?.description && (
                                            <div className="mt-4 rounded-xl bg-gray-50 p-4">
                                              <div className="mb-2 flex items-center gap-2 text-xs font-bold text-gray-600">
                                                <Sparkles
                                                  size={15}
                                                  className="text-blue-500"
                                                />
                                                Visit overview
                                              </div>

                                              <p className="text-sm leading-6 text-gray-600">
                                                {aiStop.description}
                                              </p>
                                            </div>
                                          )}

                                          {/* Timing Information */}
                                          <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
                                            <div className="rounded-xl border border-gray-100 bg-gray-50 p-3">
                                              <div className="flex items-center gap-2 text-xs text-gray-400">
                                                <Clock size={14} />
                                                Arrival
                                              </div>

                                              <p className="mt-2 text-sm font-bold text-gray-800">
                                                {stop.arrivalTime}
                                              </p>
                                            </div>

                                            <div className="rounded-xl border border-gray-100 bg-gray-50 p-3">
                                              <div className="flex items-center gap-2 text-xs text-gray-400">
                                                <Navigation size={14} />
                                                Visit starts
                                              </div>

                                              <p className="mt-2 text-sm font-bold text-gray-800">
                                                {stop.visitStartTime ?? "N/A"}
                                              </p>
                                            </div>

                                            <div className="rounded-xl border border-gray-100 bg-gray-50 p-3">
                                              <div className="flex items-center gap-2 text-xs text-gray-400">
                                                <Timer size={14} />
                                                Visit duration
                                              </div>

                                              <p className="mt-2 text-sm font-bold text-gray-800">
                                                {formatDuration(
                                                  stop.visitDurationMinutes,
                                                )}
                                              </p>
                                            </div>

                                            <div className="rounded-xl border border-gray-100 bg-gray-50 p-3">
                                              <div className="flex items-center gap-2 text-xs text-gray-400">
                                                <CheckCircle2 size={14} />
                                                Departure
                                              </div>

                                              <p className="mt-2 text-sm font-bold text-gray-800">
                                                {stop.departureTime}
                                              </p>
                                            </div>
                                          </div>

                                          {/* Travel Information */}
                                          {(stop.waitingDurationMinutes > 0 ||
                                            stop.travelDurationFromPrevious != null) && (
                                            <div className="mt-4 flex flex-wrap gap-3">
                                              {stop.waitingDurationMinutes > 0 && (
                                                <span className="inline-flex items-center gap-2 rounded-lg bg-amber-50 px-3 py-2 text-xs font-medium text-amber-700">
                                                  <Clock size={14} />
                                                  Waiting:{" "}
                                                  {formatDuration(
                                                    stop.waitingDurationMinutes,
                                                  )}
                                                </span>
                                              )}

                                              {stop.travelDurationFromPrevious != null && (
                                                <span className="inline-flex items-center gap-2 rounded-lg bg-indigo-50 px-3 py-2 text-xs font-medium text-indigo-700">
                                                  <Car size={14} />
                                                  Travel:{" "}
                                                  {formatDuration(
                                                    stop.travelDurationFromPrevious,
                                                  )}
                                                </span>
                                              )}

                                              {stop.travelDistanceFromPrevious != null && (
                                                <span className="inline-flex items-center gap-2 rounded-lg bg-blue-50 px-3 py-2 text-xs font-medium text-blue-700">
                                                  <Route size={14} />
                                                  Distance:{" "}
                                                  {formatDistance(
                                                    stop.travelDistanceFromPrevious,
                                                  )}
                                                </span>
                                              )}
                                            </div>
                                          )}
                                        </div>
                                      </div>
                                    );
                                  })}
                                </div>
                              )}
                            </div>
                          </article>
                        );
                      })}
                    </div>
                  </section>
                );
              })}
            </div>
          </section>

          {/* Bottom CTA */}
          <section className="mt-16 overflow-hidden rounded-3xl bg-gradient-to-r from-blue-600 to-indigo-600 px-7 py-9 shadow-xl shadow-blue-100/60 sm:px-10">
            <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
              <div>
                <div className="flex items-center gap-2 text-sm font-medium text-blue-100">
                  <Trophy size={17} />
                  YOUR JOURNEY, YOUR CHOICE
                </div>

                <h2 className="mt-3 text-2xl font-bold text-white">
                  Ready to explore?
                </h2>

                <p className="mt-2 text-sm leading-6 text-blue-100">
                  Select the itinerary that best matches your travel style.
                </p>
              </div>

              <button
                onClick={() => navigate(`/trips/${tripId}`)}
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-white px-6 py-3.5 font-semibold text-blue-600 shadow-sm transition hover:-translate-y-0.5 hover:bg-blue-50"
              >
                <ArrowLeft size={17} />
                Back to trip
              </button>
            </div>
          </section>
        </div>
      </main>
    </AppLayout>
  );
}