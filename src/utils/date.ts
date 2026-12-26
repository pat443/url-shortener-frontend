export const LJUBLJANA_TIME_ZONE = 'Europe/Ljubljana';

function pad2(value: number): string {
  return String(value).padStart(2, '0');
}

function getTimeZoneOffsetMs(date: Date, timeZone: string): number {
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  });
  const values: Record<string, number> = {};
  for (const part of formatter.formatToParts(date)) {
    if (part.type !== 'literal') {
      values[part.type] = Number(part.value);
    }
  }
  const asUtc = Date.UTC(
    values.year,
    values.month - 1,
    values.day,
    values.hour,
    values.minute,
    values.second,
  );
  const truncatedToSeconds = Math.floor(date.getTime() / 1000) * 1000;
  return asUtc - truncatedToSeconds;
}

function ljubljanaWallTimeToUtc(
  year: number,
  month: number,
  day: number,
  hour: number,
  minute: number,
  second = 0,
  millisecond = 0,
): Date {
  const wallAsUtc = Date.UTC(year, month - 1, day, hour, minute, second, millisecond);
  let offset = getTimeZoneOffsetMs(new Date(wallAsUtc), LJUBLJANA_TIME_ZONE);
  let utcMillis = wallAsUtc - offset;
  const secondOffset = getTimeZoneOffsetMs(new Date(utcMillis), LJUBLJANA_TIME_ZONE);
  if (secondOffset !== offset) {
    offset = secondOffset;
    utcMillis = wallAsUtc - offset;
  }
  return new Date(utcMillis);
}

interface LocalDateTimeParts {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
}

function parseLocalDateTimeInput(value: string): LocalDateTimeParts | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(value);
  if (!match) {
    return null;
  }
  return {
    year: Number(match[1]),
    month: Number(match[2]),
    day: Number(match[3]),
    hour: Number(match[4]),
    minute: Number(match[5]),
  };
}

function parseDateOnly(value: string): { year: number; month: number; day: number } | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) {
    return null;
  }
  return { year: Number(match[1]), month: Number(match[2]), day: Number(match[3]) };
}

/** Formats an ISO 8601 UTC string in Europe/Ljubljana (S-12). */
export function formatDateTimeLjubljana(isoUtc: string): string {
  const date = new Date(isoUtc);
  if (Number.isNaN(date.getTime())) {
    return isoUtc;
  }

  return new Intl.DateTimeFormat('sl-SI', {
    timeZone: LJUBLJANA_TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).format(date);
}

export function formatDateLjubljana(isoUtc: string): string {
  const date = new Date(isoUtc);
  if (Number.isNaN(date.getTime())) {
    return isoUtc;
  }
  return new Intl.DateTimeFormat('sl-SI', {
    timeZone: LJUBLJANA_TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
}

/** Converts a Europe/Ljubljana LOCAL datetime input (YYYY-MM-DDTHH:mm) to UTC ISO (S-12). */
export function ljubljanaLocalInputToUtcIso(value: string): string {
  const parts = parseLocalDateTimeInput(value);
  if (!parts) {
    throw new Error('Neveljaven datum in čas.');
  }
  const date = ljubljanaWallTimeToUtc(parts.year, parts.month, parts.day, parts.hour, parts.minute);
  if (Number.isNaN(date.getTime())) {
    throw new Error('Neveljaven datum in čas.');
  }
  return date.toISOString();
}

/** Converts an API ISO UTC timestamp to a datetime-local value shown in Europe/Ljubljana. */
export function utcIsoToLjubljanaLocalInput(isoUtc: string): string {
  const date = new Date(isoUtc);
  if (Number.isNaN(date.getTime())) {
    return '';
  }
  const offset = getTimeZoneOffsetMs(date, LJUBLJANA_TIME_ZONE);
  const local = new Date(date.getTime() + offset);
  return `${local.getUTCFullYear()}-${pad2(local.getUTCMonth() + 1)}-${pad2(local.getUTCDate())}T${pad2(
    local.getUTCHours(),
  )}:${pad2(local.getUTCMinutes())}`;
}

export function ljubljanaDayStartUtcIso(dateOnly: string): string {
  const parts = parseDateOnly(dateOnly);
  if (!parts) {
    throw new Error('Neveljaven datum.');
  }
  return ljubljanaWallTimeToUtc(parts.year, parts.month, parts.day, 0, 0, 0, 0).toISOString();
}

export function ljubljanaDayEndUtcIso(dateOnly: string): string {
  const parts = parseDateOnly(dateOnly);
  if (!parts) {
    throw new Error('Neveljaven datum.');
  }
  return ljubljanaWallTimeToUtc(parts.year, parts.month, parts.day, 23, 59, 59, 999).toISOString();
}

export function getTodayLjubljanaDateString(now: Date = new Date()): string {
  const values: Record<string, number> = {};
  for (const part of new Intl.DateTimeFormat('en-US', {
    timeZone: LJUBLJANA_TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now)) {
    if (part.type !== 'literal') {
      values[part.type] = Number(part.value);
    }
  }
  return `${values.year}-${pad2(values.month)}-${pad2(values.day)}`;
}

export function addDaysToDateString(dateOnly: string, days: number): string {
  const parts = parseDateOnly(dateOnly);
  if (!parts) {
    return dateOnly;
  }
  const shifted = new Date(Date.UTC(parts.year, parts.month - 1, parts.day + days));
  return `${shifted.getUTCFullYear()}-${pad2(shifted.getUTCMonth() + 1)}-${pad2(shifted.getUTCDate())}`;
}

/** Formats a YYYY-MM-DD stats bucket label as DD. MM. */
export function formatDayMonth(dateOnly: string): string {
  const parts = parseDateOnly(dateOnly);
  if (!parts) {
    return dateOnly;
  }
  return `${pad2(parts.day)}. ${pad2(parts.month)}.`;
}
