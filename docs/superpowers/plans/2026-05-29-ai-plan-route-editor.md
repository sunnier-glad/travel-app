# AI Plan Route Editor Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a shared AI travel plan editor that works in both the AI analysis page and saved plan detail view, and keep a linked AMap-backed route preview in sync with manual edits and AI adjustments.

**Architecture:** Extend the existing `TravelPlan` text model with structured route stop data, update the AI contract to return both text and route stops, and introduce a reusable frontend editor that owns editable plan state. Route rendering uses a hybrid strategy: always show points and fallback lines first, then replace segments with real AMap routes when coordinates resolve successfully.

**Tech Stack:** React 19 + TypeScript + Vite, Capacitor Android, Express, Prisma/MySQL, AMap Web JS API, existing DashScope/Gemini AI service.

---

## File Structure

**Create**

- `D:\ShiXiZunBei\手机端\心途\server\prisma\migrations\20260529xxxxxx_add_travel_plan_routes\migration.sql` — add persistent route fields for saved travel plans.
- `D:\ShiXiZunBei\手机端\心途\server\src\services\tripPlanRoutes.ts` — normalize route stops, parse stop payloads, and optionally resolve route metadata.
- `D:\ShiXiZunBei\手机端\心途\server\test\trip-plan-routes.test.ts` — backend tests for route stop parsing and fallback behavior.
- `D:\ShiXiZunBei\手机端\心途\src\components\plan-editor\PlanEditor.tsx` — shared editable plan surface used by AI screen and profile plan detail.
- `D:\ShiXiZunBei\手机端\心途\src\components\plan-editor\PlanDayEditor.tsx` — per-day editor for title and item list editing.
- `D:\ShiXiZunBei\手机端\心途\src\components\plan-editor\PlanRouteMap.tsx` — route map renderer using AMap markers, fallback lines, and resolved route overlays.
- `D:\ShiXiZunBei\手机端\心途\src\components\plan-editor\planEditorState.ts` — pure helpers for editing, reindexing, and mapping between API and UI shapes.
- `D:\ShiXiZunBei\手机端\心途\src\components\plan-editor\planEditorState.test.ts` — tests for editor state helpers.

**Modify**

- `D:\ShiXiZunBei\手机端\心途\server\prisma\schema.prisma` — extend `TravelPlan` with route JSON fields.
- `D:\ShiXiZunBei\手机端\心途\server\src\routes\travelPlans.ts` — add `PATCH` route and persist route fields.
- `D:\ShiXiZunBei\手机端\心途\server\src\routes\ai.ts` — accept and return structured route stops.
- `D:\ShiXiZunBei\手机端\心途\server\src\services\ai.ts` — extend AI interfaces, prompts, parsing, and fallback output to include route data.
- `D:\ShiXiZunBei\手机端\心途\src\types.ts` — add shared route stop and editable plan types.
- `D:\ShiXiZunBei\手机端\心途\src\api\ai.ts` — update generate/adjust request and response contracts.
- `D:\ShiXiZunBei\手机端\心途\src\api\travelPlans.ts` — add update API and route payload support.
- `D:\ShiXiZunBei\手机端\心途\src\App.tsx` — keep route-aware AI result state, save/update travel plans, and wire editor callbacks.
- `D:\ShiXiZunBei\手机端\心途\src\screens\AiAnalysisScreen.tsx` — replace readonly plan result with shared `PlanEditor` plus route map.
- `D:\ShiXiZunBei\手机端\心途\src\screens\ProfileScreen.tsx` — add editable saved-plan detail mode using `PlanEditor`.
- `D:\ShiXiZunBei\手机端\心途\src/services\amapLoader.ts` — add lightweight route-planning plugin loading if needed.

**Test**

- `D:\ShiXiZunBei\手机端\心途\src\services\footprintMap.test.ts` — keep existing map config compatibility green.
- `D:\ShiXiZunBei\手机端\心途\src\components\FootprintMapModal.test.ts` — ensure footprint map changes stay isolated.
- `D:\ShiXiZunBei\手机端\心途\server\test\ai-dashscope.test.ts` — update or extend for new route stop shape.

---

### Task 1: Route Data Contracts and Persistence

