# AI Analysis Game Gating Implementation Plan

> **For Codex:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan step-by-step.

**Goal:** Rebuild the AI analysis entry so users earn AI trip-plan generation credits by winning a lightweight travel-themed matching game. The gate applies only to `POST /api/ai/trip-plan`; publish-page AI polish and existing browsing/social flows remain unchanged.

## Scope

- Add backend persistence for daily game attempts and accumulated AI plan credits.
- Add game status/start/finish endpoints under the existing AI route.
- Require one AI plan credit for successful trip-plan generation.
- Add a travel memory matching game modal and status cards to the AI analysis page.
- Keep existing AI plan result, adjustment, and save flows.

## Backend Tasks

1. Extend Prisma schema with:
   - `AiGameState`: per-user credit and daily attempt counters.
   - `AiGameRound`: per-round audit data.
2. Add a MySQL migration for the new tables.
3. Add `server/src/services/aiGame.ts`:
   - Shanghai-day reset logic.
   - `getAiGameStatus`.
   - `startAiGame`.
   - `finishAiGame`.
   - `ensureAiPlanCredit`.
   - `consumeAiPlanCredit`.
4. Extend `server/src/routes/ai.ts`:
   - `GET /api/ai/game-status`
   - `POST /api/ai/game/start`
   - `POST /api/ai/game/finish`
   - Gate `POST /api/ai/trip-plan`; consume credit only after a successful generation.
5. Add focused service tests for reset, limits, rewards, and credit consumption.

## Frontend Tasks

1. Extend `src/api/ai.ts` with game status/start/finish APIs and response types.
2. Add `src/components/TravelMemoryGameModal.tsx`:
   - 3x4 matching cards.
   - 2-second preview.
   - 40-second limit.
   - Win grants one credit via backend finish endpoint.
3. Update `src/screens/AiAnalysisScreen.tsx`:
   - Add credit/status card.
   - Add game entry card.
   - Show matching game modal.
   - Disable/redirect generation when credits are 0.
4. Update `src/App.tsx`:
   - Load game status for logged-in users.
   - Refresh status after game finish and successful generation.
   - Preserve existing result/adjust/save behavior.

## Verification

- Run backend tests for AI game and existing auth/email tests.
- Run `npm run lint`.
- Run `npm --prefix server run build`.
- Run `npm run build:web`.
- If the build passes, run Android sync/build and prepare the next APK release.

## Risks

- Daily reset must use `Asia/Shanghai`, not server local timezone.
- AI generation failure must not consume a credit.
- The new game gate must not affect publish-page `AI润色`.
- Existing dirty worktree changes must be preserved.
