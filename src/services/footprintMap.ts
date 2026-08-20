import type { Checkin } from "../types";

export interface FootprintPoint {
  city: string;
  position: [number, number];
  preview: { x: number; y: number };
  checkinCount: number;
}

export interface AmapConfig {
  key: string;
  securityCode: string;
}

type EnvLike = Partial<Record<"VITE_AMAP_KEY" | "VITE_AMAP_SECURITY_CODE" | "VITE_AMAP_WEB_KEY" | "VITE_AMAP_SECURITY_JS_CODE", string>>;

const cityCoordinates: Record<string, { position: [number, number]; preview: { x: number; y: number } }> = {
  北京: { position: [116.4074, 39.9042], preview: { x: 67, y: 28 } },
  上海: { position: [121.4737, 31.2304], preview: { x: 74, y: 51 } },
  杭州: { position: [120.1551, 30.2741], preview: { x: 70, y: 55 } },
  苏州: { position: [120.5853, 31.2989], preview: { x: 72, y: 52 } },
  南京: { position: [118.7969, 32.0603], preview: { x: 68, y: 49 } },
  成都: { position: [104.0665, 30.5728], preview: { x: 43, y: 56 } },
  重庆: { position: [106.5516, 29.563], preview: { x: 49, y: 61 } },
  大理: { position: [100.26764, 25.60648], preview: { x: 39, y: 72 } },
  昆明: { position: [102.8329, 24.8801], preview: { x: 42, y: 76 } },
  丽江: { position: [100.233, 26.8721], preview: { x: 38, y: 68 } },
  青海: { position: [101.7782, 36.6171], preview: { x: 43, y: 38 } },
  西宁: { position: [101.7782, 36.6171], preview: { x: 45, y: 38 } },
  西安: { position: [108.9398, 34.3416], preview: { x: 55, y: 47 } },
  厦门: { position: [118.0894, 24.4798], preview: { x: 68, y: 73 } },
  广州: { position: [113.2644, 23.1291], preview: { x: 60, y: 78 } },
  深圳: { position: [114.0579, 22.5431], preview: { x: 62, y: 81 } },
  三亚: { position: [109.5119, 18.2528], preview: { x: 55, y: 91 } },
  桂林: { position: [110.2902, 25.2736], preview: { x: 54, y: 71 } },
  北海: { position: [109.1193, 21.4733], preview: { x: 53, y: 83 } },
  秦皇岛: { position: [119.6005, 39.9354], preview: { x: 72, y: 30 } },
  郑州: { position: [113.6254, 34.7466], preview: { x: 60, y: 46 } },
  武汉: { position: [114.3054, 30.5931], preview: { x: 61, y: 58 } },
  长沙: { position: [112.9388, 28.2282], preview: { x: 58, y: 66 } },
  湘潭: { position: [112.944052, 27.82973], preview: { x: 58, y: 67 } },
  衡阳: { position: [112.607693, 26.900358], preview: { x: 57, y: 69 } },
  南昌: { position: [115.858198, 28.682892], preview: { x: 63, y: 64 } },
  拉萨: { position: [91.1322, 29.6604], preview: { x: 23, y: 60 } }
};

const fallbackPoints = [
  { position: [103.8343, 36.0611] as [number, number], preview: { x: 30, y: 42 } },
  { position: [108.9402, 34.3416] as [number, number], preview: { x: 50, y: 36 } },
  { position: [114.3054, 30.5931] as [number, number], preview: { x: 64, y: 64 } },
  { position: [102.8329, 24.8801] as [number, number], preview: { x: 42, y: 78 } },
  { position: [117.2009, 39.0842] as [number, number], preview: { x: 77, y: 43 } },
  { position: [91.1322, 29.6604] as [number, number], preview: { x: 24, y: 66 } }
];

function hasExactPosition(checkin: Checkin) {
  return typeof checkin.longitude === "number" && Number.isFinite(checkin.longitude) && typeof checkin.latitude === "number" && Number.isFinite(checkin.latitude);
}

function toPreview(position: [number, number]) {
  const [lng, lat] = position;
  const x = Math.min(88, Math.max(12, ((lng - 73) / (135 - 73)) * 76 + 12));
  const y = Math.min(88, Math.max(12, ((54 - lat) / (54 - 18)) * 76 + 12));
  return { x, y };
}

export function findFootprintCity(checkin: Pick<Checkin, "destination" | "location">) {
  const source = `${checkin.destination} ${checkin.location}`;
  return Object.keys(cityCoordinates).find((city) => source.includes(city)) ?? checkin.destination.trim() ?? checkin.location.trim();
}

export function buildFootprintPoints(checkins: Checkin[]): FootprintPoint[] {
  const grouped = new Map<string, { checkin: Checkin; count: number; exactPosition?: [number, number] }>();
  const sorted = [...checkins].sort((a, b) => new Date(a.visitedAt).getTime() - new Date(b.visitedAt).getTime());

  for (const checkin of sorted) {
    const exactPosition = hasExactPosition(checkin) ? ([checkin.longitude!, checkin.latitude!] as [number, number]) : undefined;
    const city = exactPosition ? (checkin.placeName || checkin.location || checkin.destination).trim() : findFootprintCity(checkin);
    if (!city) continue;
    const existing = grouped.get(city);
    grouped.set(city, {
      checkin: existing?.checkin ?? checkin,
      count: (existing?.count ?? 0) + 1,
      exactPosition: existing?.exactPosition ?? exactPosition
    });
  }

  return Array.from(grouped.entries()).map(([city, value], index) => {
    const known = cityCoordinates[city];
    const fallback = fallbackPoints[index % fallbackPoints.length];

    return {
      city,
      position: value.exactPosition ?? known?.position ?? fallback.position,
      preview: value.exactPosition ? toPreview(value.exactPosition) : known?.preview ?? fallback.preview,
      checkinCount: value.count
    };
  });
}

export function getAmapConfig(env: EnvLike): AmapConfig | null {
  const key = env.VITE_AMAP_KEY?.trim() || env.VITE_AMAP_WEB_KEY?.trim();
  const securityCode = env.VITE_AMAP_SECURITY_CODE?.trim() || env.VITE_AMAP_SECURITY_JS_CODE?.trim();
  if (!key || !securityCode) return null;
  return { key, securityCode };
}
