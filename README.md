# Morrow

**A cozy Android companion for school days — soft progress, gentle routines, and a little owl by your side.**

Morrow is a personal growth adventure: you show up for goals, habits, and focus; the world quietly grows with you. There is no streak guilt, no lonely owl when you rest, and no rewards for mood or journal text. Effort is celebrated once, on the server, with Warm Ivory evenings, Dream Lavender accents, and a nest you can decorate when you are ready.

> A little better every day — never punished for the days you need rest.

**Morrow is free.** No subscriptions, no premium tiers, no pay-to-win. Soft Terracotta coin rewards come from effort; the shop spends earned coins on cosmetics only.

---

## Table of contents

1. [User experience](#user-experience)
2. [Product principles](#product-principles)
3. [User flows](#user-flows)
4. [App flow / screen map](#app-flow--screen-map)
5. [Game loop & economy](#game-loop--economy)
6. [Tech stack](#tech-stack)
7. [Architecture & design choices](#architecture--design-choices)
8. [Repo structure](#repo-structure)
9. [Local setup](#local-setup)
10. [API & migrations](#api--migrations)
11. [Testing](#testing)
12. [Building an APK](#building-an-apk)
13. [Privacy & safety](#privacy--safety)
14. [Docs index](#docs-index)
15. [Licence](#licence)

---

## User experience

### Who it is for

Students and young adults who want structure without shame — planners, habits, focus sessions, soft goals, and a companion that feels warm rather than demanding. Morrow is **Android-first** (package `com.morrow.app`).

### What a day feels like

1. Open **Home**: greeting, nest + owl, level / XP / coins, today’s next action, tasks, habits snapshot, challenge slot, goal calendar strip, shop teasers, compass.
2. Do something real: tick a **daily goal**, complete a **habit**, or finish a **focus** block.
3. The server awards XP and coins **once** (idempotent). The owl may smile or celebrate; the XP bar animates; rare moments (level-up, all daily goals, achievement, world unlock) get a stronger celebration.
4. Optionally chat with the companion, journal privately, browse the **Shop**, place a decoration on the nest, or open the **compass** to visit unlocked places.
5. Rest. Nothing decays. The owl does not suffer from inactivity.

### Five tabs (locked)

| Tab | Role |
| --- | --- |
| **Home** | Today’s hub: owl nest, progression, summary, shop teaser, shortcuts |
| **Planner** | Subjects, tasks, calendar links, habits, focus, goals, study plan, groups |
| **Wellness** | Mood check-in, journal, breathing — **never** grants XP |
| **Companion** | Nest + chat, memories, voice options |
| **Profile** | Stats, settings, companions, sign-out |

**World** is reached only via the **compass** (not a sixth tab).

### Colour palette (locked)

| Token | Hex | Role |
| --- | --- | --- |
| Warm Ivory | `#F8F5EF` | Dominant background |
| Soft Sand | `#EAE3D8` | Surfaces / cards |
| Dream Lavender | `#B8A6D9` | Primary accent |
| Misty Blue | `#8C9FC5` | Secondary accent |
| Sage | `#A9B99A` | Completion |
| Soft Terracotta | `#D9A77E` | Rewards |
| Deep Charcoal Plum | `#494454` | Text |

Typography: **Fraunces** (brand / headings) + **Nunito** (body). Tokens live in `src/theme/`.

---

## Product principles

- **No guilt, no manipulative streaks.** Soft challenges and calendars exist; they never punish absence.
- **No mood rewards.** Mood and journal stay private and never grant XP or coins.
- **Owl never suffers from inactivity.** Evolution and unlocks come from progress, not from “keeping the pet alive.”
- **Server-authoritative economy.** The client never writes `player_progress.coins` / XP directly.
- **Reward effort once.** RPCs use idempotency keys; duplicates return `duplicate: true` without double pay.
- **AI is not a therapist.** Companion chat is warm and bounded; crisis-adjacent content is redirected safely by the API.
- **Study groups stay light.** Shared tasks show titles / due dates — not private journal content.

---

## User flows

### First launch → onboarding

1. Cold start → auth gate (`app/_layout.tsx`).
2. Sign up / sign in (`app/(auth)/`).
3. If `profiles.onboarding_completed` is false → `(onboarding)`: display name, academic / wellbeing goals, routine preference, notification prefs.
4. `completeOnboarding` writes profile; land on Home tabs.

### Sign up / sign in / password reset

- Email auth is handled through the API.
- Deep link scheme `morrow://` (reset: `morrow://reset-password`).
- Verify-email and forgot-password screens included.

### Create goals / tasks / habits

- **Goals** (`/goals`): daily / weekly / monthly; “Progress +” calls `complete_goal`.
- **Tasks** (`/planner/task-new`): subjects, priority, due presets; offline drafts via Zustand + mutation queue.
- **Habits** (`/habits`): difficulty-tiered rewards via `complete_habit`.

### Complete a day → XP / coins

1. Complete habits / goals / focus through RPCs.
2. `useProgressionFeedback` invalidates Home, progress, calendar, challenges, world unlocks, inventory, companion.
3. `celebrationBus` + `ProgressionHost` show toast / RewardBurst; owl mood updates (happy → celebrating on major milestones).
4. Daily goal calendar (`goal_day_statuses`) paints sage (all), terracotta (partial), sand (none).

### Talk to the owl

- Companion tab → chat (`/companion/chat`).
- Messages go through the FastAPI backend (provider access + safety).
- Optional TTS / STT; owl states: speaking / listening / thinking.
- Approved memories are explicit — not a silent scrape of journals.

### Shop & decorate nest

- Home shop section or `/shop`: purchase via `purchase_shop_item`, equip via `equip_item`.
- Owned accessories can be **placed** on the current location (`home_placements`); long-press to remove.
- Cosmetics reflect on Home and Companion.

### Compass / world unlocks

- Compass button → `/world`.
- Worlds: **Willow Vale** (early) and **Starfall Ridge** (**unlock level 100**).
- Locations unlock by player level; unlocks never revoke.
- Ambient sky motion; travel updates nest environment.

### Wellness / journal

- Check-in, journal list / editor, breathe exercises.
- Drafts persist offline; body never sent to analytics.

### Study plan → approve → tasks

- `/study-plan` drafts via the API; approving creates planner tasks.

### Groups

- Private study groups: invite, shared task titles / due dates (`/groups`).

### Settings / export / delete

- Profile display name / avatar; Reduce motion preference.
- Notifications sync; privacy screen.
- Export and account deletion are privileged API operations.

### Free app — no subscriptions

Morrow is **not** subscription-based. There is no RevenueCat paywall, no “Plus” tier, and no paid XP. Cosmetics use **earned coins** only.

---

## App flow / screen map

```mermaid
flowchart TD
  Start[App launch] --> AuthGate{Signed in?}
  AuthGate -->|No| Auth["(auth) sign-in / sign-up"]
  Auth -->|Session| OnboardCheck
  AuthGate -->|Yes| OnboardCheck{Onboarding done?}
  OnboardCheck -->|No| Onboarding["(onboarding)"]
  Onboarding --> Tabs
  OnboardCheck -->|Yes| Tabs["(tabs)"]

  Tabs --> Home[Home]
  Tabs --> Planner[Planner]
  Tabs --> Wellness[Wellness]
  Tabs --> Companion[Companion]
  Tabs --> Profile[Profile]

  Home --> Compass[/world compass/]
  Home --> Shop[/shop/]
  Home --> Achievements[/achievements/]
  Home --> Goals[/goals/]

  Planner --> Tasks[/planner/task/*/]
  Planner --> Habits[/habits/]
  Planner --> Focus[/focus/]
  Planner --> Study[/study-plan/]
  Planner --> Groups[/groups/]
  Planner --> Challenges[/challenges/]

  Wellness --> Journal[/wellness/journal/]
  Wellness --> CheckIn[/wellness/check-in/]
  Wellness --> Breathe[/wellness/breathe/]

  Companion --> Chat[/companion/chat/]
  Companion --> Memories[/companion/memories/]
  Companion --> Companions[/companions/]

  Profile --> Settings[/settings/]
  Profile --> Events[/events/]
```

### ASCII overview

```
morrow://
├── (auth) ............. sign-in, sign-up, verify, forgot, reset
├── (onboarding) ....... first-run preferences
└── (tabs)
    ├── Home ──────────► world, shop, goals, achievements, shortcuts
    ├── Planner ───────► tasks, subjects, habits, focus, study-plan, groups, challenges
    ├── Wellness ──────► check-in, journal, breathe, history
    ├── Companion ─────► chat, history, memories, companions
    └── Profile ───────► settings, privacy, notifications, events, shop
```

---

## Game loop & economy

Detailed integration notes: [`docs/GAME_LOOP.md`](docs/GAME_LOOP.md).

### Currencies & progression

| Concept | Meaning | Authority |
| --- | --- | --- |
| **XP / level** | Effort score; level from cumulative XP curve | `player_progress` via RPCs |
| **Coins** | Soft currency for shop | Same ledger |
| **Skills** | Domain XP (e.g. focus, balance) | `skills` table |
| **Achievements** | One-time badges + small rewards | `evaluate_achievements` |
| **Inventory** | Owned cosmetics | `inventory` + purchase RPC |
| **World unlocks** | Places / worlds by level | `apply_level_side_effects` |
| **Owl evolution** | Hatchling → explorer → guardian → wise | Driven by level |

### Level curve

`level_from_total_xp`: to advance from level `L`, need `100 + 25*(L-1)` XP (matches `src/features/progress/levels.ts`).

### World gates

- Locations unlock at configured `unlock_level`.
- **Starfall Ridge** world unlocks at **level 100**.
- Unlocks never revoke; inactivity never locks places.

### Reward pipeline (client)

```
RPC success
  → useProgressionFeedback.report
  → invalidateProgressionQueries
  → parseRewardResult (never invent XP)
  → celebrationBus + ProgressionHost
  → Home ProgressBar / owl mood
```

Celebration tiers: **micro** (equip/place/offline) · **interface** (normal XP) · **major** (level-up, achievement, all daily goals, world unlock). Not every tap.

### Duplicate-reward contract

Same idempotency key → `duplicate: true`, no second pay. Covered by `tests/reward-contracts.test.mjs`.

---

## Tech stack

| Layer | Choice |
| --- | --- |
| App | Expo SDK ~58, React Native, TypeScript |
| Routing | Expo Router (`app/`) |
| Styling | NativeWind 4 + theme tokens |
| Data fetching | TanStack Query (offline-first cache persist) |
| Local state | Zustand (drafts, queues, celebration bus, motion pref) |
| Motion | Reanimated 4; reduce-motion respected |
| Backend | FastAPI + Postgres |
| API config | `EXPO_PUBLIC_API_URL` |
| Monetization | **None** — free app; earn-only coin shop (no subscriptions) |
| Notifications | `expo-notifications` |
| Voice | `expo-speech`, `expo-speech-recognition` |

Package manager: **npm** (lockfile present). Prefer `npx expo install <pkg>` for SDK-aligned versions. If peer conflicts appear, `--legacy-peer-deps` is acceptable for installs.

---

## Architecture & design choices

### Why Postgres is the source of truth

Balances, completions, unlocks, and inventory must survive reinstalls and resist tampering. The phone can go offline; it must not become an authoritative mint for coins.

### Why rewards use idempotent API operations

Reward, habit, goal, focus, and purchase operations run in FastAPI transactions against Postgres. Idempotency keys make retries and offline replay safe.

### Why FastAPI owns privileged work

The app calls FastAPI for database-backed and privileged operations. Database credentials and provider secrets belong in the API environment and must never ship in the Expo bundle.

### Why authorization is server-side

JWT authentication identifies the current user, and every FastAPI query scopes reads and writes to that user. Database credentials are never shipped to the app.

### Why feature folders under `src/features`

Domain code (hooks, api, components) lives beside the domain — not inside `app/`. Routes stay thin screens. Shared UI is `src/components/ui`; theme is `src/theme`.

### Why a progression bus

Screens previously invalidated different query keys and invented different toast copy. `src/features/progression/` centralises invalidation, reward parsing, owl mood, and celebration tiers without inventing XP.

### Why offline drafts + mutation queue

Task / journal drafts and habit / goal / task-create queues use AsyncStorage. Focus session IDs persist across kills. On reconnect, `NetSync` flushes the queue and re-invalidates progression queries. **Currency is never authoritative locally.**

### Why Android-only product scope

Orientation, package, notifications, and APK profiles target Android. iOS identifiers exist for Expo completeness but are not the product focus.

### Why world is compass-only

Keeps the five-tab IA calm; exploration is intentional, not another root destination.

---

## Repo structure

```
Morrow/
├── app/                      # Expo Router screens only
│   ├── (auth)/               # Sign-in, sign-up, verify, password reset
│   ├── (onboarding)/         # First-run flow
│   ├── (tabs)/               # Home, Planner, Wellness, Companion, Profile
│   ├── shop/ world/ focus/ goals/ habits/ …
│   └── _layout.tsx           # Fonts, auth gate, providers
├── src/
│   ├── components/ui/        # Button, SoftCard, ProgressBar, RewardBurst, …
│   ├── features/             # Domain modules (see below)
│   ├── lib/                  # API/client utilities, analytics scrubber, storage
│   ├── providers/            # QueryClient + Auth + NetSync + ProgressionHost
│   └── theme/                # colours, fonts, tokens, motion, reduced-motion pref
├── tests/                    # Node security / privacy / reward contracts
├── docs/                     # Product docs and archived historical migrations
├── assets/                   # Icons, splash (Warm Ivory)
├── eas.json                  # development / preview APK, production AAB
├── app.json                  # Expo config, scheme morrow://
├── AGENTS.md                 # Agent conventions for this repo
└── package.json
```

### `src/features/` (selected)

`auth`, `onboarding`, `profile`, `planner`, `habits`, `focus`, `goals`, `progress`, `progression`, `shop`, `companion`, `companions`, `chat`, `wellness`, `world`, `achievements`, `challenges`, `home`, `offline`, `notifications`, `studyPlan`, `groups`, `seasonal`, `voice`, `account`.

---

## Local setup

### Prerequisites

- Node.js **20+**
- npm
- Android emulator **or** device (USB / wireless debugging)
- A reachable FastAPI + Postgres backend
- Python 3.11+ and Docker (for the included local Postgres service)
- Optional: Android SDK + JDK 17 for local Gradle APK builds

### 1. Install

```bash
npm install
# If peer dependency conflicts:
npm install --legacy-peer-deps
```

### 2. Environment

```bash
cp .env.example .env
```

Set:

- `EXPO_PUBLIC_API_URL` — the FastAPI base URL reachable from the device

Examples: an Android emulator commonly reaches the host at `http://10.0.2.2:<port>`; a physical device needs a LAN or HTTPS URL. Use your actual API address—this repository does not provide or require a shared secret in the app environment.

**Never** put database credentials, signing keys, or provider secrets in the app `.env`. No subscription / RevenueCat keys are used.

### 3. Run Postgres, migrate, and start FastAPI

```bash
docker compose up -d db
cd backend
python -m venv .venv
# activate .venv, then:
pip install -r requirements.txt
alembic upgrade head
uvicorn app.main:app --reload
```

Copy `backend/.env.example` to `backend/.env` and replace its development-only values locally. Do not commit the resulting file or production credentials.

### 4. Run Android

```bash
npx expo start --android
# or
npm run android
```

After adding native modules, use a local development build (`npx expo run:android`) rather than Expo Go alone.

### Useful scripts

| Script | Purpose |
| --- | --- |
| `npm start` / `npm run android` | Expo dev server |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run test:security` | Bundle secrets + analytics scrubber + reward contracts |

---

## API & migrations

- Runtime: FastAPI backed by Postgres.
- Mobile endpoint: `EXPO_PUBLIC_API_URL`.
- Local database: `docker compose up -d db`.
- Apply backend migrations before starting a new API version: `alembic upgrade head`.
- Start development API: `uvicorn app.main:app --reload`.
- Historical SQL is archived under `docs/archive/postgres-migrations/`; runtime schema changes use Alembic.

### Deploy the API on Render

The repository includes `render.yaml` and `backend/Dockerfile`. Create a Render Blueprint from this repository, then set `DATABASE_URL` to the Neon connection string and `OPENAI_API_KEY` in Render. `JWT_SECRET` is generated by the Blueprint. The container applies Alembic migrations before starting FastAPI.

After Render reports `/health` healthy, set the GitHub Actions repository variable `EXPO_PUBLIC_API_URL` to the Render HTTPS service URL (for example, `https://morrow-api.onrender.com`). Re-run **Android APK** so Expo embeds that URL in the APK. If the variable is missing, CI uses the intentionally non-working `https://api.example.invalid` placeholder rather than localhost.

---

## Testing

```bash
npm run typecheck
npm run test:security
```

| Suite | What it guards |
| --- | --- |
| `tests/bundle-secrets.test.mjs` | No service-role / OpenAI secrets in app sources |
| `tests/analytics-privacy.test.mjs` | Scrubber strips journal/mood/message keys |
| `tests/reward-contracts.test.mjs` | Insufficient-funds / duplicate response shapes |

Manual device checklist: [`docs/DEVICE_PASS.md`](docs/DEVICE_PASS.md) (restart, airplane mode, keyboard, small phone, per-screen calm states). Automated stand-ins: typecheck, security tests, `npx expo export --platform android`.

---

## Building an APK

**Preferred: GitHub Actions + Gradle (not Expo EAS cloud builds).**

Workflow: [`.github/workflows/android-apk.yml`](.github/workflows/android-apk.yml)

- Triggers: `workflow_dispatch` and pushes to `main` / `development`
- Steps: Node 20 → JDK 17 → Android SDK → `npm ci` → `npx expo prebuild --platform android` → Gradle `assembleDebug`
- Uploads artifact **`morrow-android-apk`** (file `morrow-android.apk`)
- CI uses an ephemeral test keystore — **for sideload / QA only, not Play Store**

### Download from Actions

1. Open [Actions](https://github.com/Hassan-jamshaid-dev/Morrow/actions) → workflow **Android APK**
2. Open the latest successful run
3. Artifacts → download **morrow-android-apk**
4. Unzip and install `morrow-android.apk` (allow unknown sources)

Manual trigger:

```bash
gh workflow run android-apk.yml --ref development
gh run watch
```

Set repository variable `EXPO_PUBLIC_API_URL` to the deployed API base URL. A repository secret with the same name is also accepted as a fallback. It is configuration, not a secret; do not add database or provider credentials to the APK build.

### Local Gradle

Requires Android SDK / JDK. `android/` is gitignored (Continuous Native Generation):

```bash
npx expo prebuild --platform android
cd android
.\gradlew.bat assembleRelease   # Windows
# ./gradlew assembleRelease     # macOS/Linux
```

APK path: `android/app/build/outputs/apk/release/*.apk`

### Expo export (JS bundle sanity, not an installable APK)

```bash
npx expo export --platform android
```

Useful for type/bundle checks; does **not** produce a sideloadable APK.

---

## Privacy & safety

- **Companion AI is not a therapist.** Copy and API safety steer away from clinical claims; crisis-adjacent prompts get careful redirects.
- **Journal and mood are private** to the user’s account (RLS). They do **not** grant XP/coins and are scrubbed from analytics payloads.
- **Analytics** (`src/lib/analytics.ts`) drops sensitive keys and long strings; currently logs in `__DEV__` only as a provider hook point.
- **Study groups** share task metadata, not journal bodies.
- **Secrets:** database and provider credentials stay in the FastAPI environment; only the public API base URL belongs in the app.

---

## Docs index

| Doc | Topic |
| --- | --- |
| [`docs/GAME_LOOP.md`](docs/GAME_LOOP.md) | Progression pipeline, celebration tiers |
| [`docs/UI_MOTION.md`](docs/UI_MOTION.md) | Motion tokens, reduced motion, owl states |
| [`docs/DEVICE_PASS.md`](docs/DEVICE_PASS.md) | Manual Android QA checklist |
| [`AGENTS.md`](AGENTS.md) | Conventions for coding agents (Expo SDK docs, Router, CI) |

---

## Licence

This repository currently includes the Expo template MIT licence text in `LICENSE`. Product branding and Morrow-specific assets should be treated according to your project ownership when you publish.

---

## Free forever product stance

- **No subscriptions, no IAP paywalls, no pay-to-win.**
- Shop cosmetics cost **earned coins** from habits, focus, and goals (server ledger).
- Companion AI is not gated behind payment; any rate limits belong server-side only.
- XP and levels cannot be bought.

---

*Morrow — Warm Ivory days, Dream Lavender nights, Soft Terracotta rewards for real effort.*
