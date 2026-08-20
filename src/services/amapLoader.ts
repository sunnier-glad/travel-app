import { getAmapConfig } from "./footprintMap";

type AMapGlobal = any;

export interface AmapPoi {
  id: string;
  name: string;
  address: string;
  city: string;
  district: string;
  longitude: number;
  latitude: number;
}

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

function readLngLat(location: any) {
  const longitude = Number(location?.lng ?? location?.getLng?.());
  const latitude = Number(location?.lat ?? location?.getLat?.());
  if (!Number.isFinite(longitude) || !Number.isFinite(latitude)) return null;
  return { longitude, latitude };
}

export async function searchAmapPois(keyword: string): Promise<AmapPoi[]> {
  const query = keyword.trim();
  if (!query) return [];

  const AMap = await loadAmap();
  await new Promise<void>((resolve) => AMap.plugin(["AMap.PlaceSearch"], () => resolve()));

  return new Promise((resolve, reject) => {
    const search = new AMap.PlaceSearch({
      city: "全国",
      pageSize: 15,
      pageIndex: 1,
      extensions: "base"
    });

    search.search(query, (status: string, result: any) => {
      if (status !== "complete") {
        reject(new Error("地点搜索失败，请换个关键词再试。"));
        return;
      }

      const pois = Array.isArray(result?.poiList?.pois) ? result.poiList.pois : [];
      resolve(
        pois
          .map((poi: any) => {
            const lngLat = readLngLat(poi.location);
            if (!lngLat || !poi.name) return null;
            return {
              id: String(poi.id ?? `${poi.name}-${lngLat.longitude}-${lngLat.latitude}`),
              name: String(poi.name),
              address: String(poi.address || poi.district || ""),
              city: String(poi.cityname || ""),
              district: String(poi.adname || poi.district || ""),
              longitude: lngLat.longitude,
              latitude: lngLat.latitude
            };
          })
          .filter(Boolean) as AmapPoi[]
      );
    });
  });
}
