import assert from "node:assert/strict";
import test from "node:test";
import type { Checkin } from "../types";
import { buildFootprintPoints, getAmapConfig } from "./footprintMap";

function checkin(input: Partial<Checkin>): Checkin {
  return {
    id: input.id ?? "checkin-1",
    title: input.title ?? "测试打卡",
    location: input.location ?? "云南大理",
    destination: input.destination ?? "大理",
    placeName: input.placeName ?? "",
    placeAddress: input.placeAddress ?? "",
    amapPoiId: input.amapPoiId ?? "",
    longitude: input.longitude ?? null,
    latitude: input.latitude ?? null,
    stage: input.stage ?? "景点",
    note: input.note ?? "",
    coverImage: input.coverImage ?? "",
    visitedAt: input.visitedAt ?? "2026-05-28T00:00:00.000Z",
    createdAt: input.createdAt ?? "2026-05-28T00:00:00.000Z"
  };
}

test("buildFootprintPoints creates unique city points sorted by visited time", () => {
  const points = buildFootprintPoints([
    checkin({ id: "late-dali", location: "云南大理", destination: "大理", visitedAt: "2026-05-28T00:00:00.000Z" }),
    checkin({ id: "early-dali", location: "大理古城", destination: "大理", visitedAt: "2026-05-20T00:00:00.000Z" }),
    checkin({ id: "hangzhou", location: "浙江杭州", destination: "杭州", visitedAt: "2026-05-21T00:00:00.000Z" })
  ]);

  assert.equal(points.length, 2);
  assert.deepEqual(
    points.map((point) => point.city),
    ["大理", "杭州"]
  );
  assert.deepEqual(points[0].position, [100.26764, 25.60648]);
  assert.equal(points[0].checkinCount, 2);
});

test("buildFootprintPoints uses saved exact coordinates before city fallback", () => {
  const points = buildFootprintPoints([
    checkin({
      id: "poi-1",
      location: "大理古城",
      destination: "大理",
      placeName: "大理古城南门",
      longitude: 100.16832,
      latitude: 25.69397
    })
  ]);

  assert.equal(points.length, 1);
  assert.equal(points[0]?.city, "大理古城南门");
  assert.deepEqual(points[0]?.position, [100.16832, 25.69397]);
});

test("buildFootprintPoints locates Xiangtan and Hengyang in Hunan", () => {
  const points = buildFootprintPoints([
    checkin({ id: "xiangtan", location: "湖南湘潭", destination: "湘潭" }),
    checkin({ id: "hengyang", location: "湖南衡阳", destination: "衡阳" })
  ]);

  assert.deepEqual(
    points.map((point) => point.city),
    ["湘潭", "衡阳"]
  );
  assert.deepEqual(points[0]?.position, [112.944052, 27.82973]);
  assert.deepEqual(points[1]?.position, [112.607693, 26.900358]);
});

test("getAmapConfig reads vite env values and legacy aliases", () => {
  assert.deepEqual(getAmapConfig({ VITE_AMAP_KEY: "web-key", VITE_AMAP_SECURITY_CODE: "security-code" }), {
    key: "web-key",
    securityCode: "security-code"
  });

  assert.deepEqual(getAmapConfig({ VITE_AMAP_WEB_KEY: "legacy-web-key", VITE_AMAP_SECURITY_JS_CODE: "legacy-security-code" }), {
    key: "legacy-web-key",
    securityCode: "legacy-security-code"
  });
});