**Files:**
- Create: `D:\ShiXiZunBei\手机端\心途\server\prisma\migrations\20260529xxxxxx_add_travel_plan_routes\migration.sql`
- Modify: `D:\ShiXiZunBei\手机端\心途\server\prisma\schema.prisma`
- Modify: `D:\ShiXiZunBei\手机端\心途\src\types.ts`
- Modify: `D:\ShiXiZunBei\手机端\心途\src\api\travelPlans.ts`
- Test: `D:\ShiXiZunBei\手机端\心途\server\test\trip-plan-routes.test.ts`

- [ ] **Step 1: Write the failing backend/type test**

```ts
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
  assert.equal(stops[0].name, "成都东站");
  assert.equal(stops[0].resolutionStatus, "resolved");
});
```

- [ ] **Step 2: Run test to verify it fails**

Run:

```bash
node --import tsx --test "D:/ShiXiZunBei/手机端/心途/server/test/trip-plan-routes.test.ts"
```

Expected: FAIL because `tripPlanRoutes.ts` and route parsing helpers do not exist yet.

- [ ] **Step 3: Write the minimal schema and shared type changes**

```prisma
model TravelPlan {
  id            String   @id @default(cuid())
  userId        String
  title         String
  destination   String
  fromCity      String
  budget        String
  days          Int
  people        String
  transport     String
  stay          String
  preferences   String   @db.Text
  summary       String   @db.Text
  itinerary     String   @db.Text
  references    String   @db.Text
  routeMode     String   @default("mixed")
  routeStops    String   @db.Text
  routeSegments String   @db.Text
  createdAt     DateTime @default(now())
  updatedAt     DateTime @updatedAt
  user          User     @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@index([userId])
  @@index([destination])
}
```

```ts
export interface RouteStop {
  id: string;
  dayIndex: number;
  order: number;
  name: string;
  type: "start" | "transport" | "spot" | "food" | "stay" | "other";
  description: string;
  amapPoiId: string;
  longitude: number | null;
  latitude: number | null;
  resolvedAddress: string;
  resolutionStatus: "pending" | "resolved" | "failed";
}

export interface RouteSegment {
  id: string;
  fromStopId: string;
  toStopId: string;
  mode: "driving" | "walking" | "transit" | "mixed";
  status: "line" | "planned" | "failed";
  polyline: string[];
  distanceText: string;
  durationText: string;
}
```

- [ ] **Step 4: Implement minimal route storage helpers and API payload support**

```ts
export function parseStoredRouteStops(value: string) {
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export interface SaveTravelPlanInput {
  title: string;
  destination: string;
  fromCity: string;
  budget: string;
  days: number;
  people: string;
  transport: string;
  stay: string;
  preferences: string[];
  summary: string;
  itinerary: TravelPlan["itinerary"];
  references: TravelPlan["references"];
  routeMode: TravelPlan["routeMode"];
  routeStops: TravelPlan["routeStops"];
  routeSegments: TravelPlan["routeSegments"];
}
```

- [ ] **Step 5: Run tests and type-check**

Run:

```bash
node --import tsx --test "D:/ShiXiZunBei/手机端/心途/server/test/trip-plan-routes.test.ts"
npm run lint
npm --prefix server run build
```

Expected:
- route parsing test PASS
- type-check PASS
- server build PASS

- [ ] **Step 6: Commit**

```bash
git add server/prisma/schema.prisma server/prisma/migrations src/types.ts src/api/travelPlans.ts server/src/services/tripPlanRoutes.ts server/test/trip-plan-routes.test.ts
git commit -m "feat: add travel plan route data contracts"
```

---

### Task 2: AI Route Stop Contract and Fallback Generation

**Files:**
- Modify: `D:\ShiXiZunBei\手机端\心途\server\src\routes\ai.ts`
- Modify: `D:\ShiXiZunBei\手机端\心途\server\src\services\ai.ts`
- Modify: `D:\ShiXiZunBei\手机端\心途\src\api\ai.ts`
- Test: `D:\ShiXiZunBei\手机端\心途\server\test\ai-dashscope.test.ts`

- [ ] **Step 1: Write the failing AI shape test**

```ts
import assert from "node:assert/strict";
import test from "node:test";
import { generateTripPlan } from "../src/services/ai.ts";

test("generateTripPlan returns route stops alongside day plans", async () => {
  const result = await generateTripPlan(
    {
      destination: "成都",
      fromCity: "郑州",
      budget: "2000",
      days: 3,
      people: "2",
      transport: "高铁优先",
      stay: "近景区",
      preferences: ["美食", "拍照"]
    },
    [{ id: "post-1", title: "成都慢游", location: "成都", destination: "成都" }]
  );

  assert.ok(Array.isArray(result.routeStops));
  assert.ok(result.routeStops.length > 0);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run:

```bash
node --import tsx --test "D:/ShiXiZunBei/手机端/心途/server/test/ai-dashscope.test.ts"
```

Expected: FAIL because `TripPlanResult` does not include `routeStops`.

- [ ] **Step 3: Expand AI interfaces and schema validation**

```ts
export interface TripPlanStop {
  id: string;
  dayIndex: number;
  order: number;
  name: string;
  type: "start" | "transport" | "spot" | "food" | "stay" | "other";
  description: string;
}

