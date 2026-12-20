export interface QuietHoursConfig {
  enabled: boolean;
  startHour: number;
  endHour: number;
}

/**
 * Computes an adaptive pause (ms) when push providers return HTTP 429.
 */
export function computeAdaptivePauseMs(consecutiveRateLimits: number): number {
  if (consecutiveRateLimits <= 0) return 0;
  return Math.min(250 * Math.pow(2, consecutiveRateLimits - 1), 4000);
}

/**
 * Determines whether `now` falls inside the subscriber's local quiet hours.
 * Supports overnight wrap-around ranges (e.g. 22 -> 8) and same-day ranges (e.g. 13 -> 15).
 */
export function isInsideQuietHours(
  timezone: string | undefined,
  quietHours: QuietHoursConfig | undefined,
  now = new Date()
): boolean {
  if (!quietHours?.enabled || !timezone) {
    return false;
  }

  let localHour: number;
  try {
    const formatted = new Intl.DateTimeFormat("en-US", {
      timeZone: timezone,
      hour: "numeric",
      hour12: false,
    }).format(now);
    localHour = Number(formatted) % 24;
    if (Number.isNaN(localHour)) return false;
  } catch {
    return false;
  }

  const start = Math.max(0, Math.min(23, quietHours.startHour));
  const end = Math.max(0, Math.min(23, quietHours.endHour));

  if (start === end) return false;
  if (start < end) {
    return localHour >= start && localHour < end;
  }
  // Overnight wrap (e.g. 22 -> 8)
  return localHour >= start || localHour < end;
}
