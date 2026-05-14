# Agent.md

This file defines the backend concepts and process for this project so future prompts stay consistent.

## Core Concepts
- Use Firebase Realtime Database as the backend.
- Keep top-level RTDB nodes plural: `rawMaterials`, `recipes`, `finishedGoods`, `production`, `waste`, `users`, `counters`, `analytics`.
- Add audit fields to writes: `createdAt`, `updatedAt`, and `createdBy` when available.
- Prefer denormalized data for list views and analytics because RTDB queries are limited.
- Use transactions for stock and quantity changes.
- Keep all DB access behind `src/lib/db.ts` helpers.

## Process
1. Confirm the entity and the RTDB path before coding.
2. Add or update TypeScript interfaces in `src/types/`.
3. Add helper functions in `src/lib/db.ts`.
4. Wire the React component to the realtime listener and CRUD helpers.
5. Validate with `npm run build` and fix any TypeScript or runtime issues.
6. Document the next backend step if the feature is only partially complete.

## Working Rules
- Do not switch to Firestore unless the user asks.
- Use realtime listeners for list screens.
- Use `push()` for new records, `set()` for full replacement, `update()` for partial changes, and `runTransaction()` for quantity changes.
- Use `window.confirm()` only for simple destructive actions in the UI.
- For now, keep auth simple and avoid adding server-side logic unless requested.

## Current Priority
- RawMaterials is the first live CRUD entity.
- After that, wire Recipes, FinishedGoods, Production, and Waste using the same pattern.
