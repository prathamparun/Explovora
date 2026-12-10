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
  Loader2,
  Compass,
  Info,
  Eye,
  MousePointerClick,
} from "lucide-react";
import AppLayout from "../components/AppLayout";
import { apiRequest } from "../api/api";
import { fetchTrip } from "../api/tripApi";
import type {
  Itinerary,
  OptimizationStrategy,
  DestinationResearchEntry,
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
      "Prioritizes a comfortable pace with longer exploration periods and fewer activities.",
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

  const match = value.match(/^([01]\d|2[0-3]):([0-5]\d)$/);

  if (match) {
    const hours = Number(match[1]);
    const minutes = Number(match[2]);

    return new Date(2000, 0, 1, hours, minutes).toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });
  }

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
  const date = new Date(`${value.slice(0, 10)}T00:00:00`);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return date.toLocaleDateString([], {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
}

function getItinerariesFromResponse(response: unknown): Itinerary[] {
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

function deduplicateItineraries(items: Itinerary[]): Itinerary[] {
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

function getFeasibilityStyle(status: string) {
  switch (status) {
    case "FEASIBLE":
      return {
        label: "Practical review passed",
        className: "bg-green-100 text-green-700",
        icon: CheckCircle2,
      };

    case "NEEDS_ATTENTION":
      return {
        label: "Needs attention",
        className: "bg-amber-100 text-amber-700",
        icon: AlertCircle,
      };

    default:
      return {
        label: "Not verified",
        className: "bg-gray-100 text-gray-700",
        icon: Info,
      };
  }
}

function isNewDestinationResearch(
  destination: DestinationResearchEntry,
): destination is Extract<
  DestinationResearchEntry,
  { estimatedDurations: Record<OptimizationStrategy, number> }
> {
  return "estimatedDurations" in destination;
}

function getDestinationDuration(
  destination: DestinationResearchEntry,
  strategy: OptimizationStrategy,
): number | null {
  if (isNewDestinationResearch(destination)) {
    return destination.estimatedDurations?.[strategy] ?? null;
  }

  return destination.estimatedVisitDurationMinutes ?? null;
}

function getDestinationName(
  destination: DestinationResearchEntry,
  itineraries: Itinerary[],
): string {
  if (
    isNewDestinationResearch(destination) &&
    destination.destinationName
  ) {
    return destination.destinationName;
  }

  for (const itinerary of itineraries) {
    for (const day of itinerary.days) {
      const stop = day.stops.find(
        (item) => item.destinationId === destination.destinationId,
      );

      if (stop) {
        return stop.destination.name;
      }
    }
  }

  return destination.destinationId;
}

function getDestinationNameById(
  destinationId: string,
  research: DestinationResearchEntry[],
  itinerary: Itinerary,
): string | undefined {
  const researchedDestination = research.find(
    (destination) => destination.destinationId === destinationId,
  );

  if (researchedDestination) {
    return getDestinationName(researchedDestination, [itinerary]);
  }

  for (const day of itinerary.days) {
    const stop = day.stops.find(
      (item) => item.destinationId === destinationId,
    );

    if (stop) {
      return stop.destination.name;
    }
  }

  return undefined;
}

export default function ItineraryComparison() {
  const { tripId } = useParams<{ tripId: string }>();
  const navigate = useNavigate();

  const [itineraries, setItineraries] = useState<Itinerary[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [viewingId, setViewingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectingId, setSelectingId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [showDestinationGuide, setShowDestinationGuide] = useState(true);

  const uniqueItineraries = useMemo(
    () => deduplicateItineraries(itineraries),
    [itineraries],
  );

  useEffect(() => {
    let cancelled = false;

    async function fetchItineraries() {
      if (!tripId) {
        setError("Trip ID is missing.");
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError("");

        const [trip, response] = await Promise.all([
          fetchTrip(tripId),
          apiRequest<unknown>(
            `/trips/${tripId}/itineraries`,
            {},
            true,
          ),
        ]);

        if (cancelled) return;

        const fetchedItineraries = deduplicateItineraries(
          getItinerariesFromResponse(response),
        );

        setItineraries(fetchedItineraries);

        if (fetchedItineraries.length === 0) {
          return;
        }

        const existingSelection = fetchedItineraries.find(
          (itinerary) => itinerary.status === "SELECTED",
        );

        if (existingSelection) {
          setSelectedId(existingSelection.id);
          setViewingId(existingSelection.id);
          return;
        }

        const preferredItinerary = trip.travelStyle
          ? fetchedItineraries.find(
              (itinerary) =>
                itinerary.strategy === trip.travelStyle,
            )
          : undefined;

        if (preferredItinerary) {
          setViewingId(preferredItinerary.id);

          try {
            await apiRequest(
              `/itineraries/${preferredItinerary.id}/select`,
              {
                method: "POST",
              },
              true,
            );

            if (cancelled) return;

            setSelectedId(preferredItinerary.id);

            setItineraries((previous) =>
              previous.map((itinerary) => ({
                ...itinerary,
                status:
                  itinerary.id === preferredItinerary.id
                    ? "SELECTED"
                    : itinerary.status === "SELECTED"
                      ? "GENERATED"
                      : itinerary.status,
              })),
            );
          } catch {
            if (cancelled) return;

            setError(
              "Your preferred itinerary is displayed, but it could not be saved as selected.",
            );
          }

          return;
        }

        setViewingId(fetchedItineraries[0].id);
      } catch (err) {
        if (cancelled) return;

        setError(
          err instanceof Error
            ? err.message
            : "Failed to load itineraries.",
        );
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    fetchItineraries();

    return () => {
      cancelled = true;
    };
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
      setViewingId(itineraryId);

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

  const viewingItinerary =
    uniqueItineraries.find(
      (itinerary) => itinerary.id === viewingId,
    ) ?? uniqueItineraries[0];

  const destinationResearch =
    uniqueItineraries.find(
      (itinerary) =>
        (itinerary.aiContent?.destinationResearch?.length ?? 0) > 0,
    )?.aiContent?.destinationResearch ?? [];

  const viewingStrategy =
    strategyDetails[viewingItinerary.strategy];

  const destinationCount = viewingItinerary.days.reduce(
    (total, day) => total + day.stops.length,
    0,
  );

  const feasibility = viewingItinerary.aiContent?.feasibility;

  const feasibilityStyle = feasibility
    ? getFeasibilityStyle(feasibility.status)
    : getFeasibilityStyle("UNVERIFIED");

  const FeasibilityIcon = feasibilityStyle.icon;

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
              AI POWERED TRAVEL PLANNING
            </div>

            <h1 className="text-3xl font-bold tracking-tight text-gray-900 sm:text-4xl">
              Your Travel Itinerary
            </h1>

            <p className="mt-2 max-w-2xl text-gray-500">
              Explore destination insights and compare your three optimized travel strategies.
            </p>
          </div>

          {error && (
            <div className="mb-6 flex items-center gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
              <AlertCircle className="h-5 w-5 shrink-0" />
              {error}
            </div>
          )}

          {destinationResearch.length > 0 && (
            <section className="mb-8 overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
              <button
                onClick={() =>
                  setShowDestinationGuide((previous) => !previous)
                }
                className="flex w-full items-center justify-between gap-3 p-6 text-left sm:p-7"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-100">
                    <Compass className="h-5 w-5 text-blue-600" />
                  </div>

                  <div>
                    <h2 className="text-xl font-bold text-gray-900">
                      Destination Guide
                    </h2>

                    <p className="mt-1 text-sm text-gray-500">
                      Discover destination descriptions, highlights, activities and practical tips.
                    </p>
                  </div>
                </div>

                <span className="text-sm font-semibold text-blue-600">
                  {showDestinationGuide ? "Hide" : "Show"}
                </span>
              </button>

              {showDestinationGuide && (
                <div className="space-y-5 border-t border-gray-100 bg-gray-50/70 p-6 sm:p-7">
                  {destinationResearch.map((destination) => {
                    const destinationName = getDestinationName(
                      destination,
                      uniqueItineraries,
                    );

                    return (
                      <article
                        key={destination.destinationId}
                        className="rounded-xl border border-gray-200 bg-white p-5"
                      >
                        <h3 className="text-lg font-bold text-gray-900">
                          {destinationName}
                        </h3>

                        <p className="mt-3 text-sm leading-7 text-gray-600">
                          {destination.description}
                        </p>

                        {"famousFor" in destination &&
                          destination.famousFor.length > 0 && (
                            <div className="mt-5">
                              <h4 className="text-sm font-semibold text-gray-900">
                                Famous For
                              </h4>

                              <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-gray-600">
                                {destination.famousFor.map(
                                  (item, index) => (
                                    <li key={index}>{item}</li>
                                  ),
                                )}
                              </ul>
                            </div>
                          )}

                        {destination.highlights.length > 0 && (
                          <div className="mt-5">
                            <h4 className="text-sm font-semibold text-gray-900">
                              Highlights
                            </h4>

                            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-gray-600">
                              {destination.highlights.map(
                                (item, index) => (
                                  <li key={index}>{item}</li>
                                ),
                              )}
                            </ul>
                          </div>
                        )}

                        {destination.mustDoActivities.length > 0 && (
                          <div className="mt-5">
                            <h4 className="text-sm font-semibold text-gray-900">
                              Must-do Activities
                            </h4>

                            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-gray-600">
                              {destination.mustDoActivities.map(
                                (item, index) => (
                                  <li key={index}>{item}</li>
                                ),
                              )}
                            </ul>
                          </div>
                        )}

                        {destination.practicalTips.length > 0 && (
                          <div className="mt-5">
                            <h4 className="text-sm font-semibold text-gray-900">
                              Practical Tips
                            </h4>

                            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-gray-600">
                              {destination.practicalTips.map(
                                (item, index) => (
                                  <li key={index}>{item}</li>
                                ),
                              )}
                            </ul>
                          </div>
                        )}

                        <div className="mt-6">
                          <h4 className="text-sm font-semibold text-gray-900">
                            Estimated Exploration Time
                          </h4>

                          <div className="mt-3 grid gap-3 sm:grid-cols-3">
                            {(
                              [
                                "BALANCED",
                                "RELAXED",
                                "MAXIMUM_COVERAGE",
                              ] as OptimizationStrategy[]
                            ).map((strategy) => {
                              const duration = getDestinationDuration(
                                destination,
                                strategy,
                              );

                              return (
                                <div
                                  key={strategy}
                                  className="rounded-lg bg-blue-50 p-3"
                                >
                                  <p className="text-xs font-semibold text-blue-700">
                                    {strategyDetails[strategy].title}
                                  </p>

                                  <p className="mt-1 text-lg font-bold text-gray-900">
                                    {duration !== null
                                      ? `${duration} min`
                                      : "N/A"}
                                  </p>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>
          )}

          <section className="mb-8">
            <div className="mb-5">
              <h2 className="text-2xl font-bold text-gray-900">
                Compare Itinerary Strategies
              </h2>

              <p className="mt-2 text-sm text-gray-500">
                View each generated itinerary or select one to save it as your trip's active plan.
              </p>
            </div>

            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {uniqueItineraries.map((itinerary) => {
                const strategy = strategyDetails[itinerary.strategy];

                const isSelected = selectedId === itinerary.id;
                const isViewing = viewingItinerary.id === itinerary.id;
                const isSelecting = selectingId === itinerary.id;

                const count = itinerary.days.reduce(
                  (total, day) => total + day.stops.length,
                  0,
                );

                return (
                  <article
                    key={itinerary.id}
                    className={`rounded-2xl border bg-white p-5 shadow-sm transition ${
                      isViewing
                        ? "border-blue-400 ring-2 ring-blue-100"
                        : "border-gray-200 hover:border-blue-200"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50">
                        <Route className="h-5 w-5 text-blue-600" />
                      </div>

                      {isSelected && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-green-100 px-3 py-1 text-xs font-semibold text-green-700">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Selected
                        </span>
                      )}
                    </div>

                    <h3 className="mt-4 text-xl font-bold text-gray-900">
                      {strategy?.title ?? itinerary.strategy}
                    </h3>

                    <p className="mt-1 text-sm font-medium text-blue-600">
                      {strategy?.subtitle}
                    </p>

                    <p className="mt-3 min-h-[60px] text-sm leading-6 text-gray-500">
                      {strategy?.description}
                    </p>

                    <div className="mt-5 grid grid-cols-2 gap-3">
                      <div className="rounded-xl bg-gray-50 p-3">
                        <p className="text-xs text-gray-500">Days</p>
                        <p className="mt-1 text-lg font-bold text-gray-900">
                          {itinerary.days.length}
                        </p>
                      </div>

                      <div className="rounded-xl bg-gray-50 p-3">
                        <p className="text-xs text-gray-500">
                          Destinations
                        </p>
                        <p className="mt-1 text-lg font-bold text-gray-900">
                          {count}
                        </p>
                      </div>
                    </div>

                    <div className="mt-4 flex items-center justify-between rounded-xl bg-amber-50 px-3 py-3">
                      <span className="flex items-center gap-2 text-sm text-amber-700">
                        <Star className="h-4 w-4" />
                        Score
                      </span>

                      <span className="font-bold text-amber-800">
                        {itinerary.score ?? "N/A"}
                      </span>
                    </div>

                    <div className="mt-5 grid grid-cols-2 gap-3">
                      <button
                        onClick={() => setViewingId(itinerary.id)}
                        className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-3 text-sm font-semibold transition ${
                          isViewing
                            ? "border-blue-600 bg-blue-50 text-blue-700"
                            : "border-gray-300 text-gray-700 hover:border-blue-400 hover:text-blue-600"
                        }`}
                      >
                        <Eye className="h-4 w-4" />
                        {isViewing ? "Viewing" : "View"}
                      </button>

                      <button
                        onClick={() => handleSelectItinerary(itinerary.id)}
                        disabled={isSelecting || isSelected}
                        className="flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-3 py-3 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {isSelecting ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <MousePointerClick className="h-4 w-4" />
                        )}

                        {isSelecting
                          ? "Selecting..."
                          : isSelected
                            ? "Selected"
                            : "Select"}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>

          <section className="overflow-hidden rounded-2xl border border-blue-400 bg-white shadow-sm ring-2 ring-blue-100">
            <div className="p-6 sm:p-7">
              <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-start">
                <div className="flex gap-4">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-blue-50">
                    <Route className="h-6 w-6 text-blue-600" />
                  </div>

                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-xl font-bold text-gray-900">
                        {viewingStrategy?.title ??
                          viewingItinerary.strategy}
                      </h2>

                      {selectedId === viewingItinerary.id && (
                        <span className="flex items-center gap-1 rounded-full bg-green-100 px-3 py-1 text-xs font-semibold text-green-700">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Selected
                        </span>
                      )}

                      {selectedId !== viewingItinerary.id && (
                        <span className="rounded-full bg-blue-100 px-3 py-1 text-xs font-semibold text-blue-700">
                          Preview
                        </span>
                      )}
                    </div>

                    <p className="mt-1 text-sm font-medium text-blue-600">
                      {viewingStrategy?.subtitle}
                    </p>

                    <p className="mt-2 max-w-xl text-sm leading-6 text-gray-500">
                      {viewingStrategy?.description}
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3">
                <div className="rounded-xl bg-gray-50 p-4">
                  <div className="flex items-center gap-2 text-gray-500">
                    <CalendarDays className="h-4 w-4" />
                    <span className="text-xs">Duration</span>
                  </div>

                  <p className="mt-2 text-xl font-bold text-gray-900">
                    {viewingItinerary.days.length} days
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
                    {viewingItinerary.score ?? "N/A"}
                  </p>
                </div>
              </div>
            </div>

            <div className="border-t border-gray-100 p-6 sm:p-7">
              <div className="rounded-xl border border-gray-200 bg-white p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <FeasibilityIcon
                      className={`h-5 w-5 ${
                        feasibility?.status === "FEASIBLE"
                          ? "text-green-600"
                          : feasibility?.status === "NEEDS_ATTENTION"
                            ? "text-amber-600"
                            : "text-gray-500"
                      }`}
                    />

                    <h3 className="font-semibold text-gray-900">
                      Practical Feasibility Review
                    </h3>
                  </div>

                  <span
                    className={`rounded-full px-3 py-1 text-xs font-semibold ${feasibilityStyle.className}`}
                  >
                    {feasibilityStyle.label}
                  </span>
                </div>

                <p className="mt-3 text-sm leading-6 text-gray-600">
                  {feasibility?.summary ??
                    "A practical feasibility review is not available for this itinerary."}
                </p>

                {feasibility?.issues &&
                  feasibility.issues.length > 0 && (
                    <div className="mt-4 space-y-3">
                      <h4 className="text-sm font-semibold text-gray-900">
                        Recommendations
                      </h4>

                      {feasibility.issues.map((issue, index) => {
                        const destinationName =
                          getDestinationNameById(
                            issue.destinationId,
                            destinationResearch,
                            viewingItinerary,
                          );

                        return (
                          <div
                            key={`${issue.destinationId}-${index}`}
                            className="rounded-lg bg-amber-50 p-3"
                          >
                            {destinationName && (
                              <p className="text-xs font-semibold text-amber-800">
                                {destinationName}
                              </p>
                            )}

                            <p className="mt-1 text-sm text-amber-800">
                              {issue.issue}
                            </p>

                            {issue.suggestedDurationMinutes !== null && (
                              <p className="mt-2 text-xs font-medium text-amber-700">
                                Suggested exploration time:{" "}
                                {issue.suggestedDurationMinutes} minutes
                              </p>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
              </div>
            </div>

            <div className="border-t border-gray-100 bg-gray-50/70 p-6 sm:p-7">
              <div className="mb-6 flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-100">
                  <CalendarDays className="h-5 w-5 text-blue-600" />
                </div>

                <div>
                  <h3 className="text-xl font-bold text-gray-900">
                    Daily Itinerary
                  </h3>

                  <p className="text-sm text-gray-500">
                    Your optimized daily schedule and travel timings.
                  </p>
                </div>
              </div>

              <div className="space-y-5">
                {viewingItinerary.days.map((day, dayIndex) => (
                  <div
                    key={day.id}
                    className="rounded-xl border border-gray-200 bg-white p-5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-wider text-blue-600">
                          Day {dayIndex + 1}
                        </p>

                        <h4 className="mt-1 text-lg font-bold text-gray-900">
                          {formatDate(day.date)}
                        </h4>
                      </div>

                      <div className="flex items-center gap-2 rounded-lg bg-gray-50 px-3 py-2 text-sm text-gray-600">
                        <Clock className="h-4 w-4 text-blue-600" />
                        {formatTime(day.startTime)} –{" "}
                        {formatTime(day.endTime)}
                      </div>
                    </div>

                    {day.stops.length === 0 ? (
                      <p className="mt-4 text-sm text-gray-500">
                        No destinations scheduled for this day.
                      </p>
                    ) : (
                      <div className="mt-5 space-y-4">
                        {day.stops.map((stop, stopIndex) => (
                          <div
                            key={stop.id}
                            className="flex gap-4"
                          >
                            <div className="flex flex-col items-center">
                              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-600 text-sm font-bold text-white">
                                {stopIndex + 1}
                              </div>

                              {stopIndex < day.stops.length - 1 && (
                                <div className="mt-2 min-h-10 w-px bg-blue-200" />
                              )}
                            </div>

                            <div className="min-w-0 flex-1 rounded-xl border border-gray-200 bg-white p-4">
                              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                                <div>
                                  <h5 className="font-semibold text-gray-900">
                                    {stop.destination.name}
                                  </h5>

                                  <p className="mt-1 flex items-start gap-1.5 text-xs text-gray-500">
                                    <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                                    {stop.destination.address ||
                                      "Address unavailable"}
                                  </p>
                                </div>

                                <div className="shrink-0 rounded-lg bg-blue-50 px-3 py-2 text-xs font-medium text-blue-700">
                                  {formatTime(stop.arrivalTime)}
                                  {" – "}
                                  {formatTime(stop.departureTime)}
                                </div>
                              </div>

                              <div className="mt-4 flex flex-wrap gap-3 text-xs text-gray-500">
                                <span className="flex items-center gap-1">
                                  <Clock className="h-3.5 w-3.5" />
                                  Visit: {stop.visitDurationMinutes} min
                                </span>

                                {stop.travelDurationFromPrevious !== null && (
                                  <span className="flex items-center gap-1">
                                    <Route className="h-3.5 w-3.5" />
                                    Travel:{" "}
                                    {stop.travelDurationFromPrevious} min
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </section>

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