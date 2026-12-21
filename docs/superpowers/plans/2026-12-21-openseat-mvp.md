# OpenSeat MVP Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build an interactive, mobile-first, responsive web MVP for **OpenSeat**—a low-pressure dating and spontaneous local hangout app where people claim open seats at real local tables instead of 1-on-1 swiping.

**Architecture:** A React + TypeScript + Vite + Tailwind CSS v4 single-page application organized around a typed async `TableService` repository boundary (`MockTableService` backed by realistic seed data and `localStorage`) consumed through `OpenSeatProvider`. Discover combines a pointer-draggable `Deck` and a responsive `List` under unified filter chips, while Create Table, My Tables, and Seated Group Chat share reactive state so every action updates across views immediately.

**Tech Stack:** React 19, TypeScript 5, Vite 6, Tailwind CSS 4 (`@tailwindcss/vite`), `lucide-react`, Vitest, `@testing-library/react`, `jsdom`.

**Spec:** [2026-12-21-openseat-mvp-design.md](file:///c:/Users/gtzop/OneDrive/Desktop/OpenSeat/docs/superpowers/specs/2026-12-21-openseat-mvp-design.md)

## Global Constraints

- Exact Brand Copy: App Name `OpenSeat`; Primary Tagline `"Meet your person at the table."`; Secondary / Landing Line `"Skip the interview. Pull up a chair."`; Primary CTA `"Pull up a chair"` / `"Explore Open Seats"`.
- Terminology: Never use `"Match"`, `"Matched"`, or `"Date Idea"`. Use `"Claimed"`, `"Seated"`, `"You're in"`, `"Table"`, and `"Open Seat"`.
- Color Tokens: Cream background `#FAF6F0`, Card surface `#FFFDF9`, Elevated paper `#F4EDE3`, Terracotta accent `#D96B43`, Deep charcoal ink `#221F1D`, Muted sand border `#E6DCCF`, Sage seated badge `#3E6B52` on `#E7F1EB`.
- Zero generic placeholder copy (`Lorem ipsum`, `Sample Title`, `User 1`) anywhere in UI or seed data.
- All state mutations go through `TableService` so a `SupabaseTableService` can drop in later without UI changes.

## Review Focus

- Requesting a `+1` when `openSeatsRemaining < 2` on a `+1 welcome` table: UI must disable `+1` with `"1 open seat left — solo only"` and `TableService.requestSeat` must throw a validation error.
- Accepting a request that fills the last open seat (`openSeatsRemaining === 0`): table drops out of Discover while staying in My Tables with Group Chat unlocked.
- Sending empty/whitespace messages or attempting to chat on non-`Seated` tables: composer ignores blank strings and service rejects chat on non-`Seated` requests.
- Viewing/swiping the user's own hosted table in Discover: displays `"Hosting · Your Table"` and `"Manage in My Tables"` instead of `Skip`/`Request a seat`, and Deck advances past it cleanly without hiding it from My Tables.
- Corrupt `localStorage` JSON or blank required fields in Create Table: `MockTableService` recovers cleanly to `SEED_STATE`, and Create Table enforces inline validation before calling `createTable`.

---

### Task 1: Project Scaffolding, Tailwind Warm Café Theme & Brand Mark

**Files:**
- Create: `package.json`
- Create: `vite.config.ts`
- Create: `tsconfig.json`
- Create: `tsconfig.app.json`
- Create: `index.html`
- Create: `src/index.css`
- Create: `src/test/setup.ts`
- Create: `src/components/OpenSeatLogo.tsx`

**Interfaces:**
- Produces:
  - `OpenSeatLogo(props: { size?: 'sm' | 'md' | 'lg'; showWordmark?: boolean; className?: string }): JSX.Element`
  - Working `npm run test` (Vitest) and `npm run build` (Vite + TypeScript) toolchain.

- [ ] **Step 1: Initialize `package.json` and Vite/TypeScript config**

Write `package.json`, `vite.config.ts`, `tsconfig.json`, `tsconfig.app.json`, and `index.html` (with `Plus Jakarta Sans` font link and `"OpenSeat — Meet your person at the table."` title). Install `react`, `react-dom`, `lucide-react`, and devDependencies (`vite`, `@vitejs/plugin-react`, `tailwindcss`, `@tailwindcss/vite`, `typescript`, `@types/react`, `@types/react-dom`, `vitest`, `@testing-library/react`, `@testing-library/jest-dom`, `@testing-library/user-event`, `jsdom`).

- [ ] **Step 2: Configure Tailwind v4 warm café/lounge tokens in `src/index.css` and Vitest setup in `src/test/setup.ts`**

Define `@import "tailwindcss";` and `@theme` variables (`--color-cream: #FAF6F0`, `--color-card: #FFFDF9`, `--color-paper: #F4EDE3`, `--color-terracotta: #D96B43`, `--color-terracotta-dark: #C45934`, `--color-terracotta-soft: #FCECE5`, `--color-charcoal: #221F1D`, `--color-charcoal-muted: #5C5550`, `--color-sand: #E6DCCF`, `--color-sand-soft: #F2E9DD`, `--color-sage: #3E6B52`, `--color-sage-soft: #E7F1EB`, `--font-sans: "Plus Jakarta Sans", ui-sans-serif, system-ui, sans-serif`) plus subtle glow keyframe animation for open seat circles.

- [ ] **Step 3: Write failing test for `OpenSeatLogo`**

Create `src/components/__tests__/OpenSeatLogo.test.tsx` asserting the SVG logo renders the glowing open seat emblem and optional `"OpenSeat"` wordmark.

- [ ] **Step 4: Run test to verify it fails**

Run: `npx vitest run src/components/__tests__/OpenSeatLogo.test.tsx`
Expected: FAIL (`Cannot find module '../OpenSeatLogo'`)

- [ ] **Step 5: Implement `OpenSeatLogo` in `src/components/OpenSeatLogo.tsx`**

Render a minimalist geometric booth/table arc with two filled companion circles (`#221F1D`) and one glowing open seat circle (`#D96B43` stroke + soft radial glow) next to optional `"OpenSeat"` wordmark.

- [ ] **Step 6: Run test to verify it passes**

Run: `npx vitest run src/components/__tests__/OpenSeatLogo.test.tsx`
Expected: PASS

---

### Task 2: Domain Types, Realistic Seed Data & Supabase-Ready `TableService`

**Files:**
- Create: `src/types/openseat.ts`
- Create: `src/data/seedData.ts`
- Create: `src/services/tableService.ts`
- Test: `src/services/__tests__/tableService.test.ts`

**Interfaces:**
- Produces (`src/types/openseat.ts`):
  - `UserProfile`, `TableVibe`, `TableParticipant`, `TableListing`, `SeatStatus`, `SeatRequest`, `ChatMessage`, `OpenSeatSnapshot`, `CreateTableInput`, `RequestSeatInput`
- Produces (`src/services/tableService.ts`):
  - `TableService` interface: `getSnapshot()`, `createTable(input)`, `requestSeat(input)`, `respondToRequest(requestId, decision: 'Seated' | 'Declined')`, `sendMessage(tableId, text)`, `updateProfile(patch)`, `resetDemo()`
  - `MockTableService` class + `createTableService()` factory.

- [ ] **Step 1: Define `src/types/openseat.ts` and `src/data/seedData.ts`**

Create exact TypeScript types matching the spec and realistic local hangouts (at least 6 Discover tables covering `"Tonight"`, `"Group-first"`, and `"+1 welcome"`, including `"Bowling at 8 PM"`, `"Late-night ramen"`, `"Board games & craft beer"`, plus 1 pre-seeded user-hosted table with 2 incoming requests, 2 pre-seeded user requests showing `Pending`, `Claimed`, and `Seated` / `"You're in"`, and pre-seeded Group Chat messages for seated/hosted tables).

- [ ] **Step 2: Write failing tests in `src/services/__tests__/tableService.test.ts`**

Cover:
1. `getSnapshot` falls back cleanly to seed data when `localStorage` contains malformed JSON.
2. `createTable` prepends a new table owned by the current profile and initializes a system welcome message.
3. `requestSeat` creates `Pending` for standard tables, `Claimed` (decrementing `openSeatsRemaining`) for `instantClaim` tables, consumes 2 seats when `bringingPlusOne` is set, and rejects `bringingPlusOne` when `openSeatsRemaining < 2`.
4. `respondToRequest(id, 'Seated')` transitions request to `Seated`, decrements `openSeatsRemaining` (down to `0`), appends guest to `participants`, and adds a system message to chat; `'Declined'` restores seats if previously `Claimed`.
5. `sendMessage` ignores/rejects blank text and rejects messages for tables where the user is neither host nor `Seated`.

- [ ] **Step 3: Run tests to verify they fail**

Run: `npx vitest run src/services/__tests__/tableService.test.ts`
Expected: FAIL (`Cannot find module '../tableService'`)

- [ ] **Step 4: Implement `MockTableService` in `src/services/tableService.ts`**

Implement clean async methods backed by `localStorage` (`openseat_mvp_state_v1`), enforcing all capacity, `+1`, `Claimed`/`Seated`, and chat invariants.

- [ ] **Step 5: Run tests to verify they pass**

Run: `npx vitest run src/services/__tests__/tableService.test.ts`
Expected: PASS (all 5+ cases)

---

### Task 3: `OpenSeatProvider` State Context, Toast System & Responsive Shell

**Files:**
- Create: `src/context/OpenSeatContext.tsx`
- Create: `src/components/ToastBanner.tsx`
- Create: `src/components/AppShell.tsx`
- Test: `src/context/__tests__/OpenSeatContext.test.tsx`

**Interfaces:**
- Consumes: `TableService`, `OpenSeatSnapshot`, `OpenSeatLogo`
- Produces:
  - `OpenSeatProvider`, `useOpenSeat()` returning state (`snapshot`, `loading`, `hasEnteredApp`, `activeTab`, `discoverFilter`, `discoverMode`, `skippedTableIds`, `activeChatTableId`, `toasts`) and actions (`enterApp`, `setActiveTab`, `setDiscoverFilter`, `setDiscoverMode`, `skipTable`, `resetSkipped`, `createTable`, `requestSeat`, `respondToRequest`, `sendMessage`, `updateProfile`, `resetDemo`, `openTableChat`, `closeTableChat`, `dismissToast`).
  - `AppShell` with mobile bottom nav (`Discover`, `Host (+)`, `My Tables`, `Profile`) and desktop sidebar/header nav.

- [ ] **Step 1: Write failing test in `src/context/__tests__/OpenSeatContext.test.tsx`**

Verify:
1. Calling `respondToRequest(id, 'Seated')` updates `requests` to `Seated` and emits a `"You're in!"` toast.
2. Calling `skipTable(id)` filters the table from Discover until `resetSkipped()` is called.
3. Calling `createTable(...)` adds the table and navigates cleanly.

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/context/__tests__/OpenSeatContext.test.tsx`
Expected: FAIL

- [ ] **Step 3: Implement `OpenSeatContext.tsx`, `ToastBanner.tsx`, and `AppShell.tsx`**

Build the context wrapper around `TableService`, understated warm terracotta/sage toast cards (`"You're in!"`), and responsive `AppShell` (mobile bottom bar with pending/seated count badge + desktop left rail/top bar).

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/context/__tests__/OpenSeatContext.test.tsx`
Expected: PASS

---

### Task 4: Landing / Onboarding Screen & Profile View

**Files:**
- Create: `src/components/LandingScreen.tsx`
- Create: `src/components/ProfileView.tsx`
- Test: `src/components/__tests__/LandingAndProfile.test.tsx`

**Interfaces:**
- Consumes: `useOpenSeat()`, `OpenSeatLogo`
- Produces: `LandingScreen`, `ProfileView`

- [ ] **Step 1: Write failing tests in `src/components/__tests__/LandingAndProfile.test.tsx`**

Assert:
1. `LandingScreen` renders `"OpenSeat"`, `"Meet your person at the table."`, `"Skip the interview. Pull up a chair."`, and clicking `"Pull up a chair"` calls `enterApp()`.
2. `ProfileView` allows editing `name`, `neighborhood`, `vibeBio`, and `+1` companion name, persisting updates into context, and triggering `"Reset demo data"`.

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx vitest run src/components/__tests__/LandingAndProfile.test.tsx`
Expected: FAIL

- [ ] **Step 3: Implement `LandingScreen.tsx` and `ProfileView.tsx`**

Design warm cream editorial landing screen with glowing open-seat visual preview cards (`"Bowling at 8 PM · 2 open seats · +1 welcome"`) and clean editable Profile card.

- [ ] **Step 4: Run tests to verify they pass**

Run: `npx vitest run src/components/__tests__/LandingAndProfile.test.tsx`
Expected: PASS

---

### Task 5: Discover Feed (`Deck | List`, Filter Chips, Swipe Card & Request Modal)

**Files:**
- Create: `src/components/SeatCircles.tsx`
- Create: `src/components/TableCard.tsx`
- Create: `src/components/RequestSeatModal.tsx`
- Create: `src/components/DiscoverView.tsx`
- Test: `src/components/__tests__/DiscoverView.test.tsx`

**Interfaces:**
- Consumes: `useOpenSeat()`, `TableListing`
- Produces: `SeatCircles`, `TableCard`, `RequestSeatModal`, `DiscoverView`

- [ ] **Step 1: Write failing tests in `src/components/__tests__/DiscoverView.test.tsx`**

Verify:
1. Filter chips (`All`, `Tonight`, `Group-first`, `+1 Welcome`) filter visible tables accurately.
2. Toggling `Deck` vs `List` switches between single focused card and multi-card feed while preserving active filter.
3. Clicking `Request a seat` opens `RequestSeatModal`; when `openSeatsRemaining === 1`, the `+1` toggle is disabled with `"1 open seat left — solo only"`.
4. Own hosted table in Discover displays `"Hosting · Your Table"` and `"Manage in My Tables"` instead of `Request a seat`, and Deck `"Next table"` advances past it cleanly.
5. Full tables (`openSeatsRemaining === 0`) do not render in Discover.

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx vitest run src/components/__tests__/DiscoverView.test.tsx`
Expected: FAIL

- [ ] **Step 3: Implement `SeatCircles.tsx`, `TableCard.tsx`, `RequestSeatModal.tsx`, and `DiscoverView.tsx`**

Include pointer-drag swipe support (`onPointerDown` / `onPointerMove` / `onPointerUp`) in `Deck` mode with visual `"Pull up a chair"` / `"Skip"` tilt feedback, clean CSS transition animations, and an undo/reset empty state.

- [ ] **Step 4: Run tests to verify they pass**

Run: `npx vitest run src/components/__tests__/DiscoverView.test.tsx`
Expected: PASS

---

### Task 6: Host Flow (`CreateTableView`), My Tables (`MyTablesView`), Group Chat (`TableChatDrawer`), and Root App Wiring

**Files:**
- Create: `src/components/CreateTableView.tsx`
- Create: `src/components/MyTablesView.tsx`
- Create: `src/components/TableChatDrawer.tsx`
- Create: `src/App.tsx`
- Create: `src/main.tsx`
- Test: `src/components/__tests__/HostAndMyTables.test.tsx`

**Interfaces:**
- Consumes: `useOpenSeat()`, `AppShell`, `LandingScreen`, `DiscoverView`, `ProfileView`
- Produces: Complete wired `App` entry point

- [ ] **Step 1: Write failing tests in `src/components/__tests__/HostAndMyTables.test.tsx`**

Verify:
1. `CreateTableView` shows inline validation if title/neighborhood is empty; submitting valid fields adds the new table to Discover and My Tables Hosting.
2. `MyTablesView` displays status pills (`Pending`, `Claimed`, `Seated` / `You're in`), lets the host click `Accept` -> updates request to `Seated` and shows `"You're in!"` toast, and lets `Decline` remove/decline the request.
3. Clicking a `Seated` / `You're in` table opens `TableChatDrawer`, where sending a non-empty message appends it to the thread while blank messages are ignored.

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx vitest run src/components/__tests__/HostAndMyTables.test.tsx`
Expected: FAIL

- [ ] **Step 3: Implement `CreateTableView.tsx`, `MyTablesView.tsx`, `TableChatDrawer.tsx`, `src/App.tsx`, and `src/main.tsx`**

Wire landing screen, navigation tabs, modals/drawers, and toast overlay cleanly.

- [ ] **Step 4: Run full test suite and production build**

Run: `npx vitest run && npm run build`
Expected: All test suites PASS and Vite TypeScript + bundle build succeeds with zero errors.
