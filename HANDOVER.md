# HANDOVER — E-TERGOV LAB / E-Poligon

> Handover document for continuing development in a new Claude session/account.
> Written 2026-12-03. Project root on the owner's PC: `C:\Users\Aziz\Desktop\hakaton-2`.
> **Read `Project_Rules.md` first — the owner requires those rules to be followed.**

---

## 0. TL;DR for the next session

- **What it is:** an educational web app (hackathon project for HMQA — the Law Enforcement Academy of Uzbekistan) that lets cadets practise being an **investigator**: from a 102 emergency call to court. UI language: **Uzbek (Latin script)**. The owner talks in Russian (sometimes English).
- **Brand names in use:** "E-Poligon" (UI, logo, PWA), "E-Tergov Lab" (README, older docs), "E-TERGOV LAB" (Project_Rules). Do not rename anything without asking.
- **Stack:** React 19 + TypeScript + Vite 8 + Tailwind CSS v4 + `motion` 12 + lucide-react. Optional Express/Netlify Functions AI backend (Gemini/Anthropic) with a local fallback.
- **Main thing built in the recent sessions:** the **"Ish yo‘li" (case route)** — an 8-stage cadet route for a JK 164 (Bosqinchilik / robbery-assault) case. **Stages 1–3 are playable; 4–8 are "Tez orada" (coming soon).**
- **Latest task finished:** WebImages4Claude skill installed + first image candidates found (waiting for owner's choice). Before that: Stage 2 overhaul (static/dynamic inspection, floor plan, debrief).
- **GitHub:** the owner now pushes **manually**. **Do NOT push to GitHub** unless explicitly asked. Many recent changes are **not pushed yet** (see §7).
- **Dev server:** `JONLI-REJIM.bat` → `npx vite --port 5173` → http://localhost:5173 (live reload).

---

## 1. Technologies, frameworks, dependencies

| Area | What | Notes |
|---|---|---|
| UI | React 19, TypeScript (tsc 7) | Function components + hooks only |
| Build | Vite 8 (rolldown), `@vitejs/plugin-react` | `npm run build` = `vite build` (no tsc in build) |
| CSS | Tailwind CSS v4 via `@tailwindcss/vite` | Tokens in `src/index.css` with `@theme inline`; custom variants `light:` / `dark:` |
| Animation | `motion` 12 (`motion/react`) | `MotionConfig reducedMotion="user"` wraps the app |
| Icons | `lucide-react` 0.546 | Icons are `aria-hidden` by default |
| 3D | `three` 0.187 | Only in the legacy 3D room (`ThreeDSceneViewer`), lazy-loaded |
| Charts | `recharts` | Used by the instructor analytics view |
| PWA | `vite-plugin-pwa` (autoUpdate, workbox) | Dev SW errors in console during `vite` dev are harmless |
| Server (optional) | Express (`server.ts`) + Netlify Function `netlify/functions/api.mts` sharing `server/ai-core.ts` | AI endpoints: `/api/interrogate`, `/api/court/challenge`, `/api/court/verdict`, `/api/ai-expert-analysis`, `/api/practice/review`, `/api/ai/engines`, `/api/tts`. No key → 503 → the client uses a local fallback engine |
| AI SDKs | `@google/genai`, `@anthropic-ai/sdk` | Keys from `.env` (`GEMINI_API_KEY`, `ANTHROPIC_API_KEY`) — never commit `.env` |
| Hosting | Netlify (`netlify.toml`: build `npm run build`, publish `dist`, Node 20, SPA redirect, `/api/*` → function) | Netlify deploys on every push to GitHub `main` (repo `tony-stark-uz/hakaton`) |

`package.json` scripts: `dev` (tsx server.ts — Express + Vite middleware, port 3000), `build`, `preview`, `lint` (= `tsc --noEmit`), `test:smoke`.
**The owner actually uses `JONLI-REJIM.bat` (plain Vite on 5173) for development.**

Known pre-existing `tsc` errors: 4 errors, all in `src/components/prototype/dashboard/DashboardPrototype.tsx` (dead prototype code; missing modules). Everything else type-checks. Build passes.

---

## 2. Architecture

```
index.html → src/main.tsx → src/App.tsx
  App.tsx
   ├─ useCurrentUser()  (src/auth/authStore.ts, localStorage)
   ├─ not logged in → <AuthScreen/>            (login / register / demo)
   └─ logged in → <Layout> (icon rail, header, search, theme, avatar menu)
        └─ <Suspense> view switch by state.activeView:
             dashboard        → DashboardView (eager)
             route            → RouteView (lazy)  ← NEW cadet route "Ish yo‘li"
             profile          → ProfileView (lazy)
             practice         → PracticeView (lazy) "Virtual amaliyot" (16 procedural documents)
             investigation    → InvestigationWorkspace (lazy) "Tergov ishi" — LEGACY 6-step cyber-fraud simulation
             crime_scene_3d   → ThreeDSceneViewer (lazy, three.js) — old 3D room, reachable via search only
             leaderboard      → LeaderboardView (lazy)
             presentation     → PresentationTabletView (lazy)
             analytics        → InstructorAnalyticsView (lazy)
```

- **Global simulation state:** `SimulationState` (`src/types/simulation.ts`) lives in `App.tsx`, persisted to `localStorage['e_poligon_sim_state_v2']`. It serves the legacy investigation and the dashboard/leaderboard. `studentName`/`studentGroup` are **derived at render** from the logged-in user (`view` object in App), not synced through effects.
- **Route state ("Ish yo‘li")** is separate: `useRouteStore()` in `src/components/route/routeStore.ts`, persisted to `localStorage['epoligon-route-164-v1']`. **Each component calling `useRouteStore()` gets its own React state instance** (Dashboard, RouteView, ProfileView). That's OK today because they are never mounted at the same time, but see Known issues.
- **URL sync:** `?view=<NavView>` reflects the current view (pushState; back button works). `?view=investigation&step=N` is supported. `window.__epoligonNavigate(view, step?)` exists for the presentation iframe and testing.
- **Theme:** `localStorage['epoligon-theme']` = `light` (default) | `dark`; Layout sets `document.documentElement.dataset.theme` and the `<meta name="theme-color">`. In dark mode each view has its own theme via `VIEW_THEME` in `Layout.tsx` (practice stays light).
- **Overlays** (modals, toasts, stage transitions) are rendered with `createPortal(…, document.body)` because the animated stage wrapper uses CSS `filter`, which turns `position: fixed` into "fixed relative to the wrapper".

### localStorage keys (complete list)
| Key | Owner | Content |
|---|---|---|
| `epoligon-auth-v1` | `src/auth/authStore.ts` | `{ users: StudentProfile[], sessionId }` |
| `e_poligon_sim_state_v2` | `App.tsx` | Legacy `SimulationState` |
| `e_poligon_amaliyot_v1` | practice store | Virtual amaliyot progress |
| `epoligon-route-164-v1` | `routeStore.ts` | Route state (all stages) |
| `epoligon-theme` | `Layout.tsx` | `light` / `dark` |
| `epoligon-sfx-muted` | `route/sfx.ts` | `'1'` muted (cached in memory) |

---

## 3. Features and how they work

### 3.1 Authentication (client-only demo auth) — `src/auth/authStore.ts`, `src/components/auth/AuthScreen.tsx`
- Accounts stored **only in the browser** (localStorage). Passwords hashed with SHA-256 (`crypto.subtle`, salt prefix `epoligon:`; weak fallback when `crypto.subtle` is unavailable). **Not real security** — demo only.
- `useCurrentUser()` uses `useSyncExternalStore` (also listens to `storage` events).
- **Login:** email + password, show/hide toggle, "Parolni unutdingizmi?" info text, shake animation on error (via `useAnimationControls`, the form is not remounted so focus is kept), focus moves to the first wrong field.
- **Register (2 steps):** (1) Familiya, Ism, Otasining ismi, Guruh, Kurs (1–5), Fakultet; (2) Email, password with strength meter (`passwordScore` 0–4), confirm, agree checkbox. Inline errors, focus on the first error.
- **Demo login:** "Demo-hisob bilan kirish" → creates or logs in `demo@hmqa.uz` / `demo2026` (Qodirov Temur Baxtiyorovich, HMQA-302, 3-kurs). In an iframe (presentation) the app auto-logs in as demo.
- Left brand panel (desktop): logo, headline, 3 features, animated grid/glows.

### 3.2 Profile & settings — `src/components/auth/ProfileView.tsx`, `UserAvatar.tsx`
- Opened from the header avatar menu ("Profil sozlamalari" / "Chiqish") or the mobile drawer; view id `profile`.
- Hero card: avatar (photo upload → square crop to 192px JPEG data URL, or initials with 6 gradient colors), name, group, course, faculty, join date (Uzbek month names written by hand because `Intl` lacks `uz` in the owner's browser), route stats (score, stages, errors).
- Editable: personal data, phone, contact email (login never changes), bio (240 chars), group/course/faculty.
- A floating "Saqlanmagan o‘zgarishlar bor" bar appears when there are unsaved changes. **"Profilni saqlash" saves → closes settings → goes to the dashboard → shows the green "Profil saqlandi" toast** (owner's explicit requirement). ✕ button closes without saving. `beforeunload` warns about unsaved changes.
- Security: change password. Settings: theme (dispatches `epoligon-set-theme` event to Layout), sound effects switch.
- Account: log out, reset results (confirm modal; clears simulation, practice and route storage), delete account (confirm).

### 3.3 Layout — `src/components/Layout.tsx`
- 88px icon rail (desktop): Bosh sahifa, Ish yo‘li, Virtual amaliyot, Tergov ishi, Reyting. Items are real `<a href="?view=…">` links (Ctrl/Cmd-click opens a new tab).
- Sticky header: current section title, functional search (sections + `SEARCH_EXTRA`, e.g. "3D xona (eski)", "Profil sozlamalari"), Sun/Moon theme toggle, user name + avatar dropdown.
- Mobile drawer, "Qayta boshlash" reset modal, skip link "Asosiy kontentga o‘tish", `<main id="main-content">`.

### 3.4 Dashboard — `src/components/DashboardView.tsx`
- Greeting, blue gradient hero (score = 100 − penalties, 3 mini stats, Start/Continue → route), 8-stage list ("Ish bosqichlari", ready = 1–3), scene card with photo and pulsing pin, big-number cards (errors, evidence found / total), "Ball dinamikasi" smooth SVG chart.

### 3.5 Case route "Ish yo‘li" — `src/components/route/*` (the core of recent work)
**`RouteView.tsx`**
- If no case is chosen (`route.caseId === null`) → **`CasePicker`**.
- Header: case line, stage title, `AnimatedScore` (number animates; red floating "−N" on penalty), mute toggle, "102 dan +N daq" timer, "Boshqa jinoyat / boshidan" (confirm → reset → back to the picker).
- 8-step stepper (`ROUTE_STAGES`, exported): 1 102 xabari, 2 Voqea joyi, 3 Dalillar, 4 Ish qo‘zg‘atish, 5 So‘roq, 6 Ayblov, 7 Sud, 8 Natija. `READY = [1,2,3]`.
- Stage content wrapped in `AnimatePresence` + `motion.div key={stage}` (fade/blur/slide).
- `StageTransition` full-screen intro on stage increase (stage 1 note: case article; stage 2: car driving to "Voqea joyi").
- `ViolationToaster` shows live (non-silent) violations bottom-right with shake, red glow, sound, auto-dismiss 5.2s.
- `StageErrors` animated list of the current stage's violations (stage 2 shows its own in the right panel).
- **Scoring:** `score = max(0, 100 − Σ violation.cost)`. `addViolation` de-duplicates by `id`. `silent: true` violations don't toast (used for batch summaries).

**`CasePicker.tsx`** — heading **"Qaysi jinoyatni ko‘rib chiqasiz?"** (owner asked for Cyrillic "Қайси жиноятни кўриб чиқасиз?"; it was written in Latin for consistency — confirm with the owner). Featured available case **JK 164 Bosqinchilik** ("Ko‘rib chiqishni boshlash"). Locked cards: JK 169 O‘g‘rilik, JK 166 Talonchilik, JK 168 Firibgarlik (kiber) — "Tez orada"; JK 266 YTH, JK 97 Qasddan odam o‘ldirish — "Ishlab chiqilmoqda". Clicking a locked card shakes it with a hint. **Locked-card plots are placeholders.**

**Stage 1 — `Stage1Call.tsx` + `stage1Data.ts` + `IncomingCall.tsx`**
- Fresh start → full-screen **incoming 102 call** (red/blue siren lights, pulsing rings, siren then phone ring via WebAudio, "Qabul qilish"). After accepting, the transcript (`CALL_TRANSCRIPT`) appears **message by message** with a typing indicator, blip sound, live call timer and "To‘liq ko‘rsatish". Doesn't replay after a reload mid-case.
- Blocks: (1) call + "Xabarni ro‘yxatga olish", (2) first-actions order (`FIRST_ACTIONS`: tezyordam, patrul, qidiruv, guruh) — **click again to remove** (later items shift up); immediate violations `s1-life` (first ≠ ambulance, −10) and `s1-cordon` (group before patrol, −5); (3) team (`TEAM`, toggle), (4) kit (`KIT`, toggle). Icons via `ChoiceIcon`.
- "Voqea joyiga chiqish" is disabled until everything is chosen (`missingSteps`). On click: silent violations `s1-reg`, `s1-team-*`, `s1-extra-*`, `s1-kitm-*`, `s1-kitx-*`; **debrief modal "1-bosqich yakuni"** (green successes, red errors, score count-down) → "Voqea joyiga jo‘nash" sets `departedAt`, `minutes = 2+6+14+mistakes*3`, `goStage(2)`.
- **Pending owner decision:** a penalty stays even if the student later undoes the wrong order.

**Stage 2 — `Stage2Scene.tsx` + `stage2Data.ts` + `ScenePlan.tsx` + `Stage2Debrief.tsx`** (overhauled in the latest dev task)
- 4 photo zones (`SCENE_ZONES`: oshxona, yotoqxona, mehmonxona, yordamchi) with photos in `public/scene/razboy/*.jpg`. 10 real evidence items + 4 distractors; coordinates are **percent of the image**. `uvOnly` items are visible only with the UV lamp. Each real item has `pkg` (correct packaging), `pkgWhy` and `matters` (why it matters in court).
- The kit from stage 1 gates tools: UV lamp (`uv`), video REC (`video`), scale photo (`belgilar`), packaging options (`qadoq` or only `polietilen`), gloves (`himoya`).
- Viewer: zoom (wheel/buttons), pan (drag), click-to-search, ping, numbered amber markers dropping in with a spring, success sound.
- **Inspection phases:** "Statik bosqich" (take an overview photo of each room — pulsing "Umumiy surat (obzor)" button, flash + shutter sound) → "Dinamik bosqich". Seizing evidence in a room **before its overview photo** → violation `s2-static-<zone>` (−5).
- Other violations: `s2-cordon` (search before cordon), `s2-gloves`, `s2-rec` (no video, JPK 91 part 4), `s2-dis-*` (distractor seized), `s2-pkg-*` (wrong packaging), `s2-photo-*` (sealed without photo). Cost 5 each.
- Right panel: checklist (cordon, video, static photos n/4, rooms visited, found n/10, photographed+sealed n/10, plan placement), selected evidence card (photo, packaging choice — click again to clear, seal), seized list, violations, "Bayonnomani tuzish" + reset.
- **Floor plan (`ScenePlan`)**: SVG plan of 4 rooms with entrance. Select an item, click the plan to place it; wrong room → red marker + hint (no penalty); auto-selects the next unplaced item; click again to deselect. **Protocol is blocked until every seized item is placed in the correct room.**
- **Debrief (`Stage2Debrief`, portal modal)**: found x/10, correctly packed, penalties; each missed item with its `matters` text; "Topilmaganlarni suratda ko‘rsatish" draws red dashed pulsing circles on the photo + red counters on room tabs. Missed evidence does **not** cost points (only shown).
- Protocol draft (light "paper" section): mentions static photos, seized items, packaging, the attached plan.
- State: `route.s2 = { visited, cordon, recAt, seized: SeizedItem[] (id, zoneId, no, photographed, pkg?, sealed, plan?), overview: string[] }`.

**Stage 3 — `Stage3Experts.tsx` + `stage3Data.ts`**
- "Ekspertiza tayinlash haqida qaror" toggle, expertise chips per sealed object (`EXPERTISES` with days: daktilo, biologik, trasologik, sovuqqurol, kompyuter, sudtibbiy, xatshunoslik) + the victim (`VICTIM_ID 'jabrlanuvchi'`).
- Send → silent violations `s3-decision`, `s3-miss-*`, `s3-extra-*`, `s3-dis-*`; results reveal: badly packed biological samples come back spoiled, missing photo → warning, no video → banner. Suspect identified by fingerprint: **Karimov Sardor Baxtiyorovich, 1998**.
- After stage 3 → "4-bosqich … Tez orada".

**Effects & sound — `RouteFx.tsx`, `sfx.ts`**: `ViolationToaster`, `AnimatedScore`, `StageTransition`, `StageErrors`; WebAudio synth: `playError`, `playSuccess`, `playWhoosh`, `startIncomingCall` (siren + ring, returns stop), `playPickup`, `playBlip`, `playShutter`; mute cached in memory + localStorage.

### 3.6 Legacy modules (still working, keep them)
- **Tergov ishi** (`InvestigationWorkspace.tsx` + `components/steps/Step1..6`): a 6-step cyber-fraud case (`data/caseData.ts`: bank transactions, Telegram messages, telecom billing, agency requests, JPK audit, AI interrogation with "svetofor" + ethics dilemma, prosecutor review, virtual court with AI challenge/verdict). The prosecutor role was removed as a playable role; the prosecutor and court are AI/system checks.
- **Virtual amaliyot** (`components/practice/*`, `data/practiceData.ts`, `utils/practiceEngine.ts`): 16 procedural documents to fill in, AI/local review. Light theme.
- **3D xona** (`ThreeDSceneViewer.tsx`, `scene/*`, `public/models`): old three.js room; replaced in the route by real photos but kept, reachable via search.
- **Reyting** (`LeaderboardView`, `CadetDuelModal`), **Analytics** (`InstructorAnalyticsView`), **Presentation** (`PresentationTabletView`, `public/taqdimot/*`, `docs/taqdimot-ssenariy.md`).
- `src/components/prototype/*` — **dead prototype code** (dashboard variants, scene prototype), not imported by the app; it causes the 4 tsc errors. The owner was asked whether to delete it — no answer yet. **Don't delete without consent.**

---

## 4. Incomplete features, bugs, known issues

| # | Issue | Severity | Notes |
|---|---|---|---|
| 1 | **Stage 2 photos are real crime-scene photos taken from the internet** (`public/scene/razboy/*.jpg`) | High (copyright + ethics) | Recommend staged photos taken by the team. Replacing requires re-mapping evidence `x`/`y` in `stage2Data.ts`. Don't replace without consent |
| 2 | Route stages 4–8 not implemented | High | Stepper shows lock + "Tez orada" |
| 3 | Legal references (JPK/JK articles, inspection order, "statik/dinamik" wording) not verified by a lawyer | High for real use | Case data is fictional |
| 4 | Auth is browser-only (localStorage), per device, not secure | Medium | Fine for demo; real use needs a backend |
| 5 | `useRouteStore()` creates independent state per component | Medium | Safe now (never mounted together); convert to a shared `useSyncExternalStore` store before adding a view that shows route data alongside RouteView |
| 6 | 4 pre-existing tsc errors in `src/components/prototype/*` | Low | Dead code |
| 7 | PWA manifest in `vite.config.ts` still uses old colors `#E4E8E6` | Low | index.html/Layout already use `#F5F7FA` / `#090E18` |
| 8 | PWA precache ≈16 MB: large JPGs in `src/assets/images` (~0.7–0.9 MB each) | Medium (perf) | Convert to WebP / resize (image-optimization skill) — ask first |
| 9 | CasePicker locked-case plots/dates are placeholders | Low | Owner may edit |
| 10 | Heading Latin vs Cyrillic ("Қайси жиноятни кўриб чиқасиз?") | Low | Confirm with owner |
| 11 | Stage-1 penalty persists after undoing the order | Decision pending | Ask owner |
| 12 | "Click again to deselect" applied only inside Ish yo‘li | Low | Owner may want it in practice/investigation too |
| 13 | Sounds may be blocked by browser autoplay policy right after a reload | Low | Overlay still works silently |
| 14 | RU/EN language switch requested early, scope question unanswered | Deferred | No i18n layer exists |
| 15 | Web interface/React best-practice fixes were applied only to new code (auth, profile, route, layout) | Low | Legacy views only got lazy loading |
| 16 | Dev console: `dev-sw.js` service-worker registration errors in `vite` dev | Harmless | |
| 17 | WebImages4Claude: free image APIs (Openverse/Wikimedia) are blocked from the cloud sandbox network | Tooling | Workaround: run the API calls/fetches inside the built-in browser on the owner's PC |

---

## 5. Design system, UI/UX rules, conventions

**Design system: "Virtual Investigator — Hybrid Premium Intelligence"** (tokens in `src/index.css`)
- Dark: bg `#090E18`, sidebar `#151F30`, surface `#1E2C40`, surface-2 `#253650`, primary `#2563EB`, accent (cyan) `#00C2FF`, accent-2 (violet) `#7C3AED`, success `#10B981`, warning `#F59E0B`, danger `#F43F5E`, fg `#F1F5F9`, muted `#94A3B8`.
- Light: bg `#F5F7FA`, surface `#FFFFFF`, surface-2 `#F1F5F9`, border `#E2E8F0`, primary `#1D4ED8`, accent `#0891B2`, accent-2 `#7C3AED`, success `#059669`, warning `#D97706`, danger `#DC2626`, fg `#1E293B`, muted `#64748B`.
- Use token classes: `bg-ds-bg`, `bg-ds-surface`, `bg-ds-surface-2`, `text-ds-fg`, `text-ds-muted`, `border-ds-border`, `border-ds-border-strong`, `bg-ds-primary`, `hover:bg-ds-primary-hover`, `text-ds-accent`, `text-ds-link`, `ds-success|warning|danger|accent-2`, `bg-ds-sidebar`. Tints always with alpha (`bg-ds-danger/10`, `/20`).
- Always-dark panels: put `data-theme="dark"` on them. Paper/protocol sheets: `data-theme="light"`. `light:` variant for light-mode-only overrides.
- Layout style ("Weather dashboard" template chosen by the owner from magnific.com): big rounded cards `rounded-[28px]`, soft surfaces, icon rail, large numbers, gradient hero (`from-ds-primary … to-ds-accent`).
- Logo: `EPoligonLogo` — animated blue/cyan SVG (orbit, sheen, spark); respects reduced motion. Assets: `public/icon.svg`, PWA PNGs, `src/assets/images/epoligon_logo.svg`.
- Fonts: Plus Jakarta Sans (UI), IBM Plex Mono (codes, numbers), Playfair Display (editorial).
- Choice tiles: `ChoiceIcon` (lucide icon in a tinted tile; active = gradient + glow). Every choice should have a meaningful icon.
- **Interaction rules (owner's requests):**
  - Clicking a selected option again deselects it, wherever that makes sense.
  - Errors must be shown in an "effective" way: live toast + debrief at the end of a stage.
  - Stage changes get an animated transition.
  - After saving the profile → return to the dashboard.
  - No clutter: the owner asked to remove unnecessary buttons ("Qisqa taqdimot", multiplayer card, prosecutor role were removed).
- **Animation:** `motion` for enter/exit, springs for markers, `AnimatePresence` for lists/modals. Animate transform/opacity; never `transition-all` (list properties explicitly). Overlays via portal. Respect reduced motion (global CSS + `MotionConfig`). Known gotcha: the `ds-rise` CSS entrance animation (fill-mode both) overrides opacity classes on the same element.
- **Accessibility/forms (web-design-guidelines skill):** visible `:focus-visible` ring (global), `aria-label` on icon buttons, `aria-live` on toasts/errors, `name` + `autocomplete` on inputs, `spellCheck={false}` on email/codes, placeholders end with `…`, focus the first invalid field, specific button labels, confirmation for destructive actions, `overscroll-contain` in modals.
- **Copy:** UI text in Uzbek Latin with the typographic apostrophe `‘` (U+2018) as in `o‘`, `g‘`, `ko‘rib`. Legal refs as "JPK 135–141", "JK 164-modda". Code comments are mostly in Uzbek.
- **Performance (vercel-react-best-practices skill):** heavy views are `React.lazy` in `App.tsx` (initial JS 2,055 KB → 575 KB); derive state in render instead of syncing with effects; reset component state with `key` instead of effects; cache storage reads.

---

## 6. Project files and their purpose

### Root
| File | Purpose |
|---|---|
| `Project_Rules.md` | **Owner's working rules for Claude — follow them** (plan first, minimal changes, verify, short report) |
| `HANDOVER.md` | This document |
| `index.html` | HTML entry, meta, fonts, theme-color |
| `package.json`, `package-lock.json`, `bun.lock` | Dependencies/scripts (npm is used) |
| `vite.config.ts` | React, Tailwind, PWA plugin, copy of `src/assets` into dist |
| `tsconfig.json` | TS config |
| `netlify.toml`, `netlify/functions/api.mts` | Netlify build + AI API function |
| `server.ts`, `server/ai-core.ts` | Optional Express server + shared AI handlers (Gemini/Anthropic, fallbacks) |
| `.env.example` | Env vars (GEMINI_API_KEY, ANTHROPIC_API_KEY, APP_URL) |
| `JONLI-REJIM.bat` | Starts the Vite dev server on http://localhost:5173 (live reload) |
| `ISHGA-TUSHIRISH.bat` | Older launcher (production-like run) |
| `GITHUBGA-YUBORISH.bat` | Commits (`.commit-msg.txt` if present) and pushes to `origin main`; Netlify then deploys. **The owner runs it manually now** |
| `.gitignore` | Ignores `dev-dist/`, `Claude outputs/`, `.commit-msg.txt`, etc. |
| `README.md` | Original project readme (offline run, GitHub, Netlify) |
| `AGENT_BRIDGE.md`, `.kiro/` | Notes/specs from earlier AI tooling |
| `metadata.json`, `LICENSE` | AI Studio metadata, license |
| `docs/` | `taqdimot-ssenariy.md` (presentation script), `superpowers/specs/2026-12-01-bosh-sahifa-design.md` (dashboard design spec) |
| `scripts/` | `smoke-test.ts`, `generate-xona-glb.ts` (3D room generator) |
| `.agents/skills/` | Installed Claude skills: brainstorming, writing-plans, executing-plans, subagent-driven-development, prototype, **vercel-react-best-practices**, **web-design-guidelines**, **WebImages4Claude** (image-search, icon-picker, icon-colors, image-optimization, bulk-image-upgrade, site-imagery-planner) + license files. Writing into `.claude/` was blocked, so skills live in `.agents/skills` |
| `dist/`, `dev-dist/`, `node_modules/`, `Claude outputs/` | Generated / not to be edited |

### `public/`
`icon.svg`, `apple-touch-icon.png`, `pwa-*.png` (logo), `_redirects`, `scene/razboy/{oshxona,yotoqxona,mehmonxona,yordamchi}.jpg` (stage 2 photos — see issue #1), `models/` (3D), `assets/`, `taqdimot/` (presentation, not cached by the SW).

### `src/`
| Path | Purpose |
|---|---|
| `main.tsx` | React root |
| `App.tsx` | Global state, auth gate, lazy views, URL sync, toasts, AI handlers for the legacy case |
| `index.css` | Design tokens, variants, global a11y rules, animations (logo, ds-rise, uv scan), reduced-motion |
| `types/simulation.ts` | `NavView` (incl. `route`, `profile`) and legacy simulation types |
| `auth/authStore.ts` | Accounts, session, hashing, profile updates, avatar resize, demo login |
| `components/auth/AuthScreen.tsx` | Login/registration page |
| `components/auth/ProfileView.tsx` | Profile settings |
| `components/auth/UserAvatar.tsx` | Avatar (photo or initials) |
| `components/Layout.tsx` | Shell: rail, header, search, theme, avatar menu, mobile drawer, reset modal |
| `components/DashboardView.tsx` | Home dashboard |
| `components/EPoligonLogo.tsx` | Animated logo |
| `components/route/RouteView.tsx` | Route container, stepper, score, transitions |
| `components/route/routeStore.ts` | Route state/types/persistence |
| `components/route/CasePicker.tsx` | Case selection screen |
| `components/route/Stage1Call.tsx`, `stage1Data.ts`, `IncomingCall.tsx` | Stage 1 |
| `components/route/Stage2Scene.tsx`, `stage2Data.ts`, `ScenePlan.tsx`, `Stage2Debrief.tsx` | Stage 2 |
| `components/route/Stage3Experts.tsx`, `stage3Data.ts` | Stage 3 |
| `components/route/RouteFx.tsx`, `sfx.ts`, `ChoiceIcon.tsx` | Effects, sounds, choice icon tile |
| `components/InvestigationWorkspace.tsx`, `components/steps/Step1Dispatch…Step6VirtualCourt.tsx` | Legacy 6-step investigation |
| `components/practice/*` | Virtual amaliyot (documents) |
| `components/ThreeDSceneViewer.tsx`, `scene/*` | Legacy 3D room |
| `components/LeaderboardView.tsx`, `CadetDuelModal.tsx` | Rating/duel |
| `components/InstructorAnalyticsView.tsx`, `PresentationTabletView.tsx` | Instructor analytics, presentation tablet |
| `components/AIExpertAssistantModal.tsx`, `CrimeSceneMap.tsx`, `CyberTraceGraph.tsx`, `DigitalCustodyPassport.tsx`, `OfficialDocumentModal.tsx`, `PrintableProtocolCertificate.tsx`, `SuspectBiometricScanner.tsx`, `PWAInstallButton.tsx` | Helpers used by the legacy views |
| `components/prototype/*` | Dead prototypes (see #6) |
| `data/caseData.ts`, `data/practiceData.ts` | Legacy case data, practice documents |
| `utils/scoring.ts`, `utils/practiceEngine.ts`, `utils/audioEffects.ts` | Legacy scoring, local AI fallback, audio |
| `hooks/usePWAInstall.ts` | PWA install hook |
| `assets/visuals.ts`, `assets/images/*` | Legacy illustrative images + logo |

---

## 7. Current development state

- **Last commit pushed to GitHub:** `eba3a69` ("Jonli animatsiyalar…", it actually contained the CasePicker; parent `a276bb2` contained the animations).
- **Done locally on the PC but NOT pushed** (the owner will push manually):
  1. Incoming 102 call overlay + live transcript (`IncomingCall.tsx`, `Stage1Call.tsx`, `sfx.ts`).
  2. Click-again-to-deselect (stage 1 order, stage 2 packaging and markers).
  3. Wording change on CasePicker/RouteView ("Qaysi jinoyatni ko‘rib chiqasiz?" etc.).
  4. Login/registration, profile & settings, avatar menu (`src/auth/*`, `src/components/auth/*`, `Layout.tsx`, `App.tsx`, `types/simulation.ts`).
  5. Profile save → dashboard + toast.
  6. Skills installed (`.agents/skills/vercel-react-best-practices`, `web-design-guidelines`, WebImages4Claude skills) and best-practice fixes (lazy loading, URL sync, derived state, a11y/forms, global CSS rules in `index.css`).
  7. Stage 2 overhaul (static/dynamic, floor plan, debrief, `matters` data, `overview` + `plan` state).
  8. `Project_Rules.md`, `HANDOVER.md`.
- **Verified:** `tsc` (only the 4 prototype errors) and `vite build` pass; browser-tested: auth flows, profile save/back button, all views lazy-load, stage 1 call, stage 2 static violation, plan validation, debrief, missed-evidence overlay.
- Test data was cleaned from the owner's browser (auth/route storage removed), so the app opens on the login page.

---

## 8. Latest task (exactly where we stopped)

**Task:** install and start using the **WebImages4Claude** skill (https://github.com/Eagle-digital-designs/WebImages4Claude) to pick legal images for E-TERGOV LAB.

**Done:**
- Repo reviewed: MIT, v0.3.0, 6 Markdown-only skills, **no executable code**; the README's "PostToolUse hook" is not in the package. `.plugin` file matches the source.
- Installed into `.agents/skills/` (13 files, verified). The `.plugin` file was sent to the owner for installing into the Claude desktop app (drag & drop → Accept, per the repo README). Installation in the app is **not verified** (owner's side).
- No API keys needed (Openverse + Wikimedia); Unsplash/Pexels/Pixabay keys are optional (`.env`, never in chat).
- Cloud sandbox can't reach the image APIs → searches were done **in the built-in browser on the owner's PC** (fetching `https://api.openverse.org/v1/images/?q=…&license_type=commercial` from an Openverse tab; previews shown on an `example.com` tab using `commons.wikimedia.org/wiki/Special:FilePath/<name>?width=500`).
- **Candidates presented (waiting for the owner's choice):**
  1. Crime scene markers (Jim.henderson, CC BY-SA 4.0) — https://commons.wikimedia.org/w/index.php?curid=127940074 → login page / case cards.
  2. Police interrogation room (Sandstein, CC BY 3.0) — https://commons.wikimedia.org/w/index.php?curid=5111235 → future stage 5.
  3. Fingerprint-magnabrush (Daekow, CC BY-SA 4.0) — https://commons.wikimedia.org/w/index.php?curid=44847509 → stage 3 (dactyloscopy).
  4. UFED mobile phone imaging device (jon crel, CC BY 2.0) — https://commons.wikimedia.org/w/index.php?curid=122328171 → digital evidence / cyber-fraud case.
  - Rejected: Portland dispatch building (irrelevant), rice-pattern seal (irrelevant), Meredith Kercher apartment and other real-victim scenes (ethics).
  - Nothing usable found for: DNA lab, ransacked room, digital forensics → needs Unsplash/Pexels (keys or browsing their sites).
- **Owner's constraints for this task:** don't change architecture or business logic; **don't delete/replace existing images without consent**; no mass downloads; show options first; CC BY / BY-SA require attribution (BY-SA: a modified version of the image must keep the same license).

**Next action:** wait for the owner to choose images and placements (and whether to provide an Unsplash/Pexels key). Then re-check the license on the Wikimedia page, download only the chosen files into `public/…`, add `width`/`height`/`loading`/`alt`, add attribution (e.g. a credits section or `alt`/footer note), and use them only in the agreed places.

---

## 9. Prioritized next steps

1. **Owner review + manual push** of all unpushed work (§7). Don't push yourself.
2. **Finish the image task** (§8) after the owner chooses.
3. **Replace the stage 2 crime-scene photos** with staged/legal photos (owner consent; re-map evidence coordinates; keep `matters`/`pkg` data).
4. **Stage 4 "Jinoyat ishini qo‘zg‘atish"**: decision to open a criminal case under JK 164 — choose article part (qualifying features), grounds/reasons, deadlines, notifications; AI/prosecutor check; violations + debrief like stages 1–2; reuse `RouteFx`, `ChoiceIcon`, portal modals; add `s4` to `RouteState` and `READY`.
5. Stages 5 (interrogations — the legacy AI interrogation engine can be reused), 6 (indictment + prosecutor review), 7 (court), 8 (results/error map/leaderboard).
6. Turn `useRouteStore` into a shared store (`useSyncExternalStore`) before more views use route data.
7. More stage 2 ideas offered but not built: time pressure/rain/crowd, self-contamination without gloves feeding stage 3, team tasks (kinolog trail), yard zone, training vs exam mode, badges.
8. Performance: convert `src/assets/images/*.jpg` to WebP/resized; fix PWA manifest colors (ask first).
9. Delete `src/components/prototype/` (only with consent) → clean `tsc`.
10. Lawyer verification of all legal references.
11. Optional: RU/EN i18n (needs the owner's scope decision), real backend auth, apply a11y/best-practice rules to the legacy views.

---

## 10. Must NOT be changed or removed (without explicit owner approval)

- The 8-stage route concept, stage order and naming; cadet plays **only the investigator** (prosecutor/court are AI checks).
- Scoring model `100 − Σ costs` and existing violation ids/costs/texts (business logic).
- Stage 1: incoming call overlay, step-by-step transcript, first-actions logic, team/kit choices, debrief.
- Stage 2: kit gating, UV, zoom/pan, markers, packaging/sealing rules, static/dynamic phases, floor plan gating, debrief + missed overlay, protocol.
- Stage 3: expertise assignment and result consequences.
- Case picker (JK 164 active, others locked with labels).
- Animations/effects: toasts, animated score, stage transitions, sounds + mute.
- Login/registration/demo account, profile settings, avatar menu, "save → dashboard" behaviour.
- Light theme (default) + dark theme, design tokens, animated blue/cyan logo.
- Legacy modules: Tergov ishi (6 steps), Virtual amaliyot, 3D room, Reyting, Analytics, Presentation, AI endpoints with local fallback, PWA/offline.
- Existing images (`public/scene/razboy`, `src/assets/images`, logo) — replace only with consent.
- `GITHUBGA-YUBORISH.bat`, `JONLI-REJIM.bat`, `netlify.toml`, `vite.config.ts` "copy-unbundled-src-assets" plugin ("Do not remove").
- `Project_Rules.md`.

---

## 11. Working notes for a Claude session with this setup

- The owner's PC is reached through the Claude desktop app bridge (`mcp__remote-devices__*`): there is no shell on the PC, so files are edited in the cloud workspace and written back with `device_commit_files` (source must be under `/mnt/user-data/outputs/`). **Wait a few seconds after writing a file before committing it** — committing immediately has uploaded stale content before; verify sizes with `device_list_dir`.
- For a test build, copy the project `src` into a local folder with `node_modules` and run `npx vite build` / `npx tsc --noEmit -p .`.
- Browser checks: built-in browser tab on http://localhost:5173 (the dev server must be running via `JONLI-REJIM.bat`). Use `?view=...` or `window.__epoligonNavigate(view)`. Log in with the demo button. Clean test data afterwards (`epoligon-route-164-v1`, `epoligon-auth-v1`).
- Computer use on the PC is limited (Explorer and terminal at click tier); it was only needed for running the push `.bat`, which the owner now does manually.
- Report format required by the owner after each task: files changed · what changed · checks done · remaining problems. Keep answers short.
