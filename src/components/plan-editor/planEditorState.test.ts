import assert from "node:assert/strict";
import test from "node:test";
import { addPlanDay, addPlanItem, removePlanDay } from "./planEditorState";
import type { EditableTravelPlan } from "../../types";

function samplePlan(): EditableTravelPlan {
  return {
    title: "成都3天",
    destination: "成都",
    fromCity: "郑州",
    budget: "2000",
    days: 1,
    people: "2",
    transport: "高铁优先",
    stay: "近景区",
    preferences: ["美食"],
    summary: "summary",
    itinerary: [{ title: "第 1 天", items: ["到达"] }],
    references: [],
    routeMode: "mixed",
    routeStops: [],
    routeSegments: []
  };
}

test("addPlanDay appends a new day", () => {
  const next = addPlanDay(samplePlan());
  assert.equal(next.itinerary.length, 2);
  assert.equal(next.itinerary[1]?.title, "第 2 天");
  assert.equal(next.days, 2);
});

test("addPlanItem appends an empty item", () => {
  const next = addPlanItem(samplePlan(), 0);
  assert.equal(next.itinerary[0]?.items.length, 2);
});

test("removePlanDay keeps at least one day and reindexes count", () => {
  const next = removePlanDay(
    {
      ...samplePlan(),
      days: 2,
      itinerary: [
        { title: "第 1 天", items: ["A"] },
        { title: "第 2 天", items: ["B"] }
      ]
    },
    0
  );
  assert.equal(next.itinerary.length, 1);
  assert.equal(next.days, 1);
  assert.equal(next.itinerary[0]?.title, "第 1 天");
});
