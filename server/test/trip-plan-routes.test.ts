import assert from "node:assert/strict";
import test from "node:test";

import { parseStoredRouteStops } from "../src/services/tripPlanRoutes.js";

test("parseStoredRouteStops returns normalized stops from persisted JSON", () => {
  const stops = parseStoredRouteStops(
    JSON.stringify([
      {
        id: "stop-1",
        dayIndex: 0,
        order: 0,
        name: "成都东站",
        type: "transport",
        description: "抵达",
        amapPoiId: "",
        longitude: 104.142,
        latitude: 30.635,
        resolvedAddress: "成都东站",
        resolutionStatus: "resolved"
      }
    ])
  );

  assert.equal(stops.length, 1);
  assert.equal(stops[0]?.name, "成都东站");
  assert.equal(stops[0]?.resolutionStatus, "resolved");
});