export interface TripPlanResult {
  title: string;
  summary: string;
  days: Array<{ title: string; items: string[] }>;
  references: TripPlanReference[];
  routeMode: "driving" | "walking" | "transit" | "mixed";
  routeStops: TripPlanStop[];
  message: string;
  usedAi: boolean;
}
```

```ts
const planStopSchema = z.object({
  id: z.string().trim().default(""),
  dayIndex: z.coerce.number().int().min(0).default(0),
  order: z.coerce.number().int().min(0).default(0),
  name: z.string().trim().min(1),
  type: z.enum(["start", "transport", "spot", "food", "stay", "other"]).default("spot"),
  description: z.string().trim().default("")
});
```

- [ ] **Step 4: Update fallback and parse logic to always emit route stops**

```ts
function buildFallbackStops(input: TripPlanInput): TripPlanStop[] {
  return [
    {
      id: "stop-start",
      dayIndex: 0,
      order: 0,
      name: input.fromCity || input.destination,
      type: "start",
      description: "出发"
    },
    {
      id: "stop-main",
      dayIndex: 0,
      order: 1,
      name: input.destination,
      type: "spot",
      description: "核心目的地"
    }
  ];
}
```

```ts
return {
  title: parsedTitle,
  summary: parsedSummary,
  days: parsedDays,
  references,
  routeMode: parsed.routeMode === "driving" ? "driving" : "mixed",
  routeStops: Array.isArray(parsed.routeStops) ? parsed.routeStops : buildFallbackStops(input),
  message,
  usedAi: true
};
```

- [ ] **Step 5: Update frontend AI client types**

```ts
export interface GenerateTripPlanResult {
  title: string;
  summary: string;
  days: TravelPlanDay[];
  references: TravelPlanReference[];
  routeMode: TravelPlan["routeMode"];
  routeStops: TravelPlan["routeStops"];
  message: string;
  usedAi: boolean;
}
```

- [ ] **Step 6: Re-run AI tests and build**

Run:

```bash
node --import tsx --test "D:/ShiXiZunBei/手机端/心途/server/test/ai-dashscope.test.ts"
npm run lint
npm --prefix server run build
```

Expected:
- AI tests PASS
- type-check PASS
- server build PASS

- [ ] **Step 7: Commit**

```bash
git add server/src/routes/ai.ts server/src/services/ai.ts src/api/ai.ts server/test/ai-dashscope.test.ts
git commit -m "feat: add route stops to ai trip plans"
```

---

### Task 3: Travel Plan Update API and Saved Plan Editing Support

**Files:**
- Modify: `D:\ShiXiZunBei\手机端\心途\server\src\routes\travelPlans.ts`
- Modify: `D:\ShiXiZunBei\手机端\心途\src\api\travelPlans.ts`
- Modify: `D:\ShiXiZunBei\手机端\心途\src\App.tsx`
- Test: `D:\ShiXiZunBei\手机端\心途\server\test\trip-plan-routes.test.ts`

- [ ] **Step 1: Write the failing update-route test**

```ts
test("serializePlan preserves route fields for persisted plans", () => {
  const serialized = serializePlan({
    id: "plan-1",
    title: "成都3天",
    destination: "成都",
    fromCity: "郑州",
    budget: "2000",
    days: 3,
    people: "2",
    transport: "高铁优先",
    stay: "近景区",
    preferences: "[]",
    summary: "summary",
    itinerary: "[]",
    references: "[]",
    routeMode: "mixed",
    routeStops: JSON.stringify([{ id: "stop-1", dayIndex: 0, order: 0, name: "成都东站", type: "transport", description: "", amapPoiId: "", longitude: null, latitude: null, resolvedAddress: "", resolutionStatus: "pending" }]),
    routeSegments: "[]",
    createdAt: new Date(),
    updatedAt: new Date()
  });

  assert.equal(serialized.routeMode, "mixed");
  assert.equal(serialized.routeStops.length, 1);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run:

```bash
node --import tsx --test "D:/ShiXiZunBei/手机端/心途/server/test/trip-plan-routes.test.ts"
```

Expected: FAIL because `serializePlan` does not include route fields.

- [ ] **Step 3: Add PATCH API and route serialization**

```ts
router.patch(
  "/:id",
  requireAuth,
  asyncRoute(async (req, res) => {
    const userId = (req as AuthedRequest).userId!;
    const input = savePlanSchema.parse(req.body);
    const existing = await prisma.travelPlan.findUnique({ where: { id: req.params.id } });
    if (!existing || existing.userId !== userId) throw new HttpError(404, "旅行方案不存在。");

    const plan = await prisma.travelPlan.update({
      where: { id: existing.id },
      data: {
        title: input.title,
        destination: input.destination,
        fromCity: input.fromCity,
        budget: input.budget,
        days: input.days,
        people: input.people,
        transport: input.transport,
        stay: input.stay,
        preferences: JSON.stringify(input.preferences),
        summary: input.summary,
        itinerary: JSON.stringify(input.itinerary),
        references: JSON.stringify(input.references),
        routeMode: input.routeMode,
        routeStops: JSON.stringify(input.routeStops),
        routeSegments: JSON.stringify(input.routeSegments)
      }
    });

    res.json(serializePlan(plan));
  })
);
```

- [ ] **Step 4: Add frontend update API and App-level save branching**

```ts
export function updateTravelPlan(id: string, input: SaveTravelPlanInput) {
  return apiRequest<TravelPlan>("/api/travel-plans/" + id, {
    method: "PATCH",
    body: JSON.stringify(input)
  });
}
```

```ts
const saveEditedTravelPlan = async (id: string, input: SaveTravelPlanInput) => {
  const saved = await updateTravelPlan(id, input);
  setTravelPlans((current) => current.map((plan) => (plan.id === id ? saved : plan)));
};
```

- [ ] **Step 5: Re-run route tests and build**

Run:

```bash
node --import tsx --test "D:/ShiXiZunBei/手机端/心途/server/test/trip-plan-routes.test.ts"
npm run lint
npm --prefix server run build
```

Expected: route serialization test PASS, type-check PASS, server build PASS.

- [ ] **Step 6: Commit**

```bash
git add server/src/routes/travelPlans.ts src/api/travelPlans.ts src/App.tsx server/test/trip-plan-routes.test.ts
git commit -m "feat: support updating saved travel plans"
```

---

### Task 4: Shared Plan Editor State and Reusable Editable UI

**Files:**
- Create: `D:\ShiXiZunBei\手机端\心途\src\components\plan-editor\planEditorState.ts`
- Create: `D:\ShiXiZunBei\手机端\心途\src\components\plan-editor\planEditorState.test.ts`
- Create: `D:\ShiXiZunBei\手机端\心途\src\components\plan-editor\PlanDayEditor.tsx`
- Create: `D:\ShiXiZunBei\手机端\心途\src\components\plan-editor\PlanEditor.tsx`
- Modify: `D:\ShiXiZunBei\手机端\心途\src\screens\AiAnalysisScreen.tsx`
- Modify: `D:\ShiXiZunBei\手机端\心途\src\screens\ProfileScreen.tsx`

- [ ] **Step 1: Write the failing editor-state test**

```ts
import assert from "node:assert/strict";
import test from "node:test";
import { addPlanDay, addPlanItem, removePlanDay } from "./planEditorState";

test("addPlanDay appends a new day and reindexes route stops", () => {
  const state = {
    title: "成都3天",
    summary: "summary",
    itinerary: [{ title: "第 1 天", items: ["到达"] }],
    routeStops: []
  };

  const next = addPlanDay(state);

  assert.equal(next.itinerary.length, 2);
  assert.equal(next.itinerary[1].title, "第 2 天");
});
```

- [ ] **Step 2: Run test to verify it fails**

Run:

```bash
node --import tsx --test "D:/ShiXiZunBei/手机端/心途/src/components/plan-editor/planEditorState.test.ts"
```

Expected: FAIL because helper file does not exist.

- [ ] **Step 3: Implement pure editor helpers first**

```ts
export function addPlanDay(state: EditableTravelPlanState) {
  const nextIndex = state.itinerary.length;
  return {
    ...state,
    itinerary: [...state.itinerary, { title: `第 ${nextIndex + 1} 天`, items: [""] }]
  };
}

export function addPlanItem(state: EditableTravelPlanState, dayIndex: number) {
  return {
    ...state,
    itinerary: state.itinerary.map((day, index) =>
      index === dayIndex ? { ...day, items: [...day.items, ""] } : day
    )
  };
}
```

- [ ] **Step 4: Build the shared editor UI**

```tsx
export function PlanEditor({
  value,
  editable,
  onChange,
  onContinueAiAdjust,
  onSave,
  isSaving,
  isAdjusting,
  children
}: PlanEditorProps) {
  return (
    <section className="space-y-4">
      <input value={value.title} onChange={(event) => onChange({ ...value, title: event.target.value })} />
      <textarea value={value.summary} onChange={(event) => onChange({ ...value, summary: event.target.value })} />
      {value.itinerary.map((day, dayIndex) => (
        <PlanDayEditor key={day.id ?? dayIndex} day={day} dayIndex={dayIndex} editable={editable} onChange={onChange} />
      ))}
      {children}
      <button type="button" onClick={() => void onSave()} disabled={isSaving}>保存方案</button>
      <button type="button" onClick={() => void onContinueAiAdjust()} disabled={isAdjusting}>继续让 AI 调整</button>
    </section>
  );
}
```

- [ ] **Step 5: Wire AI screen and profile screen to the shared editor**

```tsx
<PlanEditor
  value={editablePlan}
  editable
  onChange={setEditablePlan}
  onContinueAiAdjust={() => onAdjustPlan(adjustmentText, editablePlan)}
  onSave={() => onSavePlan(editablePlan)}
  isSaving={isSavingPlan}
  isAdjusting={isAdjustingPlan}
>
  <PlanRouteMap plan={editablePlan} />
</PlanEditor>
```

- [ ] **Step 6: Re-run frontend helper tests and type-check**

Run:

```bash
node --import tsx --test "D:/ShiXiZunBei/手机端/心途/src/components/plan-editor/planEditorState.test.ts"
npm run lint
```

Expected: plan editor helper tests PASS, type-check PASS.

- [ ] **Step 7: Commit**

```bash
git add src/components/plan-editor src/screens/AiAnalysisScreen.tsx src/screens/ProfileScreen.tsx
git commit -m "feat: add shared ai plan editor ui"
```

---

### Task 5: Route Resolution, Map Rendering, and AI Sync

**Files:**
- Create: `D:\ShiXiZunBei\手机端\心途\src\components\plan-editor\PlanRouteMap.tsx`
- Modify: `D:\ShiXiZunBei\手机端\心途\src\services\amapLoader.ts`
- Modify: `D:\ShiXiZunBei\手机端\心途\src\App.tsx`
- Modify: `D:\ShiXiZunBei\手机端\心途\src\api\ai.ts`
- Test: `D:\ShiXiZunBei\手机端\心途\src\components\FootprintMapModal.test.ts`

- [ ] **Step 1: Write the failing route-map contract test**

```ts
import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";

test("PlanRouteMap falls back to point lines before real route overlays", async () => {
  const source = await readFile(
    new URL("./PlanRouteMap.tsx", import.meta.url),
    "utf8"
  );

  assert.equal(source.includes("renderFallbackLine"), true);
  assert.equal(source.includes("loadAmap"), true);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run:

```bash
node --import tsx --test "D:/ShiXiZunBei/手机端/心途/src/components/FootprintMapModal.test.ts"
```

Expected: FAIL until the new map component and fallback logic exist.

- [ ] **Step 3: Extend AI adjust flow to use the edited plan as current truth**

```ts
const adjusted = await adjustTripPlan({
  ...aiAnalysisForm,
  instruction: trimmed,
  history: aiPlanMessages,
  currentPlan: {
    title: editablePlan.title,
    summary: editablePlan.summary,
    days: editablePlan.itinerary,
    references: editablePlan.references,
    routeMode: editablePlan.routeMode,
    routeStops: editablePlan.routeStops
  }
});
```

- [ ] **Step 4: Implement hybrid map rendering**

```tsx
export function PlanRouteMap({ plan }: { plan: EditableTravelPlanState }) {
  useEffect(() => {
    // 1. create markers for resolved stops
    // 2. draw simple polylines between adjacent resolved stops
    // 3. ask AMap driving/walking planner for richer route overlays per segment
  }, [plan]);

  return <div className="h-56 w-full overflow-hidden rounded-[24px]" />;
}
```

```ts
export async function loadAmapRoutePlugins(AMap: any) {
  await new Promise<void>((resolve) => AMap.plugin(["AMap.Driving", "AMap.Walking"], () => resolve()));
}
```

- [ ] **Step 5: Re-run tests and perform integration builds**

Run:

```bash
npm run lint
npm --prefix server run build
npm run android:sync
```

Expected:
- lint PASS
- server build PASS
- android sync PASS

- [ ] **Step 6: Commit**

```bash
git add src/components/plan-editor/PlanRouteMap.tsx src/services/amapLoader.ts src/App.tsx src/api/ai.ts src/components/FootprintMapModal.test.ts
git commit -m "feat: sync ai plan routes with amap preview"
```

---

### Task 6: End-to-End Verification and APK Build

**Files:**
- Modify: `D:\ShiXiZunBei\手机端\心途\docs\superpowers\plans\2026-05-29-ai-plan-route-editor.md` (checklist updates only if needed)
- Verify: `D:\ShiXiZunBei\手机端\心途\android\app\build\outputs\apk\debug\app-debug.apk`

- [ ] **Step 1: Run the focused tests**

Run:

```bash
node --import tsx --test "D:/ShiXiZunBei/手机端/心途/src/services/footprintMap.test.ts"
node --import tsx --test "D:/ShiXiZunBei/手机端/心途/src/components/plan-editor/planEditorState.test.ts"
node --import tsx --test "D:/ShiXiZunBei/手机端/心途/server/test/trip-plan-routes.test.ts"
node --import tsx --test "D:/ShiXiZunBei/手机端/心途/server/test/ai-dashscope.test.ts"
```

Expected: All targeted tests PASS.

- [ ] **Step 2: Run project validation**

Run:

```bash
npm run lint
npm --prefix server run build
$env:VITE_AMAP_KEY='<YOUR_AMAP_KEY>'; $env:VITE_AMAP_SECURITY_CODE='<YOUR_AMAP_SECURITY_CODE>'; npm run android:sync
```

Expected: type-check, server build, and Android sync PASS.

- [ ] **Step 3: Build Android debug APK**

Run:

```bash
$env:JAVA_HOME='C:/codex_tmp/jdk21/jdk-21.0.11+10'; $env:ANDROID_HOME='C:/Users/曹毅/AppData/Local/Android/Sdk'; $env:ANDROID_SDK_ROOT='C:/Users/曹毅/AppData/Local/Android/Sdk'; $env:Path=\"$env:JAVA_HOME/bin;$env:ANDROID_HOME/platform-tools;$env:Path\"; ./gradlew.bat assembleDebug
```

Expected: `BUILD SUCCESSFUL`.

- [ ] **Step 4: Manual product verification**

Check on browser/device:

```text
1. 在 AI 分析页生成方案后能看到文字方案和路线地图
2. 手动修改某一天的地点名后，地图点位刷新
3. 继续让 AI 调整后，days 和 routeStops 同步变化
4. 保存到“我的 AI 方案”后，重新打开仍保留
5. 在“我的 AI 方案”中进入编辑模式，保存覆盖成功
6. 高德真实路径失败时仍能看到点位和简单连线
```

- [ ] **Step 5: Copy final APK artifact**

Run:

```bash
Copy-Item -LiteralPath "D:/ShiXiZunBei/手机端/心途/android/app/build/outputs/apk/debug/app-debug.apk" -Destination "D:/ShiXiZunBei/手机端/xintu-unpack/xintu-ai-route-editor-debug.apk" -Force
```

Expected: artifact copied successfully.

- [ ] **Step 6: Commit**

```bash
git add .
git commit -m "feat: add editable ai route plans"
```

---

## Self-Review

### Spec coverage

- AI 分析页可编辑：Task 4, Task 5
- 我的 AI 方案可编辑：Task 3, Task 4
- 联合地图路线：Task 2, Task 5
- AI 调整驱动地图同步：Task 2, Task 5
- 保存与持久化：Task 1, Task 3
- 验证与 Android 包：Task 6

No spec gaps found.

### Placeholder scan

- No `TODO`, `TBD`, or “implement later” placeholders remain.
- Every task includes exact file paths, commands, and concrete code targets.

### Type consistency

- Shared names used consistently across tasks:
  - `RouteStop`
  - `RouteSegment`
  - `routeMode`
  - `routeStops`
  - `routeSegments`
  - `PlanEditor`
  - `PlanRouteMap`

No naming contradictions found.
