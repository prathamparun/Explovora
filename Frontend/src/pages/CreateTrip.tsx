import { useState } from "react";
import { ArrowLeft, CalendarDays, Clock, Users } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import AppLayout from "../components/AppLayout";
import { createTrip } from "../api/tripApi";
import type {
  CreateTripInput,
  TransportationMode,
  TravelStyle,
} from "../types/trip";

const initialForm: CreateTripInput = {
  name: "",
  startDate: "",
  endDate: "",
  startTime: "09:00",
  endTime: "18:00",
  transportationMode: "DRIVING",
  groupSize: 1,
  travelStyle: "BALANCED",
};

export default function CreateTrip() {
  const navigate = useNavigate();

  const [form, setForm] = useState<CreateTripInput>(initialForm);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  function updateField<K extends keyof CreateTripInput>(
    field: K,
    value: CreateTripInput[K],
  ) {
    setForm((current) => ({
      ...current,
      [field]: value,
    }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    if (form.endDate < form.startDate) {
      setError("End date must be on or after the start date.");
      return;
    }

    if (form.endTime <= form.startTime) {
      setError("End time must be later than start time.");
      return;
    }

    setSubmitting(true);

    try {
      const trip = await createTrip(form);
      navigate(`/trips/${trip.id}`);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to create trip.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  const inputClass =
    "w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-gray-900 outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-100";

  const labelClass = "mb-2 block text-sm font-medium text-gray-800";

  return (
    <AppLayout>
      <main className="mx-auto max-w-3xl px-6 py-12">
        <Link
          to="/dashboard"
          className="inline-flex items-center gap-2 text-sm font-medium text-gray-500 hover:text-blue-500"
        >
          <ArrowLeft size={17} />
          Back to trips
        </Link>

        <div className="mt-8">
          <p className="text-sm font-semibold text-blue-500">
            NEW JOURNEY
          </p>

          <h1 className="mt-2 text-3xl font-bold text-gray-900">
            Create your trip
          </h1>

          <p className="mt-2 text-gray-500">
            Configure your journey before selecting destinations.
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="mt-8 space-y-8 rounded-2xl border border-gray-200 p-6 sm:p-8"
        >
          <section>
            <h2 className="text-lg font-semibold text-gray-900">
              Basic information
            </h2>

            <div className="mt-5">
              <label className={labelClass}>Trip name</label>

              <input
                type="text"
                required
                maxLength={100}
                value={form.name}
                onChange={(e) => updateField("name", e.target.value)}
                placeholder="e.g. Exploring Delhi"
                className={inputClass}
              />
            </div>
          </section>

          <section>
            <div className="flex items-center gap-2">
              <CalendarDays size={19} className="text-blue-500" />
              <h2 className="text-lg font-semibold text-gray-900">
                Travel dates
              </h2>
            </div>

            <div className="mt-5 grid gap-5 sm:grid-cols-2">
              <div>
                <label className={labelClass}>Start date</label>

                <input
                  type="date"
                  required
                  value={form.startDate}
                  onChange={(e) => updateField("startDate", e.target.value)}
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>End date</label>

                <input
                  type="date"
                  required
                  min={form.startDate || undefined}
                  value={form.endDate}
                  onChange={(e) => updateField("endDate", e.target.value)}
                  className={inputClass}
                />
              </div>
            </div>
          </section>

          <section>
            <div className="flex items-center gap-2">
              <Clock size={19} className="text-blue-500" />
              <h2 className="text-lg font-semibold text-gray-900">
                Daily schedule
              </h2>
            </div>

            <div className="mt-5 grid gap-5 sm:grid-cols-2">
              <div>
                <label className={labelClass}>Day starts at</label>

                <input
                  type="time"
                  required
                  value={form.startTime}
                  onChange={(e) => updateField("startTime", e.target.value)}
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>Day ends at</label>

                <input
                  type="time"
                  required
                  value={form.endTime}
                  onChange={(e) => updateField("endTime", e.target.value)}
                  className={inputClass}
                />
              </div>
            </div>
          </section>

          <section>
            <div className="flex items-center gap-2">
              <Users size={19} className="text-blue-500" />
              <h2 className="text-lg font-semibold text-gray-900">
                Travel preferences
              </h2>
            </div>

            <div className="mt-5 grid gap-5 sm:grid-cols-2">
              <div>
                <label className={labelClass}>Group size</label>

                <input
                  type="number"
                  required
                  min={1}
                  max={50}
                  value={form.groupSize}
                  onChange={(e) =>
                    updateField("groupSize", Number(e.target.value))
                  }
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>Transportation</label>

                <select
                  value={form.transportationMode}
                  onChange={(e) =>
                    updateField(
                      "transportationMode",
                      e.target.value as TransportationMode,
                    )
                  }
                  className={inputClass}
                >
                 <option value="DRIVING">Driving</option>
                </select>
              </div>
            </div>

            <div className="mt-5">
              <label className={labelClass}>Travel style</label>

              <div className="grid gap-3 sm:grid-cols-3">
                {(
                  [
                    {
                      value: "RELAXED",
                      title: "Relaxed",
                      description: "Fewer stops, more time.",
                    },
                    {
                      value: "BALANCED",
                      title: "Balanced",
                      description: "A mix of exploration and comfort.",
                    },
                    {
                      value: "MAXIMUM_COVERAGE",
                      title: "Maximum Coverage",
                      description: "Explore as much as possible.",
                    },
                  ] as {
                    value: TravelStyle;
                    title: string;
                    description: string;
                  }[]
                ).map((style) => (
                  <button
                    key={style.value}
                    type="button"
                    onClick={() => updateField("travelStyle", style.value)}
                    className={`rounded-xl border p-4 text-left transition ${
                      form.travelStyle === style.value
                        ? "border-blue-400 bg-blue-50 ring-1 ring-blue-400"
                        : "border-gray-200 hover:border-blue-200"
                    }`}
                  >
                    <span className="block font-semibold text-gray-900">
                      {style.title}
                    </span>

                    <span className="mt-1 block text-xs leading-5 text-gray-500">
                      {style.description}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </section>

          {error && (
            <div className="rounded-lg bg-red-50 p-4 text-sm text-red-600">
              {error}
            </div>
          )}

          <div className="flex flex-col-reverse gap-3 border-t border-gray-100 pt-6 sm:flex-row sm:justify-end">
            <Link
              to="/dashboard"
              className="rounded-lg border border-gray-300 px-6 py-3 text-center font-medium text-gray-700 hover:bg-gray-50"
            >
              Cancel
            </Link>

            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-blue-400 px-7 py-3 font-semibold text-white transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? "Creating trip..." : "Create trip"}
            </button>
          </div>
        </form>
      </main>
    </AppLayout>
  );
}