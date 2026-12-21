# OpenSeat MVP Design Specification

**Date:** 2026-12-21  
**Workspace:** `c:\Users\gtzop\OneDrive\Desktop\OpenSeat`  
**Stack:** React + TypeScript + Vite + Tailwind CSS

---

## 1. Intent & Why

**OpenSeat** is a mobile-first, responsive web MVP for low-pressure dating and spontaneous local hangouts. Instead of endless 1-on-1 swiping and small-talk interviews, people meet by claiming open seats at real local plans and group tables (e.g., bowling, late-night ramen, board games & craft beer, coffee walks), often with the option to bring a "+1" friend so first meetups feel safe, natural, and social.

---

## 2. Goals, Non-Goals, and Anti-Goals

### Goals
- Deliver an immediately interactive, end-to-end client-side MVP with realistic local hangouts, hosts, incoming requests, and table group chats.
- Enforce OpenSeat's exact brand copy, terminology, and warm café/lounge visual direction.
- Combine intentional single-card discovery (`Deck`) with scannable browsing (`List`) under one unified filter bar.
- Structure state and data mutations behind a typed async repository interface (`TableService`) so swapping mock storage for Supabase later requires changing only the service adapter.

### Non-Goals
- Real authentication, backend database persistence, push notifications, or live WebSockets (mocked cleanly behind `TableService` + `localStorage`).
- 1-on-1 direct messaging outside of seated Table Group Chats.
- Payment/ticketing, map SDK embeds, or external image CDN dependencies.

### Anti-Goals
- Neon dating-app pinks, casino/gamified slot-machine styling, or "Match / It's a Match!" copy.
- Generic placeholder text (`Lorem ipsum`, `Sample Title`, `User 1`).
- Competing horizontal swipe gestures and vertical page scrolling on mobile.

---

## 3. Brand, Copy & Visual System

### Exact Brand Copy & Terminology
- **App Name:** `OpenSeat`
- **Primary Tagline:** `"Meet your person at the table."`
- **Secondary / Landing Line:** `"Skip the interview. Pull up a chair."`
- **Primary Landing CTA:** `"Pull up a chair"` (with optional secondary link/sub-action `"Explore Open Seats"`)
- **Terminology Rules:**
  - Never use "Match" or "Matched". Use `"Claimed"`, `"Seated"`, or `"You're in"`.
  - Never use "Date Idea". Use `"Table"` or `"Open Seat"` (e.g., `"2 open seats for bowling at 8 PM"`).
  - Celebratory confirmation toast/card copy: `"You're in!"`

### Color Palette & Surfaces (Warm Café / Lounge)
- **Background (Cream / Warm Off-White):** `#FAF6F0` (card surface `#FFFDF9`, elevated warm paper `#F4EDE3`)
- **Primary Accent (Terracotta / Warm Coral):** `#D96B43` (hover `#C45934`, soft tint `#FCECE5`)
- **Text & Dark Surfaces (Deep Charcoal):** `#221F1D` (secondary ink `#5C5550`, dark button/badge surface `#2C2724`)
- **Borders & Subtle Badges (Muted Sand):** `#E6DCCF` (subtle dividers `#EDE4D8`, badge background `#F2E9DD`)
- **Status Tones (Warm & Grounded):**
  - `Seated` / `You're in`: Warm sage/olive (`#3E6B52` on `#E7F1EB`)
  - `Claimed`: Terracotta (`#B8502C` on `#FCECE5`)
  - `Pending`: Warm amber/ochre (`#9B6A24` on `#FBF1DF`)

### Logo Mark & Typography
- **Logo Mark (Custom SVG):** Minimalist geometric emblem combining a warm café chair/booth curve with a glowing open seat circle alongside filled companion circles (representing friends/guests already at the table).
- **Typography:** Clean, friendly sans-serif (`Plus Jakarta Sans` / `Inter` / system-ui fallback loaded cleanly via Google Fonts with solid local sans fallback) with strong contrast, relaxed line-height, and generous whitespace.

---

## 4. Approaches Considered & Selected

### Discover Feed Interaction
1. **Segmented `Deck | List` toggle (Selected):** Keeps filter chips (`All`, `Tonight`, `Group-first`, `+1 Welcome`) at the top alongside a compact `Deck | List` toggle. `Deck` shows one focused card at a time with swipe/drag + `Skip` / `Request a seat` actions; `List` renders all matching Tables in a responsive feed (1-col mobile, 2-col desktop) with direct quick actions. Both share the same filter state and underlying data.
2. **Deck pinned above List (Rejected):** Puts horizontal swipe gestures directly inside a vertically scrolling mobile page, causing gesture conflicts and crowding small viewports.

### State & Persistence Architecture
- **Typed `TableService` boundary + React Context (`OpenSeatProvider`) (Selected):** UI components dispatch typed async actions (`listTables`, `requestSeat`, `createTable`, `respondToRequest`, `sendMessage`, `updateProfile`, `resetDemo`). A `MockTableService` backed by initial realistic seed data and `localStorage` implements `TableService`. A future `SupabaseTableService` can drop into the provider without rewriting views.

