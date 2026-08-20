import type { AiAnalysisFormState } from "../../screens/AiAnalysisScreen";
import type { EditableTravelPlan, TravelPlan, TravelPlanReference, TravelPlanRouteMode, TravelPlanRouteStop } from "../../types";

function nextStopId() {
  return `stop-${Math.random().toString(36).slice(2, 10)}`;
}

export function createEmptyRouteStop(
  dayIndex: number,
  order: number,
  name = "",
  type: TravelPlanRouteStop["type"] = "spot"
): TravelPlanRouteStop {
  return {
    id: nextStopId(),
    dayIndex,
    order,
    name,
    type,
    description: "",
    amapPoiId: "",
    longitude: null,
    latitude: null,
    resolvedAddress: "",
    resolutionStatus: "pending"
  };
}

export function createEditablePlanFromTravelPlan(plan: TravelPlan): EditableTravelPlan {
  return {
    title: plan.title,
    destination: plan.destination,
    fromCity: plan.fromCity,
    budget: plan.budget,
    days: plan.days,
    people: plan.people,
    transport: plan.transport,
    stay: plan.stay,
    preferences: [...plan.preferences],
    summary: plan.summary,
    itinerary: plan.itinerary.map((day) => ({ title: day.title, items: [...day.items] })),
    references: [...plan.references],
    routeMode: plan.routeMode,
    routeStops: [...plan.routeStops].sort((a, b) => a.dayIndex - b.dayIndex || a.order - b.order),
    routeSegments: [...plan.routeSegments]
  };
}

export function createEditablePlanFromAi(
  formState: AiAnalysisFormState,
  result: {
    title: string;
    summary: string;
    days: EditableTravelPlan["itinerary"];
    references: TravelPlanReference[];
    routeMode: TravelPlanRouteMode;
    routeStops: EditableTravelPlan["routeStops"];
    routeSegments: EditableTravelPlan["routeSegments"];
  }
): EditableTravelPlan {
  return {
    title: result.title,
    destination: formState.destination,
    fromCity: formState.fromCity,
    budget: formState.budget,
    days: Number.parseInt(formState.days, 10) || Math.max(1, result.days.length),
    people: formState.people,
    transport: formState.transport,
    stay: formState.stay,
    preferences: [...formState.preferences],
    summary: result.summary,
    itinerary: result.days.map((day) => ({ title: day.title, items: [...day.items] })),
    references: [...result.references],
    routeMode: result.routeMode,
    routeStops: [...result.routeStops].sort((a, b) => a.dayIndex - b.dayIndex || a.order - b.order),
    routeSegments: [...result.routeSegments]
  };
}

function reindexDays(itinerary: EditableTravelPlan["itinerary"]) {
  return itinerary.map((day, dayIndex) => ({
    title: day.title.trim() ? day.title : `第 ${dayIndex + 1} 天`,
    items: day.items.length > 0 ? day.items : [""]
  }));
}

export function syncPlanShape(plan: EditableTravelPlan): EditableTravelPlan {
  const itinerary = reindexDays(plan.itinerary);

  const routeStops = [...plan.routeStops]
    .map((stop) => ({
      ...stop,
      dayIndex: Math.min(Math.max(stop.dayIndex, 0), Math.max(itinerary.length - 1, 0))
    }))
    .sort((a, b) => a.dayIndex - b.dayIndex || a.order - b.order)
    .map((stop, _, all) => {
      const order = all.filter((item) => item.dayIndex === stop.dayIndex).findIndex((item) => item.id === stop.id);
      return { ...stop, order };
    });

  return {
    ...plan,
    days: itinerary.length,
    itinerary,
    routeStops,
    routeSegments: []
  };
}

export function addPlanDay(plan: EditableTravelPlan) {
  return syncPlanShape({
    ...plan,
    itinerary: [...plan.itinerary, { title: `第 ${plan.itinerary.length + 1} 天`, items: [""] }]
  });
}

export function removePlanDay(plan: EditableTravelPlan, dayIndex: number) {
  if (plan.itinerary.length <= 1) return plan;
  const nextItinerary = plan.itinerary.filter((_, index) => index !== dayIndex).map((day, index) => ({
    ...day,
    title: `第 ${index + 1} 天`
  }));

  return syncPlanShape({
    ...plan,
    itinerary: nextItinerary,
    routeStops: plan.routeStops
      .filter((stop) => stop.dayIndex !== dayIndex)
      .map((stop) => ({
        ...stop,
        dayIndex: stop.dayIndex > dayIndex ? stop.dayIndex - 1 : stop.dayIndex
      }))
  });
}

export function updatePlanDayTitle(plan: EditableTravelPlan, dayIndex: number, title: string) {
  return syncPlanShape({
    ...plan,
    itinerary: plan.itinerary.map((day, index) => (index === dayIndex ? { ...day, title } : day))
  });
}

export function updatePlanItem(plan: EditableTravelPlan, dayIndex: number, itemIndex: number, value: string) {
  return syncPlanShape({
    ...plan,
    itinerary: plan.itinerary.map((day, index) =>
      index === dayIndex
        ? { ...day, items: day.items.map((item, nextIndex) => (nextIndex === itemIndex ? value : item)) }
        : day
    )
  });
}

export function addPlanItem(plan: EditableTravelPlan, dayIndex: number) {
  return syncPlanShape({
    ...plan,
    itinerary: plan.itinerary.map((day, index) => (index === dayIndex ? { ...day, items: [...day.items, ""] } : day))
  });
}

export function removePlanItem(plan: EditableTravelPlan, dayIndex: number, itemIndex: number) {
  return syncPlanShape({
    ...plan,
    itinerary: plan.itinerary.map((day, index) =>
      index === dayIndex
        ? { ...day, items: day.items.length <= 1 ? [""] : day.items.filter((_, nextIndex) => nextIndex !== itemIndex) }
        : day
    )
  });
}

export function addRouteStop(plan: EditableTravelPlan, dayIndex: number) {
  const nextOrder = plan.routeStops.filter((stop) => stop.dayIndex === dayIndex).length;
  return syncPlanShape({
    ...plan,
    routeStops: [...plan.routeStops, createEmptyRouteStop(dayIndex, nextOrder)]
  });
}

export function updateRouteStop(plan: EditableTravelPlan, stopId: string, patch: Partial<TravelPlanRouteStop>) {
  return syncPlanShape({
    ...plan,
    routeStops: plan.routeStops.map((stop) =>
      stop.id === stopId
        ? {
            ...stop,
            ...patch,
            resolutionStatus: patch.name !== undefined && patch.name !== stop.name ? "pending" : patch.resolutionStatus ?? stop.resolutionStatus,
            amapPoiId: patch.name !== undefined && patch.name !== stop.name ? "" : patch.amapPoiId ?? stop.amapPoiId,
            longitude: patch.name !== undefined && patch.name !== stop.name ? null : patch.longitude ?? stop.longitude,
            latitude: patch.name !== undefined && patch.name !== stop.name ? null : patch.latitude ?? stop.latitude,
            resolvedAddress: patch.name !== undefined && patch.name !== stop.name ? "" : patch.resolvedAddress ?? stop.resolvedAddress
          }
        : stop
    )
  });
}

export function removeRouteStop(plan: EditableTravelPlan, stopId: string) {
  return syncPlanShape({
    ...plan,
    routeStops: plan.routeStops.filter((stop) => stop.id !== stopId)
  });
}
