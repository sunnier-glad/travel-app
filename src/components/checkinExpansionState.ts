export const CHECKIN_EXPANDED_MONTHS_STORAGE_KEY = "xintu.checkins.expandedMonths";

export function parseStoredExpandedMonths(rawValue: string | null) {
  if (!rawValue) return null;

  try {
    const parsed = JSON.parse(rawValue);
    if (!Array.isArray(parsed)) return null;
    return parsed.filter((value): value is string => typeof value === "string");
  } catch {
    return null;
  }
}

export function buildInitialExpandedMonths(monthKeys: string[], storedMonthKeys: string[] | null) {
  if (storedMonthKeys) {
    return new Set(storedMonthKeys.filter((key) => monthKeys.includes(key)));
  }

  return new Set(monthKeys.slice(0, 2));
}

export function toggleExpandedMonth(current: Set<string>, monthKey: string) {
  const next = new Set(current);
  if (next.has(monthKey)) {
    next.delete(monthKey);
  } else {
    next.add(monthKey);
  }
  return next;
}

export function serializeExpandedMonths(expandedMonths: Set<string>) {
  return JSON.stringify([...expandedMonths]);
}
