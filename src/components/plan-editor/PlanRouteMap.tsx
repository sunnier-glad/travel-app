import { Loader2, MapPinned } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { loadAmap, loadAmapRoutePlugins } from "../../services/amapLoader";
import type { EditableTravelPlan, TravelPlanRouteSegment, TravelPlanRouteStop } from "../../types";

type AMapGlobal = any;

function asLngLat(stop: TravelPlanRouteStop) {
  if (typeof stop.longitude === "number" && Number.isFinite(stop.longitude) && typeof stop.latitude === "number" && Number.isFinite(stop.latitude)) {
    return [stop.longitude, stop.latitude] as [number, number];
  }
  return null;
}

async function resolveStopCoordinates(AMap: AMapGlobal, stop: TravelPlanRouteStop): Promise<TravelPlanRouteStop> {
  const existing = asLngLat(stop);
  if (existing) return { ...stop, resolutionStatus: "resolved" };

  return new Promise((resolve) => {
    const search = new AMap.PlaceSearch({
      city: "全国",
      pageSize: 1,
      pageIndex: 1,
      extensions: "base"
    });

    search.search(stop.name, (status: string, result: any) => {
      if (status !== "complete") {
        resolve({ ...stop, resolutionStatus: "failed" });
        return;
      }

      const poi = Array.isArray(result?.poiList?.pois) ? result.poiList.pois[0] : null;
      const lng = Number(poi?.location?.lng ?? poi?.location?.getLng?.());
      const lat = Number(poi?.location?.lat ?? poi?.location?.getLat?.());

      if (!Number.isFinite(lng) || !Number.isFinite(lat)) {
        resolve({ ...stop, resolutionStatus: "failed" });
        return;
      }

      resolve({
        ...stop,
        amapPoiId: String(poi?.id ?? stop.amapPoiId),
        longitude: lng,
        latitude: lat,
        resolvedAddress: String(poi?.address || poi?.adname || stop.resolvedAddress),
        resolutionStatus: "resolved"
      });
    });
  });
}

function flattenDrivingPath(path: any) {
  const steps = Array.isArray(path?.steps) ? path.steps : [];
  const coords = steps.flatMap((step: any) => {
    const polyline = typeof step?.polyline === "string" ? step.polyline : "";
    return polyline
      .split(";")
      .map((pair: string) => {
        const [lng, lat] = pair.split(",").map(Number);
        return Number.isFinite(lng) && Number.isFinite(lat) ? [lng, lat] : null;
      })
      .filter(Boolean);
  });

  return coords as [number, number][];
}

async function planDrivingSegment(AMap: AMapGlobal, fromStop: TravelPlanRouteStop, toStop: TravelPlanRouteStop): Promise<TravelPlanRouteSegment> {
  const from = asLngLat(fromStop);
  const to = asLngLat(toStop);
  if (!from || !to) {
    return {
      id: `${fromStop.id}-${toStop.id}`,
      fromStopId: fromStop.id,
      toStopId: toStop.id,
      mode: "mixed",
      status: "failed",
      polyline: [],
      distanceText: "",
      durationText: ""
    };
  }

  return new Promise((resolve) => {
    const driving = new AMap.Driving({ hideMarkers: true, autoFitView: false });
    driving.search(from, to, (_status: string, result: any) => {
      const route = Array.isArray(result?.routes) ? result.routes[0] : null;
      const path = flattenDrivingPath(route);
      if (path.length > 1) {
        resolve({
          id: `${fromStop.id}-${toStop.id}`,
          fromStopId: fromStop.id,
          toStopId: toStop.id,
          mode: "driving",
          status: "planned",
          polyline: path.map(([lng, lat]) => `${lng},${lat}`),
          distanceText: route?.distance ? `${Math.round(Number(route.distance) / 1000)}km` : "",
          durationText: route?.time ? `${Math.round(Number(route.time) / 60)}分钟` : ""
        });
        return;
      }

      resolve({
        id: `${fromStop.id}-${toStop.id}`,
        fromStopId: fromStop.id,
        toStopId: toStop.id,
        mode: "mixed",
        status: "line",
        polyline: [`${from[0]},${from[1]}`, `${to[0]},${to[1]}`],
        distanceText: "",
        durationText: ""
      });
    });
  });
}

interface PlanRouteMapProps {
  plan: EditableTravelPlan;
  onRouteStopsResolved?: (stops: TravelPlanRouteStop[]) => void;
  onRouteSegmentsResolved?: (segments: TravelPlanRouteSegment[]) => void;
}

