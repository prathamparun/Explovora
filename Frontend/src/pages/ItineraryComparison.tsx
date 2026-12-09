import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  CalendarDays,
  Clock,
  MapPin,
  CheckCircle2,
  Route,
  Sparkles,
  AlertCircle,
  Star,
  Scale,
  Loader2,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import AppLayout from "../components/AppLayout";
import { apiRequest } from "../api/api";
import type {
  Itinerary,
  OptimizationStrategy,
} from "../types/itinerary";

const strategyDetails: Record<
  OptimizationStrategy,
  {
    title: string;
    subtitle: string;
    description: string;
  }
> = {
  BALANCED: {
    title: "Balanced",
    subtitle: "A balance of exploration and comfort",
    description:
      "Combines destination coverage with reasonable travel and activity time.",
  },
  RELAXED: {
    title: "Relaxed",
    subtitle: "More time at each destination",
    description:
      "Prioritizes a comfortable pace with less pressure to cover every destination.",
  },
  MAXIMUM_COVERAGE: {
    title: "Maximum Coverage",
    subtitle: "Explore as much as possible",
    description:
      "Prioritizes visiting more destinations within the available schedule.",
  },
};

function formatTime(value: string | null | undefined): string {
  if (!value) return "Not specified";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return date.toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatDate(value: string): string {
  const date = new Date(`${value}T00:00:00`);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return date.toLocaleDateString([], {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
}

function getStrategyName(strategy: OptimizationStrategy): string {
  return strategyDetails[strategy]?.title ?? strategy;
}

function getItinerariesFromResponse(
  response: unknown,
): Itinerary[] {
  if (Array.isArray(response)) {
    return response as Itinerary[];
  }

  if (!response || typeof response !== "object") {
    return [];
  }

  const result = response as Record<string, unknown>;

  if (Array.isArray(result.itineraries)) {
    return result.itineraries as Itinerary[];
  }

  if (result.data && typeof result.data === "object") {
    const data = result.data as Record<string, unknown>;

    if (Array.isArray(data.itineraries)) {
      return data.itineraries as Itinerary[];
    }
  }

  return [];
}

function deduplicateItineraries(
  items: Itinerary[],
): Itinerary[] {
  const unique = new Map<OptimizationStrategy, Itinerary>();

  for (const item of items) {
    const existing = unique.get(item.strategy);

    if (!existing) {
      unique.set(item.strategy, item);
      continue;
    }

    if (
      item.status === "SELECTED" &&
      existing.status !== "SELECTED"
    ) {
      unique.set(item.strategy, item);
    }
  }

  return Array.from(unique.values());
}

export default function ItineraryComparison() {
  const { tripId } = useParams<{ tripId: string }>();
  const navigate = useNavigate();

  const [itineraries, setItineraries] = useState<Itinerary[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectingId, setSelectingId] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [error, setError] = useState("");

  const uniqueItineraries = useMemo(
    () => deduplicateItineraries(itineraries),
    [itineraries],
  );

  useEffect(() => {
    async function fetchItineraries() {
      if (!tripId) {
        setError("Trip ID is missing.");
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError("");

        const response = await apiRequest<unknown>(
          `/trips/${tripId}/itineraries`,
          {},
          true,
        );

        const fetchedItineraries = deduplicateItineraries(
          getItinerariesFromResponse(response),
        );

        setItineraries(fetchedItineraries);

        const selected = fetchedItineraries.find(
          (itinerary) => itinerary.status === "SELECTED",
        );

        setSelectedId(selected?.id ?? null);

        setExpandedId(
          selected?.id ?? fetchedItineraries[0]?.id ?? null,
        );
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Failed to load itineraries.",
        );
      } finally {
        setLoading(false);
      }
    }

    fetchItineraries();
  }, [tripId]);

  async function handleSelectItinerary(itineraryId: string) {
    try {
      setSelectingId(itineraryId);
      setError("");

      await apiRequest(
        `/itineraries/${itineraryId}/select`,
        {
          method: "POST",
        },
        true,
      );

      setSelectedId(itineraryId);
      setExpandedId(itineraryId);

      setItineraries((previous) =>
        previous.map((itinerary) => ({
          ...itinerary,
          status:
            itinerary.id === itineraryId
              ? "SELECTED"
              : itinerary.status === "SELECTED"
                ? "GENERATED"
                : itinerary.status,
        })),
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to select itinerary.",
      );
    } finally {
      setSelectingId(null);
    }
  }

  if (loading) {
    return (
      <AppLayout>
        <div className="flex min-h-[65vh] flex-col items-center justify-center gap-4">
          <Loader2 className="h-10 w-10 animate-spin text-blue-600" />
          <p className="text-sm font-medium text-gray-600">
            Loading your itineraries...
          </p>
        </div>
      </AppLayout>
    );
  }

  if (error && uniqueItineraries.length === 0) {
    return (
      <AppLayout>
        <div className="mx-auto max-w-3xl px-4 py-16">
          <div className="rounded-2xl border border-red-200 bg-red-50 p-6">
            <div className="flex items-center gap-3 text-red-700">
              <AlertCircle className="h-6 w-6" />
              <h2 className="text-lg font-semibold">
                Unable to load itineraries
              </h2>
            </div>

            <p className="mt-3 text-sm text-red-600">{error}</p>

            <button
              onClick={() => navigate(-1)}
              className="mt-5 rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700"
            >
              Go Back
            </button>
          </div>
        </div>
      </AppLayout>
    );
  }

  if (uniqueItineraries.length === 0) {
    return (
      <AppLayout>
        <div className="mx-auto max-w-3xl px-4 py-16 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-50">
            <Route className="h-8 w-8 text-blue-600" />
          </div>

          <h2 className="mt-5 text-2xl font-bold text-gray-900">
            No itineraries found
          </h2>

          <p className="mt-2 text-gray-500">
            Generate an itinerary from your trip page to see your travel plans here.
          </p>

          <button
            onClick={() => navigate(`/trips/${tripId}`)}
            className="mt-6 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700"
          >
            Back to Trip
          </button>
        </div>
      </AppLayout>
    );
  }

  const selectedItinerary = uniqueItineraries.find(
    (itinerary) => itinerary.id === selectedId,
  );

  return (
    <AppLayout>
      <div className="min-h-screen bg-gray-50">
        <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
          <button
            onClick={() => navigate(`/trips/${tripId}`)}
            className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-gray-500 transition hover:text-blue-600"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Trip
          </button>

          <div className="mb-8">
            <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-blue-100 px-3 py-1.5 text-xs font-semibold text-blue-700">
              <Sparkles className="h-3.5 w-3.5" />
              AI GENERATED ITINERARIES
            </div>

            <h1 className="text-3xl font-bold tracking-tight text-gray-900 sm:text-4xl">
              Your Travel Itineraries
            </h1>

            <p className="mt-2 max-w-2xl text-gray-500">
              Explore your personalized travel strategies, understand their
              tradeoffs and choose the itinerary that suits your trip.
            </p>
          </div>

          {error && (
            <div className="mb-6 flex items-center gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              <AlertCircle className="h-5 w-5 shrink-0" />
              {error}
            </div>
          )}

          {selectedItinerary && (
            <div className="mb-7 flex flex-col justify-between gap-3 rounded-2xl border border-blue-200 bg-blue-50 p-5 sm:flex-row sm:items-center">
              <div>
                <div className="flex items-center gap-2 text-sm font-semibold text-blue-700">
                  <CheckCircle2 className="h-5 w-5" />
                  CURRENTLY SELECTED
                </div>

                <h2 className="mt-2 text-xl font-bold text-gray-900">
                  {getStrategyName(selectedItinerary.strategy)}
                </h2>

                <p className="mt-1 text-sm text-gray-600">
                  Your selected travel strategy is saved.
                </p>
              </div>

              <button
                onClick={() => {
                  setExpandedId(selectedItinerary.id);
                  document
                    .getElementById(`itinerary-${selectedItinerary.id}`)
                    ?.scrollIntoView({ behavior: "smooth" });
                }}
                className="rounded-xl border border-blue-200 bg-white px-4 py-2.5 text-sm font-semibold text-blue-700 transition hover:bg-blue-100"
              >
                View Selected Plan
              </button>
            </div>
          )}

          <div className="mb-6 flex items-center justify-between">
            <div>
              <h2 className="text-xl font-bold text-gray-900">
                Available Strategies
              </h2>
              <p className="mt-1 text-sm text-gray-500">
                {uniqueItineraries.length} unique travel strategies generated.
              </p>
            </div>
          </div>

          <div className="space-y-7">
            {uniqueItineraries.map((itinerary) => {
              const strategy = strategyDetails[itinerary.strategy];
              const isSelected = selectedId === itinerary.id;
              const isExpanded = expandedId === itinerary.id;
              const isSelecting = selectingId === itinerary.id;

              const destinationCount = itinerary.days.reduce(
                (total, day) => total + day.stops.length,
                0,
              );

              return (
                <section
                  id={`itinerary-${itinerary.id}`}
                  key={itinerary.id}
                  className={`overflow-hidden rounded-2xl border bg-white shadow-sm transition ${
                    isSelected
                      ? "border-blue-400 ring-2 ring-blue-100"
                      : "border-gray-200"
                  }`}
                >
                  <div className="p-6 sm:p-7">
                    <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-start">
                      <div className="flex gap-4">
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-blue-50">
                          <Route className="h-6 w-6 text-blue-600" />
                        </div>

                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-xl font-bold text-gray-900">
                              {strategy?.title ?? itinerary.strategy}
                            </h3>

                            {isSelected && (
                              <span className="flex items-center gap-1 rounded-full bg-blue-100 px-3 py-1 text-xs font-semibold text-blue-700">
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                Selected
                              </span>
                            )}
                          </div>

                          <p className="mt-1 text-sm font-medium text-blue-600">
                            {strategy?.subtitle}
                          </p>

                          <p className="mt-2 max-w-xl text-sm leading-6 text-gray-500">
                            {strategy?.description}
                          </p>
                        </div>
                      </div>

                      <button
                        onClick={() =>
                          handleSelectItinerary(itinerary.id)
                        }
                        disabled={isSelecting || isSelected}
                        className={`flex shrink-0 items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold transition ${
                          isSelected
                            ? "cursor-default bg-blue-50 text-blue-700"
                            : "bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-60"
                        }`}
                      >
                        {isSelecting ? (
                          <>
                            <Loader2 className="h-4 w-4 animate-spin" />
                            Selecting...
                          </>
                        ) : isSelected ? (
                          <>
                            <CheckCircle2 className="h-4 w-4" />
                            Selected
                          </>
                        ) : (
                          "Select This Strategy"
                        )}
                      </button>
                    </div>

                    <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3">
                      <div className="rounded-xl bg-gray-50 p-4">
                        <div className="flex items-center gap-2 text-gray-500">
                          <CalendarDays className="h-4 w-4" />
                          <span className="text-xs">Duration</span>
                        </div>

                        <p className="mt-2 text-xl font-bold text-gray-900">
                          {itinerary.days.length} days
                        </p>
                      </div>

                      <div className="rounded-xl bg-gray-50 p-4">
                        <div className="flex items-center gap-2 text-gray-500">
                          <MapPin className="h-4 w-4" />
                          <span className="text-xs">Destinations</span>
                        </div>

                        <p className="mt-2 text-xl font-bold text-gray-900">
                          {destinationCount}
                        </p>
                      </div>

                      <div className="col-span-2 rounded-xl bg-amber-50 p-4 sm:col-span-1">
                        <div className="flex items-center gap-2 text-amber-700">
                          <Star className="h-4 w-4" />
                          <span className="text-xs">
                            Optimization Score
                          </span>
                        </div>

                        <p className="mt-2 text-xl font-bold text-amber-800">
                          {itinerary.score ?? "N/A"}
                        </p>
                      </div>
                    </div>

                    <button
                      onClick={() =>
                        setExpandedId(isExpanded ? null : itinerary.id)
                      }
                      className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm font-semibold text-gray-700 transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700"
                    >
                      {isExpanded ? (
                        <>
                          Hide Itinerary Details
                          <ChevronUp className="h-4 w-4" />
                        </>
                      ) : (
                        <>
                          View AI Insights and Daily Schedule
                          <ChevronDown className="h-4 w-4" />
                        </>
                      )}
                    </button>
                  </div>

                  {isExpanded && (
                    <div className="border-t border-gray-100 bg-gray-50/70 p-6 sm:p-7">
                      <div className="mb-5 flex items-center gap-2">
                        <Sparkles className="h-5 w-5 text-purple-600" />
                        <h4 className="text-lg font-bold text-gray-900">
                          AI-Powered Insights
                        </h4>
                      </div>

                      <div className="rounded-xl bg-purple-50 p-5">
                        <h5 className="mb-3 text-sm font-semibold text-purple-800">
                          Overall Summary
                        </h5>

                        <p className="text-sm leading-7 text-gray-700">
                          {itinerary.aiContent?.summary ||
                            "No AI summary is available for this itinerary."}
                        </p>
                      </div>

                      <div className="mt-5 grid gap-5 md:grid-cols-2">
                        <div className="rounded-xl border border-green-100 bg-green-50/70 p-5">
                          <h5 className="mb-4 flex items-center gap-2 font-semibold text-green-800">
                            <CheckCircle2 className="h-5 w-5" />
                            Key Highlights
                          </h5>

                          {itinerary.aiContent?.highlights?.length ? (
                            <ul className="space-y-3">
                              {itinerary.aiContent.highlights.map(
                                (highlight, index) => (
                                  <li
                                    key={index}
                                    className="flex gap-3 text-sm leading-6 text-gray-700"
                                  >
                                    <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-green-600" />
                                    {highlight}
                                  </li>
                                ),
                              )}
                            </ul>
                          ) : (
                            <p className="text-sm text-gray-500">
                              No highlights available.
                            </p>
                          )}
                        </div>

                        <div className="rounded-xl border border-amber-100 bg-amber-50/70 p-5">
                          <h5 className="mb-4 flex items-center gap-2 font-semibold text-amber-800">
                            <Scale className="h-5 w-5" />
                            Tradeoffs
                          </h5>

                          {itinerary.aiContent?.tradeoffs?.length ? (
                            <ul className="space-y-3">
                              {itinerary.aiContent.tradeoffs.map(
                                (tradeoff, index) => (
                                  <li
                                    key={index}
                                    className="flex gap-3 text-sm leading-6 text-gray-700"
                                  >
                                    <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-600" />
                                    {tradeoff}
                                  </li>
                                ),
                              )}
                            </ul>
                          ) : (
                            <p className="text-sm text-gray-500">
                              No tradeoffs available.
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="mb-5 mt-9 flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-100">
                          <CalendarDays className="h-5 w-5 text-blue-600" />
                        </div>

                        <div>
                          <h4 className="text-lg font-bold text-gray-900">
                            Daily Itinerary
                          </h4>

                          <p className="text-sm text-gray-500">
                            Your planned destinations and schedule.
                          </p>
                        </div>
                      </div>

                      <div className="space-y-5">
                        {itinerary.days.map((day, dayIndex) => {
                          const aiDay =
                            itinerary.aiContent?.days?.find(
                              (item) => item.date === day.date,
                            );

                          return (
                            <div
                              key={day.id}
                              className="rounded-xl border border-gray-200 bg-white p-5"
                            >
                              <div className="flex flex-wrap items-center justify-between gap-3">
                                <div>
                                  <p className="text-xs font-semibold uppercase tracking-wider text-blue-600">
                                    Day {dayIndex + 1}
                                  </p>

                                  <h5 className="mt-1 text-lg font-bold text-gray-900">
                                    {formatDate(day.date)}
                                  </h5>
                                </div>

                                <div className="flex items-center gap-2 rounded-lg bg-gray-50 px-3 py-2 text-sm text-gray-600">
                                  <Clock className="h-4 w-4 text-blue-600" />
                                  {formatTime(day.startTime)} –{" "}
                                  {formatTime(day.endTime)}
                                </div>
                              </div>

                              {aiDay?.description && (
                                <p className="mt-4 rounded-lg bg-blue-50 p-4 text-sm leading-6 text-gray-700">
                                  {aiDay.description}
                                </p>
                              )}

                              {day.stops.length === 0 ? (
                                <p className="mt-4 text-sm text-gray-500">
                                  No destinations scheduled for this day.
                                </p>
                              ) : (
                                <div className="mt-5 space-y-4">
                                  {day.stops.map((stop, stopIndex) => {
                                    const aiStop =
                                      aiDay?.stops?.find(
                                        (item) =>
                                          item.destinationId ===
                                          stop.destinationId,
                                      );

                                    return (
                                      <div
                                        key={stop.id}
                                        className="flex gap-4"
                                      >
                                        <div className="flex flex-col items-center">
                                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-600 text-sm font-bold text-white">
                                            {stopIndex + 1}
                                          </div>

                                          {stopIndex <
                                            day.stops.length - 1 && (
                                            <div className="mt-2 min-h-10 w-px bg-blue-200" />
                                          )}
                                        </div>

                                        <div className="min-w-0 flex-1 rounded-xl border border-gray-200 bg-white p-4">
                                          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                                            <div>
                                              <h6 className="font-semibold text-gray-900">
                                                {stop.destination.name}
                                              </h6>

                                              <p className="mt-1 flex items-start gap-1.5 text-xs text-gray-500">
                                                <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                                                {stop.destination.address}
                                              </p>
                                            </div>

                                            <div className="shrink-0 rounded-lg bg-blue-50 px-3 py-2 text-xs font-medium text-blue-700">
                                              {formatTime(stop.arrivalTime)}
                                              {" – "}
                                              {formatTime(stop.departureTime)}
                                            </div>
                                          </div>

                                          {aiStop?.description && (
                                            <p className="mt-3 border-t border-gray-100 pt-3 text-sm leading-6 text-gray-600">
                                              {aiStop.description}
                                            </p>
                                          )}

                                          <div className="mt-4 flex flex-wrap gap-3 text-xs text-gray-500">
                                            <span className="flex items-center gap-1">
                                              <Clock className="h-3.5 w-3.5" />
                                              Visit:{" "}
                                              {stop.visitDurationMinutes} min
                                            </span>

                                            {stop.travelDurationFromPrevious !==
                                              null && (
                                              <span className="flex items-center gap-1">
                                                <Route className="h-3.5 w-3.5" />
                                                Travel:{" "}
                                                {
                                                  stop.travelDurationFromPrevious
                                                }{" "}
                                                min
                                              </span>
                                            )}
                                          </div>
                                        </div>
                                      </div>
                                    );
                                  })}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </section>
              );
            })}
          </div>

          <div className="mt-10 flex justify-center">
            <button
              onClick={() => navigate(`/trips/${tripId}`)}
              className="inline-flex items-center gap-2 rounded-xl border border-gray-300 bg-white px-5 py-3 text-sm font-semibold text-gray-700 transition hover:border-blue-300 hover:text-blue-600"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to Trip
            </button>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}