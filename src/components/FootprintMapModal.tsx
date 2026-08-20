import { Loader2, Map as MapIcon, MapPin, Route, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { getAmapConfig, type FootprintPoint } from "../services/footprintMap";

interface FootprintMapModalProps {
  points: FootprintPoint[];
  onClose: () => void;
}

type AMapGlobal = any;

declare global {
  interface Window {
    AMap?: AMapGlobal;
    _AMapSecurityConfig?: {
      securityJsCode: string;
    };
  }
}

let amapLoader: Promise<AMapGlobal> | null = null;

function loadAmap(key: string, securityCode: string) {
  if (window.AMap) return Promise.resolve(window.AMap);
  if (amapLoader) return amapLoader;

  window._AMapSecurityConfig = { securityJsCode: securityCode };
  amapLoader = new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = `https://webapi.amap.com/maps?v=2.0&key=${encodeURIComponent(key)}`;
    script.async = true;
    script.onload = () => {
      if (window.AMap) {
        resolve(window.AMap);
      } else {
        reject(new Error("高德地图加载失败。"));
      }
    };
    script.onerror = () => reject(new Error("高德地图网络加载失败。"));
    document.head.appendChild(script);
  });

  return amapLoader;
}

export function FootprintMapModal({ points, onClose }: FootprintMapModalProps) {
  const mapRef = useRef<HTMLDivElement | null>(null);
  const [status, setStatus] = useState("正在加载足迹地图...");
  const [hasError, setHasError] = useState(false);
  const config = useMemo(() => getAmapConfig(import.meta.env), []);

  useEffect(() => {
    let cancelled = false;
    let map: AMapGlobal | null = null;

    if (!config) {
      setStatus("还没有配置高德地图 Key。");
      setHasError(true);
      return undefined;
    }
    if (points.length === 0) {
      setStatus("还没有可显示的足迹点。");
      setHasError(true);
      return undefined;
    }

    setStatus("正在加载足迹地图...");
    setHasError(false);

    loadAmap(config.key, config.securityCode)
      .then((AMap) => {
        if (cancelled || !mapRef.current) return;

        map = new AMap.Map(mapRef.current, {
          zoom: points.length > 1 ? 5 : 10,
          center: points[0].position,
          viewMode: "2D",
          resizeEnable: true,
          mapStyle: "amap://styles/normal"
        });

        const markers = points.map(
          (point, index) =>
            new AMap.Marker({
              position: point.position,
              title: point.city,
              anchor: "bottom-center",
              label: {
                content: `<div class="amap-footprint-label">${index + 1}. ${point.city}</div>`,
                direction: "bottom"
              }
            })
        );
        map.add(markers);

        map.setFitView(markers, false, [54, 24, 54, 24]);

        setStatus("");
      })
      .catch((error) => {
        if (cancelled) return;
        setStatus(error instanceof Error ? error.message : "高德地图加载失败。");
        setHasError(true);
      });

    return () => {
      cancelled = true;
      if (map) map.destroy();
    };
  }, [config, points]);

  return (
    <div className="fixed inset-0 z-[90] grid place-items-center bg-slate-950/45 px-4 backdrop-blur-sm">
      <section className="flex max-h-[84vh] w-full max-w-[460px] flex-col overflow-hidden rounded-[30px] bg-white shadow-2xl ring-1 ring-slate-200">
        <header className="flex items-center justify-between gap-3 border-b border-slate-100 p-4">
          <div>
            <p className="text-xs font-bold text-slate-400">旅行足迹</p>
            <h2 className="mt-1 flex items-center gap-2 text-lg font-extrabold text-slate-950">
              <MapIcon className="h-5 w-5 text-emerald-600" />
              足迹地图
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭足迹地图"
            className="grid h-10 w-10 place-items-center rounded-full bg-slate-100 text-slate-600 active:scale-95"
          >
            <X className="h-4 w-4" />
          </button>
        </header>

        <div className="relative h-[420px] min-h-[360px] bg-slate-100">
          <div ref={mapRef} className="h-full w-full" />
          {status ? (
            <div className="absolute inset-0 grid place-items-center bg-white/85 px-6 text-center backdrop-blur-sm">
              <div>
                {hasError ? (
                  <MapPin className="mx-auto h-10 w-10 text-slate-300" />
                ) : (
                  <Loader2 className="mx-auto h-10 w-10 animate-spin text-emerald-600" />
                )}
                <p className="mt-3 text-sm font-bold text-slate-600">{status}</p>
              </div>
            </div>
          ) : null}
        </div>

        <footer className="grid grid-cols-3 gap-2 bg-white p-4">
          <div className="rounded-2xl bg-slate-50 p-3">
            <p className="text-base font-extrabold text-slate-950">{points.length}</p>
            <p className="text-[10px] font-bold text-slate-400">城市</p>
          </div>
          <div className="rounded-2xl bg-slate-50 p-3">
            <p className="text-base font-extrabold text-slate-950">{points.reduce((sum, point) => sum + point.checkinCount, 0)}</p>
            <p className="text-[10px] font-bold text-slate-400">节点</p>
          </div>
          <div className="rounded-2xl bg-slate-50 p-3">
            <p className="flex items-center gap-1 text-base font-extrabold text-slate-950">
              <Route className="h-4 w-4" />
              轨迹
            </p>
            <p className="text-[10px] font-bold text-slate-400">连线</p>
          </div>
        </footer>
      </section>
    </div>
  );
}
