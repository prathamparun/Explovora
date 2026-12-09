import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams, Link } from "react-router-dom";
import {
  ArrowLeft,
  CalendarDays,
  Clock,
  MapPin,
  Plus,
  Search,
  Trash2,
  Users,
  Star,
  CheckCircle2,
  X,
  Sparkles,
  Route,
  Plane,
  RefreshCw,
  Eye,
} from "lucide-react";

import AppLayout from "../components/AppLayout";
import { fetchTrip } from "../api/tripApi";
import {
  addDestination,
  deleteDestination,
  fetchDestinations,
  searchPlaces,
  updateDestination,
} from "../api/destinationApi";

import type { Trip } from "../types/trip";
import type {
  Destination,
  PlaceSuggestion,
} from "../types/destination";

import { planTrip } from "../api/itineraryApi";
import { apiRequest } from "../api/api";
import type { Itinerary, PlanTripResponse } from "../types/itinerary";

interface TripItinerariesResponse {
  success: boolean;
  data: {
    itineraries: Itinerary[];
  };
}

export default function TripDetails() {
  const { tripId } = useParams<{ tripId: string }>();
  const navigate = useNavigate();

  const [trip, setTrip] = useState<Trip | null>(null);
  const [destinations, setDestinations] = useState<Destination[]>([]);
  const [suggestions, setSuggestions] = useState<PlaceSuggestion[]>([]);
  const [itineraries, setItineraries] = useState<Itinerary[]>([]);

  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [itinerariesLoading, setItinerariesLoading] = useState(true);
  const [searching, setSearching] = useState(false);
  const [addingId, setAddingId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [searchError, setSearchError] = useState("");
  const [destinationError, setDestinationError] = useState("");
  const [generating, setGenerating] = useState(false);
  const [generationError, setGenerationError] = useState("");

  const loadTrip = useCallback(async () => {
    if (!tripId) return;

    setLoading(true);
    setItinerariesLoading(true);
    setError("");

    try {
      const [tripData, destinationData, itineraryResponse] =
        await Promise.all([
          fetchTrip(tripId),
          fetchDestinations(tripId),
          apiRequest<TripItinerariesResponse>(
            `/trips/${tripId}/itineraries`,
            {},
            true,
          ),
        ]);

      setTrip(tripData);
      setDestinations(destinationData);
      setItineraries(itineraryResponse.data.itineraries);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load trip.",
      );
    } finally {
      setLoading(false);
      setItinerariesLoading(false);
    }
  }, [tripId]);

  useEffect(() => {
    loadTrip();
  }, [loadTrip]);

  useEffect(() => {
    const trimmedQuery = query.trim();

    if (trimmedQuery.length < 2) {
      setSuggestions([]);
      setSearchError("");
      setSearching(false);
      return;
    }

    let cancelled = false;

    const timer = window.setTimeout(async () => {
      setSearching(true);
      setSearchError("");

      try {
        const results = await searchPlaces(trimmedQuery);

        if (!cancelled) {
          setSuggestions(results);
        }
      } catch (err) {
        if (!cancelled) {
          setSuggestions([]);
          setSearchError(
            err instanceof Error ? err.message : "Place search failed.",
          );
        }
      } finally {
        if (!cancelled) {
          setSearching(false);
        }
      }
    }, 350);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [query]);

  async function handleAddDestination(place: PlaceSuggestion) {
    if (!tripId) return;

    setAddingId(place.placeId);
    setDestinationError("");

    try {
      const destination = await addDestination(
        tripId,
        place.placeId,
      );

      setDestinations((current) => [...current, destination]);
      setItineraries((current) =>
        current.map((item) => ({ ...item, status: "OUTDATED" })),
      );
      setQuery("");
      setSuggestions([]);
    } catch (err) {
      setDestinationError(
        err instanceof Error ? err.message : "Unable to add destination.",
      );
    } finally {
      setAddingId(null);
    }
  }

  async function handleDeleteDestination(destinationId: string) {
    if (!tripId) return;

    const confirmed = window.confirm(
      "Remove this destination from your trip?",
    );

    if (!confirmed) return;

    setDestinationError("");

    try {
      await deleteDestination(tripId, destinationId);

      setDestinations((current) =>
        current.filter((item) => item.id !== destinationId),
      );

      setItineraries((current) =>
        current.map((item) => ({ ...item, status: "OUTDATED" })),
      );
    } catch (err) {
      setDestinationError(
        err instanceof Error ? err.message : "Unable to remove destination.",
      );
    }
  }

  async function handleGenerateItineraries() {
    if (!tripId || destinations.length < 2 || generating) return;

    setGenerating(true);
    setGenerationError("");

    try {
      const result: PlanTripResponse = await planTrip(tripId);

      if (result.itineraries.length === 0) {
        setGenerationError(
          result.failures.map((failure) => failure.reason).join(". ") ||
            "No feasible itineraries could be generated.",
        );
        return;
      }

      setItineraries(result.itineraries);

      navigate(`/trips/${tripId}/itineraries`, {
        state: {
          itineraries: result.itineraries,
          failures: result.failures,
        },
      });
    } catch (err) {
      setGenerationError(
        err instanceof Error
          ? err.message
          : "Failed to generate itineraries.",
      );
    } finally {
      setGenerating(false);
    }
  }

  async function handleUpdateDestination(
    destinationId: string,
    input: {
      priority?: number;
      required?: boolean;
      notes?: string | null;
    },
  ) {
    if (!tripId) return;

    setDestinationError("");

    try {
      const updated = await updateDestination(
        tripId,
        destinationId,
        input,
      );

      setDestinations((current) =>
        current.map((item) =>
          item.id === destinationId ? updated : item,
        ),
      );

      if (
        input.priority !== undefined ||
        input.required !== undefined
      ) {
        setItineraries((current) =>
          current.map((item) => ({ ...item, status: "OUTDATED" })),
        );
      }
    } catch (err) {
      setDestinationError(
        err instanceof Error ? err.message : "Unable to update destination.",
      );

      await loadTrip();
    }
  }

  const validItineraries = itineraries.filter(
    (item) => item.status !== "OUTDATED",
  );

  const selectedItinerary = validItineraries.find(
    (item) => item.status === "SELECTED",
  );

  const hasValidItineraries = validItineraries.length > 0;

  function openItineraries() {
    if (!tripId) return;

    navigate(`/trips/${tripId}/itineraries`, {
      state: {
        itineraries: validItineraries,
        failures: [],
      },
    });
  }

  if (loading || itinerariesLoading) {
    return (
      <AppLayout>
        <main className="flex min-h-[75vh] flex-col items-center justify-center bg-gradient-to-br from-blue-50/60 via-white to-indigo-50/40">
          <div className="h-11 w-11 animate-spin rounded-full border-4 border-blue-100 border-t-blue-500" />
          <p className="mt-5 text-sm font-medium text-gray-500">
            Loading your trip and saved itineraries...
          </p>
        </main>
      </AppLayout>
    );
  }

  if (error || !trip) {
    return (
      <AppLayout>
        <main className="flex min-h-[75vh] items-center justify-center bg-gradient-to-br from-blue-50/60 via-white to-indigo-50/40 px-6">
          <div className="w-full max-w-lg rounded-2xl border border-gray-100 bg-white p-8 text-center shadow-sm">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-red-50 text-red-500">
              <MapPin size={26} />
            </div>

            <h2 className="mt-5 text-xl font-bold text-gray-900">
              Unable to load trip
            </h2>

            <p className="mt-2 text-sm text-gray-500">
              {error || "Trip not found."}
            </p>

            <div className="mt-6 flex justify-center gap-3">
              <button
                onClick={loadTrip}
                className="inline-flex items-center gap-2 rounded-xl bg-blue-500 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-600"
              >
                <RefreshCw size={16} />
                Try again
              </button>

              <Link
                to="/dashboard"
                className="rounded-xl border border-gray-200 px-5 py-3 text-sm font-semibold text-gray-700 transition hover:bg-gray-50"
              >
                Dashboard
              </Link>
            </div>
          </div>
        </main>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <main className="min-h-screen bg-gradient-to-br from-blue-50/60 via-white to-indigo-50/40">
        <div className="mx-auto max-w-7xl px-6 py-10 lg:px-8">
          <button
            onClick={() => navigate("/dashboard")}
            className="mb-7 inline-flex items-center gap-2 text-sm font-semibold text-gray-500 transition hover:text-blue-600"
          >
            <ArrowLeft size={17} />
            Back to trips
          </button>

          <section className="overflow-hidden rounded-3xl bg-gradient-to-r from-blue-500 to-indigo-600 shadow-xl shadow-blue-100/60">
            <div className="relative px-7 py-9 sm:px-10 sm:py-12">
              <div className="pointer-events-none absolute -right-20 -top-28 h-72 w-72 rounded-full bg-white/10 blur-2xl" />

              <div className="relative flex flex-col justify-between gap-8 md:flex-row md:items-center">
                <div>
                  <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/15 px-4 py-2 text-sm font-medium text-blue-50">
                    <Plane size={16} />
                    TRIP WORKSPACE
                  </div>

                  <h1 className="mt-5 text-3xl font-bold tracking-tight text-white sm:text-4xl">
                    {trip.name}
                  </h1>

                  <p className="mt-3 max-w-xl text-sm leading-7 text-blue-100 sm:text-base">
                    Organize your destinations, customize your travel
                    preferences, and create your optimized journey.
                  </p>
                </div>

                <div className="flex items-center gap-4 self-start rounded-2xl border border-white/20 bg-white/15 px-6 py-5 md:self-center">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/20 text-white">
                    <MapPin size={25} />
                  </div>

                  <div>
                    <p className="text-sm font-medium text-blue-100">
                      Selected destinations
                    </p>
                    <p className="mt-1 text-3xl font-bold text-white">
                      {destinations.length}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </section>

          <section className="mt-8">
            <div className="mb-5">
              <h2 className="text-xl font-bold text-gray-900">
                Trip overview
              </h2>
              <p className="mt-1 text-sm text-gray-500">
                Your trip configuration at a glance.
              </p>
            </div>

            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
                <CalendarDays size={21} className="text-blue-500" />
                <p className="mt-4 text-sm font-medium text-gray-400">
                  Travel dates
                </p>
                <p className="mt-1 text-sm font-bold text-gray-900">
                  {new Date(trip.startDate).toLocaleDateString("en-IN", {
                    day: "numeric",
                    month: "short",
                    timeZone: "UTC",
                  })}{" "}
                  –{" "}
                  {new Date(trip.endDate).toLocaleDateString("en-IN", {
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                    timeZone: "UTC",
                  })}
                </p>
              </div>

              <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
                <Clock size={21} className="text-indigo-500" />
                <p className="mt-4 text-sm font-medium text-gray-400">
                  Daily schedule
                </p>
                <p className="mt-1 text-sm font-bold text-gray-900">
                  {trip.startTime} – {trip.endTime}
                </p>
              </div>

              <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
                <Users size={21} className="text-purple-500" />
                <p className="mt-4 text-sm font-medium text-gray-400">
                  Group size
                </p>
                <p className="mt-1 text-sm font-bold text-gray-900">
                  {trip.groupSize}{" "}
                  {trip.groupSize === 1 ? "traveller" : "travellers"}
                </p>
              </div>

              <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
                <Route size={21} className="text-green-500" />
                <p className="mt-4 text-sm font-medium text-gray-400">
                  Transportation
                </p>
                <p className="mt-1 text-sm font-bold capitalize text-gray-900">
                  {trip.transportationMode}
                </p>
              </div>
            </div>
          </section>

          <section className="mt-12">
            <div className="flex items-start gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-blue-100 text-blue-600">
                <Search size={22} />
              </div>

              <div>
                <h2 className="text-xl font-bold text-gray-900">
                  Discover destinations
                </h2>
                <p className="mt-1 text-sm leading-6 text-gray-500">
                  Search for attractions, landmarks and places you want
                  to explore.
                </p>
              </div>
            </div>

            <div className="relative mt-6 max-w-3xl">
              <div className="flex items-center gap-3 rounded-2xl border border-gray-200 bg-white px-5 py-4 shadow-sm focus-within:border-blue-400 focus-within:ring-4 focus-within:ring-blue-100">
                <Search className="shrink-0 text-blue-500" size={21} />

                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search destinations, attractions, landmarks..."
                  className="w-full bg-transparent text-sm text-gray-900 outline-none placeholder:text-gray-400 sm:text-base"
                />

                {searching && (
                  <div className="h-5 w-5 shrink-0 animate-spin rounded-full border-2 border-blue-100 border-t-blue-500" />
                )}

                {query && !searching && (
                  <button
                    onClick={() => {
                      setQuery("");
                      setSuggestions([]);
                    }}
                    aria-label="Clear search"
                    className="text-gray-400 hover:text-gray-700"
                  >
                    <X size={19} />
                  </button>
                )}
              </div>

              {suggestions.length > 0 && (
                <div className="absolute z-30 mt-3 max-h-80 w-full overflow-y-auto rounded-2xl border border-gray-100 bg-white shadow-xl">
                  <div className="border-b border-gray-100 px-5 py-3">
                    <p className="text-xs font-semibold uppercase tracking-wider text-gray-400">
                      Search results
                    </p>
                  </div>

                  {suggestions.map((place) => (
                    <button
                      key={place.placeId}
                      type="button"
                      disabled={addingId === place.placeId}
                      onClick={() => handleAddDestination(place)}
                      className="flex w-full items-center justify-between gap-4 border-b border-gray-50 px-5 py-4 text-left transition last:border-0 hover:bg-blue-50/70 disabled:opacity-50"
                    >
                      <div className="flex min-w-0 items-center gap-4">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-500">
                          <MapPin size={19} />
                        </div>

                        <div className="min-w-0">
                          <p className="truncate font-semibold text-gray-900">
                            {place.mainText}
                          </p>
                          <p className="mt-1 truncate text-xs text-gray-500">
                            {place.secondaryText}
                          </p>
                        </div>
                      </div>

                      {addingId === place.placeId ? (
                        <span className="shrink-0 text-xs font-semibold text-blue-500">
                          Adding...
                        </span>
                      ) : (
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-500">
                          <Plus size={19} />
                        </div>
                      )}
                    </button>
                  ))}
                </div>
              )}

              {searchError && (
                <p className="mt-3 text-sm text-red-500">{searchError}</p>
              )}

              {query.trim().length >= 2 &&
                !searching &&
                !searchError &&
                suggestions.length === 0 && (
                  <p className="mt-3 text-sm text-gray-500">
                    No matching places found.
                  </p>
                )}
            </div>
          </section>

          {destinationError && (
            <div className="mt-6 flex items-start justify-between gap-4 rounded-xl border border-red-100 bg-red-50 p-4 text-sm text-red-600">
              <p>{destinationError}</p>
              <button
                onClick={() => setDestinationError("")}
                aria-label="Dismiss error"
                className="shrink-0"
              >
                <X size={17} />
              </button>
            </div>
          )}

          <section className="mt-14">
            <div className="mb-7 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <div>
                <h2 className="text-2xl font-bold tracking-tight text-gray-900">
                  Your destinations
                </h2>
                <p className="mt-2 text-sm text-gray-500">
                  Organize your stops and customize your travel priorities.
                </p>
              </div>

              <span className="inline-flex w-fit items-center gap-2 rounded-full border border-blue-100 bg-blue-50 px-4 py-2 text-sm font-semibold text-blue-600">
                <MapPin size={15} />
                {destinations.length} selected
              </span>
            </div>

            {destinations.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-gray-300 bg-white px-6 py-16 text-center shadow-sm">
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-50 text-blue-500">
                  <MapPin size={29} />
                </div>
                <h3 className="mt-5 text-lg font-bold text-gray-900">
                  No destinations selected yet
                </h3>
                <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-gray-500">
                  Start by searching for places you want to visit.
                  Your selected destinations will appear here.
                </p>
              </div>
            ) : (
              <div className="grid gap-6 md:grid-cols-2">
                {destinations.map((destination, index) => (
                  <article
                    key={destination.id}
                    className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm transition hover:-translate-y-1 hover:border-blue-200 hover:shadow-lg"
                  >
                    <div className="flex items-start justify-between gap-4 bg-gradient-to-r from-blue-50 to-indigo-50/60 p-5">
                      <div className="flex min-w-0 items-start gap-4">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 text-sm font-bold text-white">
                          {index + 1}
                        </div>
                        <div className="min-w-0">
                          <h3 className="truncate text-lg font-bold text-gray-900">
                            {destination.name}
                          </h3>
                          <p className="mt-1 line-clamp-2 text-xs leading-5 text-gray-500">
                            {destination.address}
                          </p>
                        </div>
                      </div>

                      <button
                        onClick={() =>
                          handleDeleteDestination(destination.id)
                        }
                        aria-label={`Remove ${destination.name}`}
                        title="Remove destination"
                        className="shrink-0 rounded-xl bg-white p-2.5 text-gray-400 shadow-sm transition hover:bg-red-50 hover:text-red-500"
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>

                    <div className="p-5">
                      <div className="flex items-center justify-between gap-4">
                        <label
                          htmlFor={`priority-${destination.id}`}
                          className="flex items-center gap-2 text-sm font-semibold text-gray-700"
                        >
                          <Star size={17} className="text-amber-500" />
                          Destination priority
                        </label>

                        <select
                          id={`priority-${destination.id}`}
                          value={destination.priority}
                          onChange={(e) =>
                            handleUpdateDestination(destination.id, {
                              priority: Number(e.target.value),
                            })
                          }
                          className="rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm font-medium text-gray-800 outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
                        >
                          {Array.from({ length: 11 }, (_, i) => (
                            <option key={i} value={i}>
                              {i} {i === 10 ? "(Highest)" : ""}
                            </option>
                          ))}
                        </select>
                      </div>

                      <label className="mt-5 flex cursor-pointer items-center justify-between rounded-xl border border-gray-100 bg-gray-50 p-4">
                        <span className="flex items-center gap-3">
                          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-white text-blue-500 shadow-sm">
                            <CheckCircle2 size={18} />
                          </div>
                          <span>
                            <span className="block text-sm font-semibold text-gray-800">
                              Must visit
                            </span>
                            <span className="mt-0.5 block text-xs text-gray-400">
                              Mark as a required destination
                            </span>
                          </span>
                        </span>

                        <input
                          type="checkbox"
                          checked={destination.required}
                          onChange={(e) =>
                            handleUpdateDestination(destination.id, {
                              required: e.target.checked,
                            })
                          }
                          className="h-4 w-4 accent-blue-500"
                        />
                      </label>

                      <div className="mt-5">
                        <label
                          htmlFor={`notes-${destination.id}`}
                          className="mb-2 block text-sm font-semibold text-gray-700"
                        >
                          Additional notes
                        </label>

                        <textarea
                          id={`notes-${destination.id}`}
                          key={`${destination.id}-${destination.notes ?? ""}`}
                          defaultValue={destination.notes ?? ""}
                          maxLength={500}
                          rows={3}
                          placeholder="Add preferences, reminders or special instructions..."
                          onBlur={(e) => {
                            const value = e.target.value.trim();

                            if (value !== (destination.notes ?? "")) {
                              handleUpdateDestination(destination.id, {
                                notes: value || null,
                              });
                            }
                          }}
                          className="w-full resize-none rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm leading-6 text-gray-900 outline-none focus:border-blue-400 focus:bg-white focus:ring-2 focus:ring-blue-100"
                        />

                        <p className="mt-1 text-right text-xs text-gray-400">
                          Maximum 500 characters
                        </p>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>

          <section className="mt-14 overflow-hidden rounded-3xl bg-gradient-to-r from-blue-600 to-indigo-600 shadow-xl shadow-blue-100/60">
            <div className="relative px-7 py-9 sm:px-10 sm:py-10">
              <div className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-white/10 blur-2xl" />

              <div className="relative flex flex-col justify-between gap-7 lg:flex-row lg:items-center">
                <div className="max-w-2xl">
                  <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/15 px-4 py-2 text-sm font-medium text-blue-50">
                    <Sparkles size={16} />
                    AI-POWERED ITINERARY PLANNING
                  </div>

                  {selectedItinerary ? (
                    <>
                      <h2 className="mt-5 text-2xl font-bold text-white sm:text-3xl">
                        Your itinerary is ready
                      </h2>
                      <p className="mt-3 text-sm leading-7 text-blue-100 sm:text-base">
                        Your selected travel style is saved. You can
                        continue viewing it or explore the other strategies.
                      </p>
                      <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-2 text-sm font-semibold text-white">
                        <CheckCircle2 size={16} />
                        {selectedItinerary.strategy.replaceAll("_", " ")}
                      </div>
                    </>
                  ) : hasValidItineraries ? (
                    <>
                      <h2 className="mt-5 text-2xl font-bold text-white sm:text-3xl">
                        Your itineraries are ready
                      </h2>
                      <p className="mt-3 text-sm leading-7 text-blue-100 sm:text-base">
                        Choose your preferred travel strategy to save
                        it as your selected itinerary.
                      </p>
                    </>
                  ) : (
                    <>
                      <h2 className="mt-5 text-2xl font-bold text-white sm:text-3xl">
                        {itineraries.some((item) => item.status === "OUTDATED")
                          ? "Your trip has changed"
                          : "Ready to plan your journey?"}
                      </h2>
                      <p className="mt-3 text-sm leading-7 text-blue-100 sm:text-base">
                        Generate personalized travel itineraries based
                        on your destinations, preferences and available time.
                      </p>
                    </>
                  )}
                </div>

                <div className="flex shrink-0 flex-col gap-3">
                  {hasValidItineraries ? (
                    <button
                      type="button"
                      onClick={openItineraries}
                      className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-7 py-4 font-bold text-blue-600 shadow-lg transition hover:-translate-y-0.5 hover:bg-blue-50"
                    >
                      <Eye size={18} />
                      {selectedItinerary
                        ? "View selected itinerary"
                        : "Choose itinerary style"}
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={destinations.length < 2 || generating}
                      onClick={handleGenerateItineraries}
                      className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-7 py-4 font-bold text-blue-600 shadow-lg transition hover:-translate-y-0.5 hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {generating ? (
                        <>
                          <RefreshCw size={18} className="animate-spin" />
                          Generating...
                        </>
                      ) : (
                        <>
                          Generate itineraries
                          <ArrowLeft size={18} className="rotate-180" />
                        </>
                      )}
                    </button>
                  )}

                  <p className="text-center text-xs text-blue-100">
                    {destinations.length < 2
                      ? `Add ${2 - destinations.length} more destination${2 - destinations.length === 1 ? "" : "s"} to continue`
                      : `${destinations.length} destinations ready`}
                  </p>
                </div>
              </div>

              {generationError && (
                <div className="relative mt-7 flex items-start justify-between gap-4 rounded-xl border border-red-200/30 bg-red-500/20 p-4 text-sm text-white">
                  <p>{generationError}</p>
                  <button
                    onClick={() => setGenerationError("")}
                    aria-label="Dismiss error"
                    className="shrink-0"
                  >
                    <X size={18} />
                  </button>
                </div>
              )}
            </div>
          </section>
        </div>
      </main>
    </AppLayout>
  );
}