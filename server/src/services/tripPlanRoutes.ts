export type StoredRouteMode = "driving" | "walking" | "transit" | "mixed";

export type StoredRouteStopType = "start" | "transport" | "spot" | "food" | "stay" | "other";

export type StoredRouteResolutionStatus = "pending" | "resolved" | "failed";

export interface StoredRouteStop {
  id: string;
  dayIndex: number;
  order: number;
  name: string;
  type: StoredRouteStopType;
  description: string;
  amapPoiId: string;
  longitude: number | null;
  latitude: number | null;
  resolvedAddress: string;
  resolutionStatus: StoredRouteResolutionStatus;
}

export interface StoredRouteSegment {
  id: string;
  fromStopId: string;
  toStopId: string;
  mode: StoredRouteMode;
  status: "line" | "planned" | "failed";
  polyline: string[];
  distanceText: string;
  durationText: string;
}

const ROUTE_STOP_TYPES: StoredRouteStopType[] = ["start", "transport", "spot", "food", "stay", "other"];
const ROUTE_RESOLUTION_STATUSES: StoredRouteResolutionStatus[] = ["pending", "resolved", "failed"];
const ROUTE_SEGMENT_MODES: StoredRouteMode[] = ["driving", "walking", "transit", "mixed"];
const ROUTE_SEGMENT_STATUSES: StoredRouteSegment["status"][] = ["line", "planned", "failed"];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function asString(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function asNullableNumber(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function asNonNegativeInteger(value: unknown): number {
  return typeof value === "number" && Number.isInteger(value) && value >= 0 ? value : 0;
}

function asRouteStopType(value: unknown): StoredRouteStopType {
  return typeof value === "string" && ROUTE_STOP_TYPES.includes(value as StoredRouteStopType)
    ? (value as StoredRouteStopType)
    : "other";
}

function asResolutionStatus(value: unknown): StoredRouteResolutionStatus {
  return typeof value === "string" && ROUTE_RESOLUTION_STATUSES.includes(value as StoredRouteResolutionStatus)
    ? (value as StoredRouteResolutionStatus)
    : "pending";
}

function asRouteMode(value: unknown): StoredRouteMode {
  return typeof value === "string" && ROUTE_SEGMENT_MODES.includes(value as StoredRouteMode)
    ? (value as StoredRouteMode)
    : "mixed";
}

function asRouteSegmentStatus(value: unknown): StoredRouteSegment["status"] {
  return typeof value === "string" && ROUTE_SEGMENT_STATUSES.includes(value as StoredRouteSegment["status"])
    ? (value as StoredRouteSegment["status"])
    : "line";
}

export function normalizeStoredRouteStop(value: unknown): StoredRouteStop | null {
  if (!isRecord(value)) return null;

  const name = asString(value.name).trim();
  if (!name) return null;

  return {
    id: asString(value.id),
    dayIndex: asNonNegativeInteger(value.dayIndex),
    order: asNonNegativeInteger(value.order),
    name,
    type: asRouteStopType(value.type),
    description: asString(value.description),
    amapPoiId: asString(value.amapPoiId),
    longitude: asNullableNumber(value.longitude),
    latitude: asNullableNumber(value.latitude),
    resolvedAddress: asString(value.resolvedAddress),
    resolutionStatus: asResolutionStatus(value.resolutionStatus)
  };
}

export function normalizeStoredRouteSegment(value: unknown): StoredRouteSegment | null {
  if (!isRecord(value)) return null;

  const fromStopId = asString(value.fromStopId).trim();
  const toStopId = asString(value.toStopId).trim();
  if (!fromStopId || !toStopId) return null;

  return {
    id: asString(value.id),
    fromStopId,
    toStopId,
    mode: asRouteMode(value.mode),
    status: asRouteSegmentStatus(value.status),
    polyline: Array.isArray(value.polyline) ? value.polyline.filter((item): item is string => typeof item === "string") : [],
    distanceText: asString(value.distanceText),
    durationText: asString(value.durationText)
  };
}

function parseJsonArray(value: string | null | undefined): unknown[] {
  if (!value) return [];

  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function parseStoredRouteStops(value: string | null | undefined): StoredRouteStop[] {
  return parseJsonArray(value)
    .map((item) => normalizeStoredRouteStop(item))
    .filter((item): item is StoredRouteStop => item !== null);
}

export function parseStoredRouteSegments(value: string | null | undefined): StoredRouteSegment[] {
  return parseJsonArray(value)
    .map((item) => normalizeStoredRouteSegment(item))
    .filter((item): item is StoredRouteSegment => item !== null);
}
