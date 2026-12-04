import type { OptimizationDestination } from "./optimization.types";

export class ConstraintError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ConstraintError";
  }
}

interface OpeningHoursPoint {
  day?: number;
  hour?: number;
  minute?: number;
  date?: {
    year: number;
    month: number;
    day: number;
  };
}

interface OpeningHoursPeriod {
  open?: OpeningHoursPoint;
  close?: OpeningHoursPoint;
}

interface OpeningHoursData {
  periods?: OpeningHoursPeriod[];
}

interface OpeningInterval {
  start: number;
  end: number;
}

const MINUTES_PER_DAY = 1440;
const MINUTES_PER_WEEK = 10080;

export function formatTime(totalMinutes: number): string {
  if (
    !Number.isInteger(totalMinutes) ||
    totalMinutes < 0 ||
    totalMinutes >= MINUTES_PER_DAY
  ) {
    throw new ConstraintError("Invalid time value");
  }

  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
}

export function parseTime(time: string): number {
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) {
    throw new ConstraintError("Invalid time format");
  }

  const [hours, minutes] = time.split(":").map(Number);

  return hours * 60 + minutes;
}

export function getTripDates(
  startDate: Date,
  endDate: Date,
): Date[] {
  if (
    Number.isNaN(startDate.getTime()) ||
    Number.isNaN(endDate.getTime()) ||
    endDate < startDate
  ) {
    throw new ConstraintError("Invalid trip date range");
  }

  const dates: Date[] = [];
  const current = new Date(startDate);

  current.setUTCHours(0, 0, 0, 0);

  const end = new Date(endDate);
  end.setUTCHours(0, 0, 0, 0);

  while (current <= end) {
    dates.push(new Date(current));
    current.setUTCDate(current.getUTCDate() + 1);
  }

  return dates;
}

function isValidPoint(
  point: OpeningHoursPoint | undefined,
): point is OpeningHoursPoint {
  if (!point) {
    return false;
  }

  return (
    Number.isInteger(point.day) &&
    point.day! >= 0 &&
    point.day! <= 6 &&
    Number.isInteger(point.hour) &&
    point.hour! >= 0 &&
    point.hour! <= 23 &&
    Number.isInteger(point.minute ?? 0) &&
    (point.minute ?? 0) >= 0 &&
    (point.minute ?? 0) <= 59
  );
}

function getPointMinutes(point: OpeningHoursPoint): number {
  return (
    point.day! * MINUTES_PER_DAY +
    point.hour! * 60 +
    (point.minute ?? 0)
  );
}

function getOpeningIntervals(
  openingHours: unknown,
): OpeningInterval[] | null {
  if (
    !openingHours ||
    typeof openingHours !== "object" ||
    !("periods" in openingHours)
  ) {
    return null;
  }

  const data = openingHours as OpeningHoursData;

  if (!Array.isArray(data.periods) || data.periods.length === 0) {
    return null;
  }

  const intervals: OpeningInterval[] = [];

  for (const period of data.periods) {
    if (!isValidPoint(period.open)) {
      return null;
    }

    const start = getPointMinutes(period.open);

    if (!period.close) {
      intervals.push({
        start,
        end: start + MINUTES_PER_DAY,
      });

      continue;
    }

    if (!isValidPoint(period.close)) {
      return null;
    }

    let end = getPointMinutes(period.close);

    if (end <= start) {
      end += MINUTES_PER_WEEK;
    }

    intervals.push({ start, end });
  }

  return intervals;
}

function normalizeWeeklyMinute(value: number): number {
  return ((value % MINUTES_PER_WEEK) + MINUTES_PER_WEEK) %
    MINUTES_PER_WEEK;
}

function isVisitCovered(
  arrival: number,
  departure: number,
  intervals: OpeningInterval[],
): boolean {
  const normalizedArrival = normalizeWeeklyMinute(arrival);
  const normalizedDeparture =
    normalizedArrival + (departure - arrival);

  return intervals.some((interval) => {
    const start = interval.start;
    const end = interval.end;

    for (const offset of [
      -MINUTES_PER_WEEK,
      0,
      MINUTES_PER_WEEK,
    ]) {
      const adjustedStart = start + offset;
      const adjustedEnd = end + offset;

      if (
        normalizedArrival >= adjustedStart &&
        normalizedDeparture <= adjustedEnd
      ) {
        return true;
      }
    }

    return false;
  });
}

export function isOpenDuringVisit(
  destination: OptimizationDestination,
  date: Date,
  arrivalMinutes: number,
  departureMinutes: number,
): boolean {
  if (
    Number.isNaN(date.getTime()) ||
    !Number.isFinite(arrivalMinutes) ||
    !Number.isFinite(departureMinutes) ||
    arrivalMinutes < 0 ||
    departureMinutes <= arrivalMinutes
  ) {
    return false;
  }

  const intervals = getOpeningIntervals(destination.openingHours);

  if (!intervals) {
    return false;
  }

  const day = date.getUTCDay();

  const absoluteArrival =
    day * MINUTES_PER_DAY + arrivalMinutes;

  const absoluteDeparture =
    day * MINUTES_PER_DAY + departureMinutes;

  return isVisitCovered(
    absoluteArrival,
    absoluteDeparture,
    intervals,
  );
}

export function isWithinDailySchedule(
  arrivalMinutes: number,
  departureMinutes: number,
  startTime: string,
  endTime: string,
): boolean {
  try {
    const start = parseTime(startTime);
    const end = parseTime(endTime);

    return (
      arrivalMinutes >= start &&
      departureMinutes <= end &&
      departureMinutes > arrivalMinutes
    );
  } catch {
    return false;
  }
}