import { getAmapConfig } from "./footprintMap";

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

export function loadAmap() {
  const config = getAmapConfig(import.meta.env);
  if (!config) return Promise.reject(new Error("还没有配置高德地图 Key。"));
  if (window.AMap) return Promise.resolve(window.AMap);
  if (amapLoader) return amapLoader;

  window._AMapSecurityConfig = { securityJsCode: config.securityCode };
  amapLoader = new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = `https://webapi.amap.com/maps?v=2.0&key=${encodeURIComponent(config.key)}`;
    script.async = true;
    script.onload = () => {
      if (window.AMap) resolve(window.AMap);
      else reject(new Error("高德地图加载失败。"));
    };
    script.onerror = () => reject(new Error("高德地图网络加载失败。"));
    document.head.appendChild(script);
  });

  return amapLoader;
}

export async function loadAmapRoutePlugins(AMap: AMapGlobal) {
  await new Promise<void>((resolve) => AMap.plugin(["AMap.PlaceSearch", "AMap.Driving"], () => resolve()));
}
