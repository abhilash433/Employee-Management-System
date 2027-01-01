import { env } from '../config/env';

/**
 * Formats a Date into YYYY-MM-DD in the configured server timezone (APP_TIMEZONE).
 */
export function formatWorkDate(date: Date, timeZone = env.appTimezone): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);

  const year = parts.find((p) => p.type === 'year')?.value;
  const month = parts.find((p) => p.type === 'month')?.value;
  const day = parts.find((p) => p.type === 'day')?.value;

  return `${year}-${month}-${day}`;
}

/**
 * Returns the current YYYY-MM string in the configured server timezone.
 */
export function getCurrentMonth(date = new Date(), timeZone = env.appTimezone): string {
  return formatWorkDate(date, timeZone).slice(0, 7);
}

/**
 * Computes elapsed seconds between two dates (clamped to >= 0).
 */
export function calculateDurationSeconds(start: Date, end: Date): number {
  const diffMs = end.getTime() - start.getTime();
  return Math.max(0, Math.floor(diffMs / 1000));
}

/**
 * Converts seconds into hours rounded to 2 decimal places.
 */
export function secondsToHours(totalSeconds: number): number {
  return Number((totalSeconds / 3600).toFixed(2));
}

/**
 * Formats seconds as human-readable "Xh Ym" (or "< 1m" for short completed sessions).
 */
export function formatDuration(totalSeconds: number): string {
  const safeSeconds = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(safeSeconds / 3600);
  const minutes = Math.floor((safeSeconds % 3600) / 60);

  if (hours === 0 && minutes === 0 && safeSeconds > 0) {
    return `${safeSeconds}s`;
  }
  return `${hours}h ${minutes}m`;
}