---

## 5. Data Model (`src/types/openseat.ts`)

- **`UserProfile`**: `id`, `name`, `age`, `neighborhood`, `vibeBio`, `avatarInitials`, `avatarColor`, `plusOneDefault?: { name: string; relation: string } | null`
- **`TableVibe`**: `'Games & Drinks' | 'Food & Late Night' | 'Coffee & Walk' | 'Live & Local' | 'Active & Casual'`
- **`TableListing`**:
  - `id`, `title`, `vibe`, `dateTimeLabel` (e.g., `"Tonight · 8:00 PM"`), `isTonight: boolean`, `neighborhood` (e.g., `"Mission District"`), `venueHint` (e.g., `"Mission Bowl"`)
  - `openSeatsTotal: number` (1–4 open guest seats created by the host; excludes the host and any host's companion who are already seated), `openSeatsRemaining: number` (starts equal to `openSeatsTotal` or decremented by already-seated guests; when `0`, the table is full and hidden from Discover while remaining in My Tables)
  - `isGroupFirst: boolean`, `plusOneWelcome: boolean`, `instantClaim?: boolean`
  - `host: { id, name, age, vibeBio, avatarInitials, avatarColor, friendJoining?: { name: string; note: string } | null }`
  - `participants: Array<{ id, name, avatarInitials, avatarColor, role: 'host' | 'guest', plusOne?: string }>`
- **`SeatStatus`**: `'Pending' | 'Claimed' | 'Seated' | 'Declined'`
  - *Builder call on status semantics:*
    - `Pending`: Request sent to host, awaiting decision; does not decrement `openSeatsRemaining`.
    - `Claimed`: Spot is held for the user (decrements `openSeatsRemaining` by `1` or `2` if `+1`), e.g., via an instant-claim spontaneous table or host hold, awaiting final `"Seated"` confirmation.
    - `Seated` (badged `"Seated · You're in"`): Confirmed at the table; decrements `openSeatsRemaining` (if transitioning from `Pending`), adds the user (and optional `+1`) to `participants`, and unlocks the **Table Group Chat**.
    - `Declined`: Request declined by host (frees seat if previously `Claimed`).
- **`SeatRequest`**:
  - `id`, `tableId`, `requesterId`, `requesterName`, `requesterAge`, `requesterVibe`, `avatarInitials`, `avatarColor`
  - `note?: string`, `bringingPlusOne?: string | null`, `seatsRequested: 1 | 2` (bringing a `+1` consumes `2` seats; disabled in the Request modal with a `"1 seat left — solo only"` note when `openSeatsRemaining < 2`), `status: SeatStatus`, `createdAt: string`
- **`ChatMessage`**:
  - `id`, `tableId`, `senderId`, `senderName`, `avatarInitials`, `text`, `timestampLabel`, `isSystem?: boolean`

*(Builder call: include realistic pre-seeded hosts, 6–7 diverse local Tables across categories, 2–3 pre-existing incoming requests on a Table the user is hosting, 2 pre-existing user requests—one `Seated` / `"You're in"` with active group chat messages and one `Pending` or `Claimed`—so every tab feels alive on first launch.)*

---

## 6. Core Views & User Flows

### 1. Landing / Onboarding Screen
- Full-bleed warm cream canvas with subtle ambient glow and the **OpenSeat** logo mark.
- Exact copy:
  - `"Meet your person at the table."`
  - `"Skip the interview. Pull up a chair."`
- Compact preview pill/cards showing what a Table looks like (e.g., `"Bowling at 8 PM · 2 open seats · +1 welcome"`).
- Primary CTA button: `"Pull up a chair"` (plus subtle secondary link `"Explore Open Seats"`), both transitioning smoothly into the Discover Feed. Users can also revisit or view app info cleanly.

### 2. Discover Feed (`Deck | List` + Filters)
- **Top Bar:** Filter chips: `All`, `Tonight`, `Group-first`, `+1 Welcome` + segmented `Deck | List` toggle + remaining count badge.
- **Table Card Anatomy:**
  - Header badges: Time & neighborhood (`"Tonight · 8:00 PM · Lower Haight"`), open seats indicator (`"2 open seats"`), plus `"Group-first"` and/or `"+1 welcome"` pills when applicable.
  - Plan title (e.g., `"Bowling at 8 PM"`, `"Late-night ramen"`, `"Board games & craft beer"`).
  - Visual seat strip: filled circles for folks already seated + glowing/outlined open seat circles.
  - Host preview: Avatar, name, age, short vibe bio, and optional friend joining line (e.g., `"Joined by Maya (friend)"`).
- **Deck Mode:**
  - Interactive pointer-drag / swipe card stack (swipe left = Skip, swipe right = Request a seat) plus crisp `Skip` and `Request a seat` buttons below.
  - Smooth exit/entrance animations; empty state offers `"Reset skipped tables"` or `"Host your own table"`.
- **List Mode:**
  - Responsive grid/list of all filtered Tables not yet skipped/requested, each showing card details and direct `Skip` and `Request a seat` actions.
- **Request a Seat Flow:**
  - Clicking `"Request a seat"` (or swiping right) opens a lightweight bottom sheet / modal for that Table with:
    - Optional 1-line note input (e.g., `"I'll bring spare quarters for the arcade"`).
    - Optional `Bring my +1` toggle (only shown when `table.plusOneWelcome` is true; consumes 2 seats, so disabled with `"1 seat left — solo only"` if `openSeatsRemaining < 2`).
    - Submit sends the request (`Claimed` if `table.instantClaim` is true, otherwise `Pending`), shows a clear toast (`"Seat claimed!"` or `"Seat requested!"`), and `"You're in!"` celebratory toast when Seated.
- **Own Hosted Tables in Discover *(builder call)*:**
  - Newly created user tables appear at the top of Discover (and in My Tables) with a `"Hosting · Your Table"` badge and a `"Manage in My Tables"` CTA instead of `Skip` / `Request a seat`. In Deck mode, swiping or tapping `"Next table"` advances past it without hiding/deleting it.

### 3. Create a Table (Host Flow)
- Accessible from the primary `Host (+)` nav item (modal on desktop/mobile or dedicated tab view—builder call: clean dedicated view/sheet accessible from nav).
- Fields:
  - Plan title (with helpful placeholder like `"Thursday trivia at The Attic"`)
  - Vibe / category selector (`Games & Drinks`, `Food & Late Night`, `Coffee & Walk`, `Live & Local`, `Active & Casual`)
  - Date & time picker/presets (e.g., Tonight / Tomorrow / This Weekend + time)
  - Rough location / neighborhood
  - Total open seats (`1` to `4` segmented selector — represents open guest seats beyond the host)
  - Toggle: `"+1 welcome / Bring a friend"` (and optional toggle `"I'm bringing a friend"` with friend's first name)
- Submitting calls `createTable`, prepends the new Table to the Discover feed and "Hosting" list in My Tables, shows an understated confirmation toast, and navigates to Discover or My Tables.

### 4. My Tables & Seated Status + Group Chat
- Two clear sections (or segmented sub-tabs `Attending` / `Hosting` with counts):
  - **Hosting:** Lists Tables the user created (including a pre-seeded hosted Table with realistic incoming seat requests). Each incoming request shows requester name, age, vibe bio, optional 1-line note, `+1` badge if bringing a friend, and `Accept` / `Decline` buttons.
    - Clicking `Accept` marks the request `"Seated"`, decrements open seats (clamped at 0), adds the guest to the table's participants & group chat with a system line, and triggers an understated celebratory toast (`"Seated! You're in at the table"` / `"You're in!"`).
    - Clicking `Decline` removes/marks the request declined smoothly.
  - **Requested / Attending:** Lists Tables the user requested to join, displaying clear status pills: `"Pending"`, `"Claimed"`, `"Seated"`, or `"You're in"`.
  - **Table Group Chat:** Clicking any `"Seated"` / `"You're in"` table (or a hosted table) opens a dedicated Group Chat drawer/view for that specific table showing:
    - Table header (plan title, time, neighborhood, seated attendees chips).
    - Message thread with timestamps and host/guest avatars.
    - Quick-reply composer to send messages immediately.

### 5. Profile View
- Editable card for the current user (`name`, `age`, `neighborhood`, `vibeBio`, optional default `+1 friend` companion name).
- Changes immediately reflect on new Tables hosted, seat requests sent, and Group Chat messages.
- Includes a subtle `"Reset demo data"` action so evaluators can replay the full flow cleanly.

---

## 7. Responsive Navigation & Layout

- **Mobile (`< md`):** Fixed bottom navigation bar with 4 items: `Discover`, `Host (+)`, `My Tables` (with badge for pending incoming/seated updates), `Profile`. Single-column max-width container with comfortable bottom padding.
- **Desktop (`>= md`):** Clean left sidebar or top navigation bar (warm cream surface with sand border, OpenSeat logo mark, and the 4 nav items) framing a spacious centered workspace (`max-w-5xl`).

---

## 8. Left to the Builder

- Exact Tailwind spacing, shadow tokens, and transition timing curves.
- SVG icon set (`lucide-react`) and custom `OpenSeatLogo` SVG geometry.
- Exact realistic mock data copy (names, ages, neighborhoods, table titles, chat messages) ensuring zero placeholder text.
- Component decomposition and unit/integration tests (e.g., Vitest + React Testing Library) verifying core state transitions (`requestSeat`, `createTable`, `acceptRequest` -> `"Seated"`, `sendMessage`, filter chips, and `Deck | List` toggle).
