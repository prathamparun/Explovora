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

export default function TripDetails() {
  const { tripId } = useParams<{ tripId: string }>();
  const navigate = useNavigate();

  const [trip, setTrip] = useState<Trip | null>(null);
  const [destinations, setDestinations] = useState<Destination[]>([]);
  const [suggestions, setSuggestions] = useState<PlaceSuggestion[]>([]);

  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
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
    setError("");

    try {
      const [tripData, destinationData] = await Promise.all([
        fetchTrip(tripId),
        fetchDestinations(tripId),
      ]);

      setTrip(tripData);
      setDestinations(destinationData);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load trip.",
      );
    } finally {
      setLoading(false);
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
      const result = await planTrip(tripId);
  
      if (result.itineraries.length === 0) {
        setGenerationError(
            result.failures.map((failure) => failure.reason).join(". ") ||
            "No feasible itineraries could be generated.",
        );
        return;
      }
  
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
    } catch (err) {
      setDestinationError(
        err instanceof Error ? err.message : "Unable to update destination.",
      );

      await loadTrip();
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

  if (error || !trip) {
    return (
      <AppLayout>
        <main className="mx-auto max-w-7xl px-6 py-16">
          <p className="text-red-600">
            {error || "Trip not found."}
          </p>

          <Link
            to="/dashboard"
            className="mt-4 inline-block font-semibold text-blue-500"
          >
            Return to dashboard
          </Link>
        </main>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <main className="mx-auto max-w-7xl px-6 py-10">
        <button
          onClick={() => navigate("/dashboard")}
          className="mb-7 flex items-center gap-2 text-sm font-medium text-gray-500 hover:text-blue-500"
        >
          <ArrowLeft size={17} />
          Back to trips
        </button>

        <div className="flex flex-col justify-between gap-5 border-b border-gray-200 pb-8 md:flex-row md:items-center">
          <div>
            <p className="text-sm font-semibold text-blue-500">
              TRIP WORKSPACE
            </p>

            <h1 className="mt-2 text-3xl font-bold text-gray-900">
              {trip.name}
            </h1>

            <p className="mt-2 text-gray-500">
              Manage your destinations and prepare your itinerary.
            </p>
          </div>

          <div className="rounded-xl bg-blue-50 px-5 py-4">
            <p className="text-sm text-blue-600">
              Selected destinations
            </p>

            <p className="mt-1 text-2xl font-bold text-gray-900">
              {destinations.length}
            </p>
          </div>
        </div>

        <section className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-gray-200 p-5">
            <CalendarDays className="text-blue-500" size={20} />
            <p className="mt-3 text-xs text-gray-500">Travel dates</p>
            <p className="mt-1 text-sm font-semibold text-gray-900">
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

          <div className="rounded-xl border border-gray-200 p-5">
            <Clock className="text-blue-500" size={20} />
            <p className="mt-3 text-xs text-gray-500">Daily schedule</p>
            <p className="mt-1 text-sm font-semibold text-gray-900">
              {trip.startTime} – {trip.endTime}
            </p>
          </div>

          <div className="rounded-xl border border-gray-200 p-5">
            <Users className="text-blue-500" size={20} />
            <p className="mt-3 text-xs text-gray-500">Group size</p>
            <p className="mt-1 text-sm font-semibold text-gray-900">
              {trip.groupSize}{" "}
              {trip.groupSize === 1 ? "traveller" : "travellers"}
            </p>
          </div>

          <div className="rounded-xl border border-gray-200 p-5">
            <MapPin className="text-blue-500" size={20} />
            <p className="mt-3 text-xs text-gray-500">Transportation</p>
            <p className="mt-1 text-sm font-semibold text-gray-900">
              {trip.transportationMode}
            </p>
          </div>
        </section>

        <section className="mt-12">
          <div>
            <h2 className="text-xl font-bold text-gray-900">
              Add destinations
            </h2>

            <p className="mt-2 text-sm text-gray-500">
              Search for attractions, landmarks and places you want to visit.
            </p>
          </div>

          <div className="relative mt-5 max-w-2xl">
            <div className="flex items-center gap-3 rounded-xl border border-gray-300 bg-white px-4 py-3 focus-within:border-blue-400 focus-within:ring-2 focus-within:ring-blue-100">
              <Search className="shrink-0 text-gray-400" size={20} />

              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search destinations..."
                className="w-full bg-transparent text-gray-900 outline-none placeholder:text-gray-400"
              />

              {query && (
                <button
                  onClick={() => {
                    setQuery("");
                    setSuggestions([]);
                  }}
                  aria-label="Clear search"
                  className="text-gray-400 hover:text-gray-700"
                >
                  <X size={18} />
                </button>
              )}
            </div>

            {searching && (
              <p className="mt-2 text-sm text-gray-500">
                Searching places...
              </p>
            )}

            {searchError && (
              <p className="mt-2 text-sm text-red-600">
                {searchError}
              </p>
            )}

            {suggestions.length > 0 && (
              <div className="absolute z-10 mt-2 max-h-80 w-full overflow-y-auto rounded-xl border border-gray-200 bg-white shadow-lg">
                {suggestions.map((place) => (
                  <button
                    key={place.placeId}
                    type="button"
                    disabled={addingId === place.placeId}
                    onClick={() => handleAddDestination(place)}
                    className="flex w-full items-center justify-between border-b border-gray-100 px-4 py-4 text-left transition last:border-0 hover:bg-blue-50 disabled:opacity-50"
                  >
                    <div className="flex items-start gap-3">
                      <MapPin
                        size={19}
                        className="mt-1 shrink-0 text-blue-500"
                      />

                      <div>
                        <p className="font-medium text-gray-900">
                          {place.mainText}
                        </p>

                        <p className="mt-1 text-xs text-gray-500">
                          {place.secondaryText}
                        </p>
                      </div>
                    </div>

                    {addingId === place.placeId ? (
                      <span className="text-xs text-blue-500">
                        Adding...
                      </span>
                    ) : (
                      <Plus size={19} className="text-blue-500" />
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>

          {query.trim().length >= 2 &&
            !searching &&
            !searchError &&
            suggestions.length === 0 && (
              <p className="mt-3 text-sm text-gray-500">
                No matching places found.
              </p>
            )}
        </section>

        {destinationError && (
          <div className="mt-6 flex items-center justify-between rounded-lg bg-red-50 p-4 text-sm text-red-600">
            {destinationError}
            <button
              onClick={() => setDestinationError("")}
              aria-label="Dismiss error"
            >
              <X size={17} />
            </button>
          </div>
        )}

        <section className="mt-12">
          <div className="mb-6 flex items-center justify-between">
            <div>
              <h2 className="text-xl font-bold text-gray-900">
                Your destinations
              </h2>

              <p className="mt-1 text-sm text-gray-500">
                Set priorities and identify places you must visit.
              </p>
            </div>

            <span className="text-sm font-medium text-gray-500">
              {destinations.length} selected
            </span>
          </div>

          {destinations.length === 0 ? (
            <div className="rounded-xl border border-dashed border-gray-300 px-6 py-16 text-center">
              <MapPin
                size={30}
                className="mx-auto text-blue-400"
              />

              <h3 className="mt-4 font-semibold text-gray-900">
                No destinations selected
              </h3>

              <p className="mt-2 text-sm text-gray-500">
                Search above to add places to your trip.
              </p>
            </div>
          ) : (
            <div className="grid gap-5 md:grid-cols-2">
              {destinations.map((destination, index) => (
                <div
                  key={destination.id}
                  className="rounded-xl border border-gray-200 p-5 transition hover:border-blue-200"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex min-w-0 items-start gap-3">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-sm font-semibold text-blue-600">
                        {index + 1}
                      </div>

                      <div className="min-w-0">
                        <h3 className="font-semibold text-gray-900">
                          {destination.name}
                        </h3>

                        <p className="mt-1 text-sm text-gray-500">
                          {destination.address}
                        </p>
                      </div>
                    </div>

                    <button
                      onClick={() =>
                        handleDeleteDestination(destination.id)
                      }
                      aria-label={`Remove ${destination.name}`}
                      className="shrink-0 rounded-lg p-2 text-gray-400 transition hover:bg-red-50 hover:text-red-500"
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>

                  <div className="mt-5 border-t border-gray-100 pt-4">
                    <div className="flex items-center justify-between">
                      <label
                        htmlFor={`priority-${destination.id}`}
                        className="flex items-center gap-2 text-sm font-medium text-gray-700"
                      >
                        <Star size={16} className="text-blue-500" />
                        Priority
                      </label>

                      <select
                        id={`priority-${destination.id}`}
                        value={destination.priority}
                        onChange={(e) =>
                          handleUpdateDestination(destination.id, {
                            priority: Number(e.target.value),
                          })
                        }
                        className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-400"
                      >
                        {Array.from({ length: 11 }, (_, i) => (
                          <option key={i} value={i}>
                            {i} {i === 10 ? "(Highest)" : ""}
                          </option>
                        ))}
                      </select>
                    </div>

                    <label className="mt-4 flex cursor-pointer items-center justify-between rounded-lg bg-gray-50 p-3">
                      <span className="flex items-center gap-2 text-sm font-medium text-gray-700">
                        <CheckCircle2 size={17} className="text-blue-500" />
                        Must visit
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

                    <div className="mt-4">
                      <label
                        htmlFor={`notes-${destination.id}`}
                        className="mb-2 block text-sm font-medium text-gray-700"
                      >
                        Notes
                      </label>

                      <textarea
                        id={`notes-${destination.id}`}
                        key={`${destination.id}-${destination.notes ?? ""}`}
                        defaultValue={destination.notes ?? ""}
                        maxLength={500}
                        rows={2}
                        placeholder="Add preferences or reminders..."
                        onBlur={(e) => {
                          const value = e.target.value.trim();

                          if (value !== (destination.notes ?? "")) {
                            handleUpdateDestination(destination.id, {
                              notes: value || null,
                            });
                          }
                        }}
                        className="w-full resize-none rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="mt-12 rounded-2xl border border-blue-100 bg-blue-50/50 p-6 sm:p-8">
          <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-xl font-bold text-gray-900">
                Ready to plan your journey?
              </h2>

              <p className="mt-2 text-sm text-gray-600">
                Add at least two destinations to generate optimized itineraries.
              </p>
            </div>
            {generationError && (
            <div className="mt-4 rounded-lg bg-red-50 p-4 text-sm text-red-600">
                {generationError}
            </div>
            )}

            <button
                type="button"
                disabled={destinations.length < 2 || generating}
                onClick={handleGenerateItineraries}
                className="rounded-lg bg-blue-400 px-6 py-3 font-semibold text-white transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
                >
                {generating ? "Generating itineraries..." : "Generate itineraries"}
            </button>
            </div>
        </section>
      </main>
    </AppLayout>
  );
}