export function PlanRouteMap({ plan, onRouteStopsResolved, onRouteSegmentsResolved }: PlanRouteMapProps) {
  const mapRef = useRef<HTMLDivElement | null>(null);
  const [status, setStatus] = useState("正在加载路线地图...");

  const activeStops = useMemo(
    () => [...plan.routeStops].sort((left, right) => left.dayIndex - right.dayIndex || left.order - right.order).filter((stop) => stop.name.trim()),
    [plan.routeStops]
  );

  useEffect(() => {
    let cancelled = false;
    let map: AMapGlobal | null = null;

    if (!mapRef.current) return undefined;
    if (activeStops.length === 0) {
      setStatus("还没有路线点位。");
      return undefined;
    }

    setStatus("正在加载路线地图...");

    loadAmap()
      .then(async (AMap) => {
        if (cancelled || !mapRef.current) return;

        await loadAmapRoutePlugins(AMap);
        const resolvedStops = await Promise.all(activeStops.map((stop) => resolveStopCoordinates(AMap, stop)));
        if (cancelled || !mapRef.current) return;

        onRouteStopsResolved?.(resolvedStops);

        const segments: TravelPlanRouteSegment[] = [];
        for (let index = 0; index < resolvedStops.length - 1; index += 1) {
          const current = resolvedStops[index];
          const next = resolvedStops[index + 1];
          if (!current || !next) continue;
          // eslint-disable-next-line no-await-in-loop
          segments.push(await planDrivingSegment(AMap, current, next));
        }
        if (cancelled || !mapRef.current) return;
        onRouteSegmentsResolved?.(segments);

        map = new AMap.Map(mapRef.current, {
          zoom: resolvedStops.length > 1 ? 5 : 10,
          center: asLngLat(resolvedStops.find((stop) => asLngLat(stop)) ?? resolvedStops[0]) ?? [116.397428, 39.90923],
          viewMode: "2D",
          resizeEnable: true
        });

        const markers = resolvedStops
          .filter((stop) => asLngLat(stop))
          .map((stop, index) => {
            const position = asLngLat(stop)!;
            return new AMap.Marker({
              position,
              title: stop.name,
              anchor: "bottom-center",
              label: {
                content: `<div class="amap-footprint-label">${index + 1}. ${stop.name}</div>`,
                direction: "bottom"
              }
            });
          });

        if (markers.length > 0) {
          map.add(markers);
          map.setFitView(markers, false, [32, 32, 32, 48]);
        }

        segments.forEach((segment) => {
          const path = segment.polyline
            .map((pair) => pair.split(",").map(Number))
            .filter((pair) => Number.isFinite(pair[0]) && Number.isFinite(pair[1])) as [number, number][];

          if (path.length > 1) {
            map?.add(
              new AMap.Polyline({
                path,
                strokeColor: segment.status === "planned" ? "#0f172a" : "#64748b",
                strokeWeight: segment.status === "planned" ? 5 : 4,
                strokeOpacity: segment.status === "planned" ? 0.85 : 0.55,
                lineJoin: "round",
                lineCap: "round",
                strokeStyle: segment.status === "planned" ? "solid" : "dashed"
              })
            );
          }
        });

        setStatus("");
      })
      .catch((error) => {
        if (cancelled) return;
        setStatus(error instanceof Error ? error.message : "路线地图加载失败。");
      });

    return () => {
      cancelled = true;
      if (map) map.destroy();
    };
  }, [activeStops, onRouteSegmentsResolved, onRouteStopsResolved]);

  return (
    <div className="overflow-hidden rounded-[24px] bg-slate-100 ring-1 ring-slate-200">
      <div className="relative h-56">
        <div ref={mapRef} className="h-full w-full" />
        {status ? (
          <div className="absolute inset-0 grid place-items-center bg-white/85 px-6 text-center backdrop-blur-sm">
            <div>
              {status.includes("加载") ? <Loader2 className="mx-auto h-8 w-8 animate-spin text-emerald-600" /> : <MapPinned className="mx-auto h-8 w-8 text-slate-300" />}
              <p className="mt-3 text-sm font-semibold text-slate-500">{status}</p>
            </div>
          </div>
        ) : null}
      </div>
      <div className="grid grid-cols-3 gap-2 border-t border-slate-200 bg-white p-3">
        <div className="rounded-2xl bg-slate-50 p-3">
          <p className="text-sm font-extrabold text-slate-950">{activeStops.length}</p>
          <p className="text-[10px] font-bold text-slate-400">路线点位</p>
        </div>
        <div className="rounded-2xl bg-slate-50 p-3">
          <p className="text-sm font-extrabold text-slate-950">{plan.days}</p>
          <p className="text-[10px] font-bold text-slate-400">行程天数</p>
        </div>
        <div className="rounded-2xl bg-slate-50 p-3">
          <p className="text-sm font-extrabold text-slate-950">{plan.routeMode}</p>
          <p className="text-[10px] font-bold text-slate-400">路线模式</p>
        </div>
      </div>
    </div>
  );
}
