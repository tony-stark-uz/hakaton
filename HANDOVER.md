# HANDOVER — E-TERGOV LAB / E-Poligon

> Handover document for continuing development in a new Claude session/account.
> Written 2026-12-03, updated 2026-12-04 (session 2: stage 2 protocol workspace + demo autopass), **updated 2026-12-04 night (session 3: UI compaction, 360° scanner/fullscreen, liquid-glass menu, new stage 3 with expertise decision)**. Project root on the owner's PC: `C:\Users\Aziz\Desktop\hakaton-2`.
> **Read `Project_Rules.md` first — the owner requires those rules to be followed.**

---

## 0. TL;DR for the next session

- **What it is:** an educational web app (hackathon project for HMQA — the Law Enforcement Academy of Uzbekistan) that lets cadets practise being an **investigator**: from a 102 emergency call to court. UI language: **Uzbek (Latin script)**. The owner talks in Russian (sometimes English).
- **Brand names in use:** "E-Poligon" (UI, logo, PWA), "E-Tergov Lab" (README, older docs), "E-TERGOV LAB" (Project_Rules). Do not rename anything without asking.
- **Stack:** React 19 + TypeScript + Vite 8 + Tailwind CSS v4 + `motion` 12 + lucide-react. Optional Express/Netlify Functions AI backend (Gemini/Anthropic) with a local fallback.
- **Main thing built in the recent sessions:** the **"Ish maydoni" (case route; renamed from "Ish yo‘li" in session 4)** — an 8-stage cadet route for a JK 164 (Bosqinchilik / robbery-assault) case. **Stages 1–6 are playable; 7–8 are "Tez orada" (coming soon).** Stages 4–5 added in session 5 (§3.16, §3.17).
- **Latest work (session 2, 2026-12-04):** stage 2 now ends with the cadet **writing the inspection protocol (bayonnoma) himself** on the official blank **«65-namuna»** inside a two-pane **workspace** (360° scene with evidence cards + A4 blank). Stage 3 opens only after the protocol is accepted. Plus a **demo-only "pass stage in one click"** button. See §3.7, §3.8, §8.
- **Stage 2 scene is now 360° panoramas** (`Pano360.tsx`, three.js) with 4 zones hovli → oshxona → yotoqxona → mehmonxona and 11 real evidence items + 4 distractors (this changed after the first handover, before session 2).
- **Session 3 (2026-12-04 night):** stage 3 rebuilt — sorting board (drag/click) → cadet writes **«Ekspertiza tayinlash to‘g‘risida QAROR»** on a blank (main type, usually biologik/DNK; other types auto-generated) → expert conclusions. Plus many UI changes: hidden desktop menu (logo → liquid-glass drop panel), compact route header, 360° viewer click-to-capture wheel zoom, evidence scanner (neon outline), fullscreen scene, compact stage-2 panels. See §3.9, §8.0.
- Still pending from session 1: the image-candidates task (§8.2).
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
| `epoligon-route-164-v1` | `routeStore.ts` | Route state (all stages), incl. `s2p` = stage 2 protocol `{ fields, attempts, lastScore, accepted }` |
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

**Stage 2 — `Stage2Scene.tsx` + `stage2Data.ts` + `ScenePlan.tsx` + `Stage2Debrief.tsx` + `Pano360.tsx`/`panoMath.ts`**
- **Current state (supersedes older notes below):** 4 zones as **360° equirectangular panoramas** (`public/scene/razboy/360/{hovli,oshxona,yotoqxona,mehmonxona}.jpg`, labelled "AI yordamida sahnalashtirilgan… o‘quv maqsadida"), in the robber's path order: **hovli → oshxona → yotoqxona → mehmonxona**. **11 real evidence items** (telefon, kiyim=qonli latta, tomchi[UV], deraza, tortma, zargarlik, qon, pichoq, qolqop, tutqich, oyoq-izi[UV]) + 4 distractors (kukun=chelaklar, sous, krujka, kitob). Coordinates = percent of the panorama (x 0..100 around, y 0..100 top→bottom); hit radius `HIT_DEG = 5°` via `panoAngle`. `Pano360` props: `src, alt, initialX, zoom, onZoom, filter, onPick, overlays[]`, and (session 2) optional **`focus={x,y,key}`** — smoothly turns the camera to a point (slightly below it so the point sits above a bottom card).
- Older description (photo zones incl. "yordamchi", 10 items) is outdated. `uvOnly` items are visible only with the UV lamp. Each real item has `pkg` (correct packaging), `pkgWhy` and `matters` (why it matters in court).
- The kit from stage 1 gates tools: UV lamp (`uv`), video REC (`video`), scale photo (`belgilar`), packaging options (`qadoq` or only `polietilen`), gloves (`himoya`).
- Viewer: zoom (wheel/buttons), pan (drag), click-to-search, ping, numbered amber markers dropping in with a spring, success sound.
- **Inspection phases:** "Statik bosqich" (take an overview photo of each room — pulsing "Umumiy surat (obzor)" button, flash + shutter sound) → "Dinamik bosqich". Seizing evidence in a room **before its overview photo** → violation `s2-static-<zone>` (−5).
- Other violations: `s2-cordon` (search before cordon), `s2-gloves`, `s2-rec` (no video, JPK 91 part 4), `s2-dis-*` (distractor seized), `s2-pkg-*` (wrong packaging), `s2-photo-*` (sealed without photo). Cost 5 each.
- Right panel: checklist (cordon, video, static photos n/4, rooms visited, found n/10, photographed+sealed n/10, plan placement), selected evidence card (photo, packaging choice — click again to clear, seal), seized list, violations, "Bayonnomani tuzish" + reset.
- **Floor plan (`ScenePlan`)**: SVG plan of 4 rooms with entrance. Select an item, click the plan to place it; wrong room → red marker + hint (no penalty); auto-selects the next unplaced item; click again to deselect. **Protocol is blocked until every seized item is placed in the correct room.**
- **Debrief (`Stage2Debrief`, portal modal)**: found x/10, correctly packed, penalties; each missed item with its `matters` text; "Topilmaganlarni suratda ko‘rsatish" draws red dashed pulsing circles on the photo + red counters on room tabs. Missed evidence does **not** cost points (only shown).
- Protocol draft (light "paper" section): mentions static photos, seized items, packaging, the attached plan.
- State: `route.s2 = { visited, cordon, recAt, seized: SeizedItem[] (id, zoneId, no, photographed, pkg?, sealed, plan?), overview: string[] }`.
- **Session 2 changes in the scene:** the auto-generated protocol draft was **removed** (it is now only the "Namuna" after acceptance). Selected-evidence card shows "Dala daftariga yozildi (ruletka bilan o‘lchandi)" with position/size from `EVIDENCE_NOTES`. Finish button text: "Yakunlash va bayonnoma yozish" (sets `stage2Done`, opens debrief). Debrief button "Bayonnomani yozish" (`onWrite` prop) scrolls to the protocol workspace. Checklist last step: "Bayonnomani yozish va topshirish" (done = `s2p.accepted`). Reset also resets `s2p`.
- **Stage 3 gate:** RouteView shows "3-bosqich: Ekspertizalar" only when `stage2Done && s2p.accepted`; stepper/dashboard/profile count stage 2 as done only then.

**Stage 3 — `Stage3Experts.tsx` + `stage3Data.ts` + (session 3) `stage3Qaror.ts` + `Stage3DecisionEditor.tsx`** — 3 steps (chips "Saralash → Qaror → Xulosalar"):
1. **Saralash (sorting board):** left list of sealed seized items + victim (`VICTIM_ID 'jabrlanuvchi'`), right 7 expertise columns (`EXPERTISES`: daktilo, biologik, trasologik, sovuqqurol, kompyuter, sudtibbiy, xatshunoslik). Assign by HTML5 drag-and-drop **or** click item → click column; × removes; one item can go to several columns. "Saralashni yakunlash va qaror yozish" → violations `s3-miss-*` (toast), `s3-extra-*`, `s3-dis-*` (silent) — same ids/costs as before; sets `s3.sorted`. (The old `s3-decision` violation is gone: the decision is now mandatory.)
2. **Qaror (decision workspace):** `mainType()` = biologik if assigned, else the type with most objects. Cadet writes that decision on a blank (Latin, `bn-*` CSS from `blankCss.ts`): sana, hudud, tuzuvchi, ish №, ANIQLADIM, 1) turi, 2) muassasa, 3) savollar, 4) obyektlar, 5) static expert warning (JPK 68), 6) tanishtirish. Left dark pane tabs: **Obyektlar** (cards from the field notebook: room, position, package, seal; "Qarorga" inserts `№N title — `; status dot), **Ish** (case facts, comparison samples, institutions), **Tayyor qarorlar** (auto-generated read-only decisions for every other assigned type). Checks (`buildQarorChecks`, same scoring as stage 2: ≥70% and no critical missing): date, place, investigator+surname, case №1164, circumstances (Bodomzor + attack), inspection 3-dekabr, reason, type matches sorting, institution, ≥3 questions with "?", questions within expert competence, **no legal questions** (aybdor/qasd/javobgar…), **suspect not named** (Karimov unknown yet), comparison sample (bio/dakt), **each object with its real package + seal**, **no fabricated objects** (not seized / not assigned to this type), victim familiarised. Unlimited attempts, "Namuna" after acceptance, score not affected. State: `s3.dec {fields, attempts, lastScore, accepted}`, `s3.decision` = accepted.
3. **Xulosalar:** "Ekspertizaga yuborish" (only after acceptance; "Saralashni o‘zgartirish" allowed until then) → results as before: badly packed biological samples spoiled, no photo warning, suspect by fingerprint **Karimov Sardor Baxtiyorovich, 1998**.
- Verified offline: sample decision = 100% for all 6 types × 2 kits; empty ≈11%; fabrication / Karimov / legal question / missing package caught.
- After stage 3 → "4-bosqich … Tez orada".

**Effects & sound — `RouteFx.tsx`, `sfx.ts`**: `ViolationToaster`, `AnimatedScore`, `StageTransition`, `StageErrors`; WebAudio synth: `playError`, `playSuccess`, `playWhoosh`, `startIncomingCall` (siren + ring, returns stop), `playPickup`, `playBlip`, `playShutter`; mute cached in memory + localStorage.

### 3.7 Stage 2 protocol — "Ish stoli" workspace (session 2) — `Stage2ProtocolEditor.tsx` + `stage2Protocol.ts`
Owner's goal: **the platform is for cadets to draft procedural documents**, so stage 2's emphasis is writing the *Hodisa joyini ko‘zdan kechirish bayonnomasi*.
- **Owner decisions (2026-12-04):** protocol errors **do NOT affect the route score** (`100 − Σ`); **unlimited attempts**; the **sample ("Namuna") is shown only after acceptance**; notebook measurements are **invented but plausible**; layout/fonts must **match the official blank 65-namuna** (owner sent scans: 65-namuna template + two filled real examples, Cyrillic Uzbek).
- **Layout (workspace):** section heading "Ish stoli: voqea joyiga qarab bayonnoma yozing", then a 2-pane grid (`lg:` side by side, height `100vh−2rem`; stacked below 1024px); **fullscreen** button (portal, `Esc` exits).
  - **Left pane (always dark):** tabs **"Voqea joyi" | "Dala daftari"**.
    - *Voqea joyi:* room switcher (thumbnails + count of seized items), `Pano360` with numbered amber pins of seized items (pulse when selected; small blue ✓ = mentioned, green ✓ = complete). Click a pin or a chip in the **bottom evidence strip** → camera turns to the item (`focus`) and a glass **EvidenceCard** appears: №, title, room, photo status, **measurement chips** (distances cyan, sizes violet, extracted by `measures()`), rows Joyi (ruletka bilan) / O‘lchami / Belgilari / Qadoq va muhr, status line, and **"Bayonnomaga yozish"** — inserts only a heading `№N title — ` at the end of the *aniqlandi* field and focuses it (the cadet writes details). Counter "bayonnomada X/N" top right.
    - *Dala daftari:* sections Umumiy (date, address, start/end time, 102 call), Sharoit va o‘zgarishlar, Ishtirokchilar (xolislar + chosen team), Texnika vositalari (only actually used), Dalillar (clickable, with status), Ilovalar.
  - **Right pane:** toolbar (title "Bayonnoma · 65-namuna", attempts/last score, Mening|Namuna switch after acceptance, print, fullscreen, **Tekshirish**), result box (only failures, critical first, first 4 + "Yana N ta"; click → focus field; AI note if `/api/practice/review` answers), then the **blank**.
- **The blank (65-namuna, Latin script):** 2 A4 pages, CSS class set `bn-*` in `SHEET_CSS` (also injected into the print window): `210mm × 297mm`, padding `20mm 15mm 20mm 25mm`, Times New Roman 14pt, line-height 1.5, justified, paragraph indent 1.25cm, captions 9pt under blanks, lined textareas (`field-sizing: content`). Fit-to-width via CSS `zoom` + ResizeObserver. Pre-printed text = template (JPK 135–137, 141, 78, 74, 70, 92 paragraphs in `STATIC`). Mirrored names (xolislar, mutaxassis) auto-fill repeated lines and signature table; footer "Yunusobod tumani IIB / Tergov bo‘limi tergovchisi (imzo) T.B.Qodirov" from the logged-in user. Failed fields get a red background. After acceptance everything is read-only.
- **Fields (`FieldId`):** sana, hudud, vaqt1, vaqt2, tuzuvchi, xabar, manzil, mutaxassis, xolis1, xolis2, video, yoruglik, havo, harorat, ozgarish, aniqlandi, oqildi, mulohaza, boshqalar. Stored in `route.s2p.fields` (debounced 500 ms). Old-format drafts (kirish/tavsif/yakun from the first version) are discarded on load.
- **Checks (`buildProtocolChecks(ctx)`, per field; `runProtocolChecks` = same scoring as practice: critical weight 2, accepted if ≥70% and no critical missing):** date, hudud, time (2 times; exact `ctx.start/end` non-critical), tuzuvchi (critical: "tergovchi" + student's surname), xabar, manzil (critical: Bodomzor + 14), mutaxassis (Nazarov if kriminalist in team, else must say not present), xolislar (critical: Tursunov + Yusupova + Bodomzor), **video (critical; truthfulness: if no video was recorded, the field must say so — claiming video = fail)**, yoritish (critical, artificial), havo, harorat (critical, +3/19), o‘zgarishlar, statik (if overview photos), **one critical check per seized item** (key word + one of its measurements + the package actually chosen, within a 500-char window), order of items, **fabrication (critical: an item not seized must not be written as seized/packed)**, texnika, muhr, ilovalar (fototablitsa, sxema, + video if recorded), oqildi, mulohaza, boshqalar (team surnames). Normalisation via `practiceEngine.normalizeText` (Latin/Cyrillic, apostrophes stripped).
- **Context (`protocolCtx`):** student name, team, kit, video (recAt), overview, seized (sorted by no), start = arrival + 5 min, end = start + 115 min, uvUsed. Invented data: date **2026-yil 3-dekabr**, xolislar **Tursunov Akmal Rustamovich (Bodomzor 9-uy)**, **Yusupova Dilnoza Karimovna (Bodomzor 18-uy)**, team people Nazarov J.O. (ekspert-kriminalist), Ergashev B.Sh. (tezkor), Hamidov S.A. (kinolog, «Reks»), Mirzayev U.T. (profilaktika), conditions (night, +3 °C outside, +19 °C inside, artificial light), prior changes (patrol 02:26, ambulance 02:31 took R. Aliyev).
- **Measurements:** `EVIDENCE_NOTES` in `stage2Data.ts` — per evidence `pos`, `size`, `signs`, `nums` (required numbers), `key` (regex on normalised text; e.g. pichoq excludes "pichoqlar/pichoq tortmasi"). Invented.
- **Sample (`buildSample(ctx)`)** — fully filled blank built from the cadet's own actions; passes 100% in all variants (tested: video yes/no × full/partial team × all/some items). `itemStatus(text, item)` → none/mentioned/complete for the live ✓ marks. `assembleText` → plain text for AI review.
- Print: clones the sheets, replaces inputs with spans, opens a window with `@page{size:A4;margin:0}` + `SHEET_CSS` (not browser-tested — popup).

### 3.8 Demo autopass (session 2) — `demoAutopass.ts`, button in `RouteView.tsx`
- Button **"Demo: bosqichni o‘tish"** (amber, Zap icon) in the route header — **only for `demo@hmqa.uz`** (`user.login === DEMO_LOGIN`) and only while the current ready stage is not done.
- Stage 1: registered, correct order, needed team, needed kit, minutes 22 → stage 2. Stage 2: cordon, video (if kit), all overview photos, all real evidence (UV ones only if UV in kit), photographed, correct packaging, sealed, placed on the plan inside the correct room, `stage2Done`, protocol = sample, accepted → stage 3. Stage 3: decision + all `needed` expertises (incl. victim) → done. Each step clears that stage's violations. Verified: 3 clicks → stage 3, 0 violations, score 100.

### 3.9 Session 3 UI changes (2026-12-04 night)
- **Desktop menu (`Layout.tsx`):** the left rail is gone. Only the logo is fixed top-left; hover/focus → a "liquid glass" drop flows out of the logo (SVG goo filter `#ep-goo` + spring height, measured by ResizeObserver) and becomes the nav panel; leave → it flows back. Header has `lg:pl-28` for the logo. Mobile menu unchanged. Earlier experiments (rail hiding on scroll, centered logo) were removed at the owner's request (laggy).
- **Footer/disclaimer "O‘quv trenajyori: barcha ishlar o‘ylab topilgan…" removed everywhere** (Layout footer + mobile menu, AuthScreen); practice `PRACTICE_CASE.disclaimer` no longer shown (data kept). Registration consent checkbox kept.
- **Route header (`RouteView.tsx`):** one compact card: "JK 164 · Bosqinchilik" + "N · short title" (full title on hover), score, "+N daq", Demo, icon buttons (mute, reset); 8 stages = thin progress segments (tooltips). A slot `#route-header-slot` lets a stage portal its own row into the card (stage 2 uses it: short address, "102 · 02:17" popover with the call text, "AI · 360°" tooltip, compact cordon/REC buttons). Header section is `relative z-20` so popovers sit above content.
- **Pano360:** wheel zoom only after the panorama is clicked ("captured": crosshair cursor + thin ring; click outside releases; first click never counts as a search); otherwise the page scrolls. Optional `focus.sx/sy` places a point at a screen position (used by the protocol workspace so the evidence card never covers the item; zoom resets to 1). **Scanner** (`scan`, `scanPoints`): shader draws neon-yellow Sobel contours only around real evidence points (seized or not; distractors excluded; UV-only items only with UV on); the rest of the image is untouched. `wheelAlways` for fullscreen.
- **Stage 2 scene (`Stage2Scene.tsx`):** fullscreen viewer via portal (Esc; tries native fullscreen too) with rooms, scanner, UV, zoom; violations block moved under the panorama (card grid, animated); current phase as one slim banner (Statik → Dinamik); checklist "Tartib N/8" with done items collapsed and next step highlighted; seized list: unsealed items listed, sealed ones collapsed into "N ta muhrlangan" chips; selected evidence card closes on outside click, re-click deselects; scene info row moved into the route header; AI notice text moved to a chip.
- **Protocol workspace (`Stage2ProtocolEditor.tsx`):** compact left pane (icon tab for inactive tab, text room buttons with counts, "✎ 0/12" counter, no overlay hints, slim evidence strip with status dots); evidence card smaller (340px, collapsible details) and the camera turns so the item is visible beside/above the card.
- `blankCss.ts` — shared official-blank CSS (`SHEET_CSS`) for stage 2 and 3 documents.
- **Blank field engine `BlankField.tsx` (session 4) — use it for EVERY new procedural document:** `BlankLine({id,value,onValue,label,width,caption,readOnly,error})` is an inline `contentEditable="plaintext-only"` span (Enter blocked). **Empty** → underlined blank of `width` with the caption below; **filled** → class `bn-filled`: plain text flowing inside the justified paragraph (no underline, no caption, no fixed width), like a neatly handwritten official document (owner's reference: real Cyrillic 65-namuna). `BlankArea` = multi-line ruled textarea; ruled lines disappear once filled. `flattenBlankFields(clone)` prepares print. Mirrored `bn-m` spans get `bn-full` (inline, no underline) when filled. Write running text as ONE `bn-p` paragraph with fields inside (e.g. tuzuvchi + xabar), not separate blocks per field. Never use plain `<input>` in a blank.

### 3.10 AI Prokuror Saida — mentor/guide (session 4)
- Files: `src/components/mentor/SaidaAvatar.tsx` (vector portrait from the owner's presentation: brown hair bun, blue uniform, gold epaulettes, star badge; blinks), `mentorData.ts` (per-stage task + guiding hints with `keys` for offline matching, `offlineAnswer`), `SaidaMentor.tsx` (floating avatar bottom-right, portal, z-75; panel: chat, "Vazifa" message on every stage change, comment on every new non-silent violation, hint chips, input).
- Mounted once in `RouteView.tsx` (fragment, before both the CasePicker and the stage view, so the chat survives picking a case). Stage 0 = case picker.
- AI: `POST /api/mentor` → `mentorChat()` in `server/ai-core.ts` (registered in `server.ts` and `netlify/functions/api.mts`), returns `{reply}`. **Owner decision: Saida guides, never gives the ready answer** (system prompt enforces it). No key / plain Vite → offline hints (status "Oflayn maslahatlar").
- Owner decisions: floating in the corner (no auto popups), hints + AI chat, "guide, don't solve". Violation toaster moved to `bottom-24` so it does not cover the avatar.

### 3.11 Session 4: section demo buttons and removal of «Tergov ishi»
- **Section demo buttons** (`DemoSkip.tsx` + `demoSection` in `demoAutopass.ts`), only for `demo@hmqa.uz`: amber "Demo" pill per section — stage 1: call/registration, priority, team, kit; stage 2: "Demo: statik" (cordon, video, all overview photos), "Demo: dalillar" (all evidence photographed, packed correctly, sealed), "Demo: sxema" (plan), "Demo: namuna" in the protocol editor (sample → accepted 100%); stage 3: "Demo: saralash", "Demo: namuna" in the decision editor. Each clears that section's violations. The whole-stage "Demo" button in the route header still exists.
- **«Tergov ishi» removed from the app (owner's decision, 2026-12-04):** nav item, lazy route and render block removed from `App.tsx`/`Layout.tsx`; `?view=investigation` and a saved `activeView: 'investigation'` fall back to `route`; `handleStartInvestigation` now opens «Ish maydoni»; Presentation tablet: "AI-So‘roq" and "Virtual Sud" plates removed, start button → «Ish maydonini ochish»; Analytics: "Simulyatorda ochish" button removed; taqdimot slide «Virtual so‘roq» card/button → «Ish maydoni». **Files `InvestigationWorkspace.tsx`, `components/steps/*`, legacy App handlers and AI endpoints are kept on purpose** (AI interrogation to be reused in stage 5 «So‘roq»). `NavView` type still contains `'investigation'` (harmless).

### 3.12 Terminology (session 4, owner's decision)
- The learner is called **«talaba»** everywhere (UI, AI prompts, comments) — the word «kursant» was replaced. Document editors' view switch is **«Talaba | Namuna»** (was «Mening | Namuna»). Do not reintroduce «kursant».

### 3.13 Document animations (session 4)
- **`SendToExpertise.tsx`** — "Ekspertizaga yuborish" scene (~7 s, skip with click/Esc): decision → cover letter «Kuzatuv xati» on top → kraft envelope, wax seal → flies to «IIV Ekspert-kriminalistika markazi» → registered, lab processing → «Natija muddati: 15–30 kun» → «Tushunarli». The real `send()` runs only after the scene. NOTE: per-type days in `stage3Data.EXPERTISES` (3–10) differ from the «15–30 kun» shown (owner's wording) — owner to decide.
- **`FileIntoCase.tsx`** — after every accepted official document. **Owner's rule:** documents made BEFORE case initiation go into the «Tekshiruv materiali» folder (`mode 'folder'`); documents made AFTER initiation are SEWN into the criminal case (`mode 'sew'`: needle, red thread through 3 holes, sheet number). `fileModeFor(stage)` = `stage > CASE_OPENED_STAGE (4) ? 'sew' : 'folder'`; `caseMaterials(route)` lists the materials. Used in the protocol (stage 2) and decision (stage 3) editors on acceptance (also by "Demo: namuna"). **Use it for every new document in stages 4–8.**
- Outside-click closing for the Saida panel and the profile avatar menu uses a document `pointerdown` listener in the CAPTURE phase (some components stop propagation).

### 3.14 «Ish papkasi» — case materials folder (session 4)
- `CaseFolder.tsx`, opened by the amber «Papka» button (with document count) in the route header (`RouteView.tsx`). Right-side drawer: left — automatic inventory «Ish materiallari ro‘yxati» (sheet 1) + document cards with sheet numbers; right — A4 preview (official blank CSS), «Chop etish».
- Management: reorder by HTML5 drag-and-drop or ↑↓; «Xronologik» resets. Order stored in `route.folderOrder` (new field in `RouteState`, default `[]`); sheet numbers and inventory recompute.
- Documents: 102 raport (auto-generated from the call + reg. №), inspection protocol (from `s2p.fields` via `assembleText`), scene plan (ScenePlan read-only), expertise decision (from `s3.dec.fields`), cover letter (after sending). Title follows the filing rule: «Tekshiruv materiali № <regNo>» before initiation, «Jinoyat ishi № …» after (`fileModeFor`). **Add every new stage document here** (+ `docCount` in RouteView).
- (Session 6) Folder now also holds: auto-generated expertise decisions for every non-main type (`qaror-<type>`, built with `buildQarorSample`, appear with the main decision) and **expert conclusions** (`xulosa-<type>`, 2 sheets, dated sentAt+days, appear when they arrive in game time). Results logic moved to `stage3Qaror.expertResults(route)` — single source for `Stage3Experts` and `CaseFolder`. `docCount` in RouteView counts both.

### 3.15 Expertise results arrive in game time (session 4)
- `stage3Data.DAY_MS = 20 000` (1 expertise day = 20 s → 30 days ≈ 10 min). Terms now 15–30 days (daktilo 15, sudtibbiy 15, trasologik 20, sovuqqurol 20, kompyuter 25, xatshunoslik 25, biologik 30) — consistent with «15–30 kun» in `SendToExpertise`.
- `expertiseClock.ts`: `arrivals(route, now)`, `useNow`, `mmss`, `saidaSay(text, tone)` (window event `saida-say` → `SaidaMentor` adds the message; tone `'news'` also shows a green speech bubble next to the avatar).
- `RouteView` announces newly arrived types (`s3.announced`), plays `playBell()`, bumps `ringKey` → `InboxBell.tsx` (header bell after sending): envelope drops into the bell, bell swings, ripple, unread badge; dropdown lists arrived (unread highlighted; click → `s3.read`, go to stage 3, scroll to `#exp-<type>`) and pending (progress, days left, mm:ss).
- `Stage3Experts` step 3 shows only arrived results (+ pending cards with hourglass/progress); suspect profile only after daktilo arrives. Demo account: «⏩ Tezlashtirish» shifts `sentAt` back so everything arrives.
- Owner's idea: while waiting, the student continues with other work — stage 4 (case initiation) should be playable in parallel when built.

### 3.16 Stage 4 «Jinoyat ishini qo‘zg‘atish» (session 5, 2026-12-04)
Owner decisions: qualification/analysis errors cost points, document errors don't; requalification event + boss pressure call — YES; prosecutor check — AI; investigation plan — NOT now (maybe stage 5).
Opens right after stage 3 sending (parallel with expertise waiting). Chips «Tahlil → Kvalifikatsiya → Qaror».
- **Tahlil** (`Stage4Opening.tsx`, data `stage4Data.ts` FACTS/BINS/DECISIONS): 11 facts → Sabab (JPK 322) / Asos / Ahamiyatsiz (traps: anonymous SMS — JPK 323; "victim wrote no complaint" — JPK 321/325). Wrong bin = silent −2 (`s4-fact-*`); decision (JPK 330) ≠ qo‘zg‘atish = −10 (`s4-decision`). Then **boss call** (`PhoneCall.tsx`, reusable portal phone dialog, `startPhoneRing` in sfx): comply −10 (`s4-ethic-comply`), wait −5 (`s4-ethic-wait`), refuse (JPK 321) = correct.
- **Kvalifikatsiya**: JK 164 features parts 1–4 (text from lex.uz current edition), each must be linked to evidence. Required: 1-qism, 2«a» (knife), 3«v» (window entry); after first confirm a **hospital call** brings the victim's statement (230 mln so‘m; training BHM 412 000 → 558 BHM = juda ko‘p) → required 4«a». Missing/unsupported features −5 each (`s4-q-miss-*`, `s4-q-over-*`, `s4-requal`). Thresholds: ancha 100–300, ko‘p 300–500, juda ko‘p 500+ BHM. **BHM value is a training constant — verify.**
- **Qaror** (`Stage4DecisionEditor.tsx`, checks/sample `stage4Qaror.ts`): blank «…qo‘zg‘atish va uni o‘z ish yurituviga qabul qilish to‘g‘risida QAROR»; unlimited attempts; critical checks incl. «fakt bo‘yicha» (no Karimov/Sardor; cadet's own surname excluded), 164-4«a», sabab, asos, o‘z yurituviga, prokuror. Then **AI prosecutor** `POST /api/prosecutor/case-review` (`caseOpeningReview` in `server/ai-core.ts`, wired in `server.ts` + Netlify `api.mts`); without AI → local verdict. Returned → editing unlocks. Approved → `FileIntoCase` 'sew' → `s4.done`.
- After approval the folder becomes «Jinoyat ishi» (`caseOpened(route)` in `FileIntoCase.tsx`, used by `CaseFolder.tsx`); new folder doc `qozgatish`. Demo: stage autopass + «Demo: tahlil», «Demo: kvalifikatsiya», «Demo: namuna». Saida stage-4 hints in `mentorData.ts`.
- Fixed (owner approved): stage 3 decision now says «№ <regNo> tekshiruv materialini ko‘rib chiqib» (field `ish` = material number, check by regNo digits); folder copy and kuzatuv xati use the material number too. `SCENE_CASE.caseNumber` appears only after stage 4 approval.

### 3.17 Stage 5 «So‘roqlar» (session 5, 2026-12-04)
Owner decisions: interrogate all three; free-text AI questioning; detention — my call (included as a decision step inside stage 5, no blank: per JPK 225 the duty officer writes the detention protocol); a protocol for EACH interrogation.
- Board `Stage5Interrogations.tsx`: Guvoh (Yusupov B.A.), Jabrlanuvchi (Aliyev R.Sh.), Ushlab turish, Gumon qilinuvchi (Karimov S.B.). Detention event («Karimov ushlandi» phone call) fires when daktilo/kompyuter results pointing to Karimov arrive, OR victim reveals the renovation workers (`j-tamir`), OR witness+victim interrogations finished (`detainReady` in `stage5Engine.ts`).
- Room `Stage5Room.tsx`: place (JPK 96) + pre-actions checklist (`PRE_ACTIONS`: JPK 98–100, 111, 117, 230; suspect must NOT be warned under JK 238/240) → free narrative (JPK 101) → free-text questions → «Dalil» button for the suspect (JPK 103). AI endpoint `POST /api/route/interrogate` (`routeInterrogation` in ai-core) with offline fallback (`gradeQuestion`/`offlineAnswer`). Red: leading (JPK 102) −3, threat (JPK 88) −10 → suspect goes silent until «Tanaffus… advokat (JPK 230)». Each person has hidden facts (`stage5Data.ts` PERSONS.facts, keys/pkeys); suspect facts gated by presented evidence (2 pieces → confession about «Javlon» in «Cobalt», consistent with witness's car).
- Protocol `Stage5ProtocolEditor.tsx` + `stage5Protocol.ts`: blank per person (layout P5_LAYOUT); critical checks incl. time ≤8 h and not 22:00–06:00 (JPK 88, 107), rights article (66/55/46,48), JK 238/240 warning (witness/victim) or lawyer + 164 suspicion (suspect), first person, ≥60 % of revealed facts recorded, **«uydirma»: no unrevealed fact in testimony/answers (JPK 106)**. Sample = cadet's own transcript. Accepted → sewn into the case; folder docs `soroq-*`.
- Detention `Stage5Detention.tsx`: grounds JPK 221 (correct: traces on him), acts JPK 217/224 (traps: JK 238 warning, lawyer after questioning, cut off contacts), terms: prosecutor 12 h (225), questioning 24 h (110), max 48 h (+48 by court, 226).
- Demo: stage autopass, «Demo: tayyorgarlik / savollar / ushlash / namuna». Saida stage-5 hints.

### 3.18 O‘zbekcha ovoz — ElevenLabs (session 5)
- Server only: `server/voice.ts` → `GET /api/voice/status`, `POST /api/voice/tts` ({text, role} → {audio base64 mp3}), `POST /api/voice/stt` ({audio base64, mime} → {text}). Models: TTS `eleven_v3` + `language_code: "uz"`, STT `scribe_v2` + `uz` (env `ELEVENLABS_TTS_MODEL` / `ELEVENLABS_STT_MODEL`). Key: `ELEVENLABS_API_KEY` in local `.env` (gitignored) and in Netlify env vars. Voices per role: `ELEVENLABS_VOICE_<ROLE>` or auto-picked from the account's /v1/voices by gender/age (Uzbek-labelled voices preferred).
- Client: `src/components/voice/voice.ts` (queue, cache, auto-voice toggle `epoligon-voice-auto`, respects mute; `useDictation` MediaRecorder; `insertIntoLastField` for blanks) and `VoiceUi.tsx` (SpeakButton, MicButton, VoiceToggle, DictateButton). Without a key everything is hidden.
- Wired: route header «Ovoz» toggle; 102 call lines (operator/caller); PhoneCall (boss/doctor/tezkor); stage-5 room (narrative + answers voiced per person, mic for questions, speaker on bubbles); Saida (answers voiced, speaker on each message, mic); «Diktovka» in all blank editors (stages 2–5).
- Works only via the Express server (`npm run dev` / ISHGA-TUSHIRISH) or Netlify — not in vite-only live mode (JONLI-REJIM has no /api).
- Not tested against the live API from Claude's sandbox (egress blocked) — owner must test locally.

### 3.19 Session 7 (2026-12-04): stage 5 — interrogation and protocol in ONE workspace, official blank
Owner request: same blank engine, new blank (owner's scan «Guvohni so‘roq qilish BAYONNOMASI»), cadet writes the protocol IN PARALLEL with questioning.
- After preparation `Stage5Room` renders `Stage5ProtocolEditor` with props `chat` (live interrogation panel), `dossier`, `finished`, `insertRef`. Left dark pane tabs: **So‘roq** (live chat, voice, evidence) · **Shaxs** (portrait, rapport + passport data for the questionnaire, JPK 98) · **Holatlar n/N** · **JPK**. Right: A4 blank. Header: facts counter, question lights, «So‘roqni yakunlash».
- Each answer / free narrative / formal answer has «Bayonnomaga»: appends to `savollar` / `korsatma` / `dalil` (multi-line) or fills the formal field; cadet edits it.
- «Tekshirish» is enabled only after «So‘roqni yakunlash» (then the closing formal questions appear in chat). Board no longer opens a separate editor (`Stage5Interrogations`).
- Blank (Latin transliteration of the scan): title, sana/hudud, intro paragraph (tuzuvchi, joy, ishtirokchilar/texnika, JPK 96–108, 114–120; suspect 110–111), boshlandi/tugadi, **15-row questionnaire table** (`P5_TABLE` + `REL_ROWS`), JPK-article field + rights text (`RIGHTS_TEXT`; guvoh = JPK 66 text from the scan, others = short formula), JK 238/240 warning with article fields (suspect: JK-article of suspicion instead), 4 opening formal Q&A (advokat, til, kompyuter, alifbo), video notice, «ma’lum qilaman» (`korsatma`), «Qo‘shimcha savollar va javoblar» (`savollar`), suspect `dalil`, 3 closing Q&A (xohish, tazyiq, qo‘shimcha), signatures. CSS `.bn-table`, `.bn-qa`, `.bn-sg` added to `blankCss.ts`.
- Data (`stage5Data.ts`): `PersonCard` per person (nation, edu, family, ID document, phone, party, military, preferred script — victim chose **kirill**), `formalQA(pid, pressured)`; if the cadet threatened (red JPK 88 turn), the person answers «bosim ostida… tazyiq o‘tkazildi» and the protocol must say so (critical check `yakuniy`).
- Checks (`stage5Protocol.ts`): old ids kept where possible; new `anketa` (each row filled), `rasmiy`, `alifbo`, `yakuniy`; `vaqt` now from `boshlandi`+`tugadi`; `P5Check.each` = every field must pass. Old saved stage-5 drafts keep only matching field ids.
- Verified offline: sample 100% (guvoh, jabrlanuvchi), ≥97% suspect; empty ≈8–10%; fabrication, wrong alphabet, hiding pressure caught. tsc clean, vite build OK; headless screenshot 1440×900 of the workspace + «Bayonnomaga» insert.
- Needs lawyer check: article ranges in the intro, rights texts for victim/suspect, form wording.
- **Formal questions are asked by the cadet himself** (owner, same session): no auto block. `FORMAL_TOPICS` + `matchFormal()` in `stage5Data.ts` recognise the 7 topics in the cadet's own wording (offline, no AI): advokat, til/tarjimon, kompyuter, alifbo (before testimony) · xohish, tazyiq, qo‘shimcha (at the end). Answer = `formalQA()` (pressure-aware), stored as `ChatTurn.formal`; excluded from MIN_QUESTIONS, lights, rapport and from the `savollar` sample. Chips «Rasmiy n/7» above the chat. On «So‘roqni yakunlash» each unasked topic → violation `s5-<pid>-formal-<id>` −2. Saida warns if the free narrative is requested before til/advokat. Protocol check `rasmiy`: asked → answer written, unasked → field must stay empty (fabrication); `alifbo`/`yakuniy` only when asked. «Sizni majburlashdimi?» counts as the tazyiq question, not a threat. Demo interrogation asks all 7.
- **Richer answers (owner: «only bilmayman»)**: cause — offline engine answered only on narrow fact keys, AI prompt forbade anything else and LANG_RULE limited replies to 1–2 sentences. Now: `PersonFact.more` (natural detail appended), `Person.scene` + `extras` (harmless background Q&A), longer idle replies that ask to clarify. `offlineAnswer` order: fresh fact → background extra → «Avval aytganimdek…» repeat → stem-overlap match → open question («batafsil», «yana nimani eslaysiz») reveals the next unrevealed key fact (not munosabat — JPK 119, cadet asks it) → idle. `factsInReply()` marks every fact actually spoken in a reply as revealed (AI and offline), so the `uydirma` check matches what was said. AI prompt (`routeInterrogation`, ai-core): 2–4 sentences, background, no bare «bilmayman», no new case-relevant facts; body field `background`. Offline test: 50 natural questions — 0 idle replies; no locked suspect facts leak.
- Offline also handles accusations («aldama», «yolg‘on») via `Person.accuse`, short follow-ups («nega?», «nimaga?») by adding the unsaid `more` of the last fact-bearing answer, anti-repeat `pickFresh`; facts ranked by number of matched keys. Starter chips now prepend to existing text and focus the input.
- **Gemini (owner added GEMINI_API_KEY 2026-12-04)**: default model was `gemini-4-hydrogen` (does not exist). Diagnosed on the owner's PC: `gemini-3.8-flash` timed out / Google 503 «high demand»; `MINIMAL` thinking unsupported. Now `GEMINI_MODEL` default `gemini-3.6-flash`, thinking `none` (`GEMINI_THINKING`), fallbacks `GEMINI_FALLBACKS` = `gemini-3.1-flash-lite,gemini-3.5-flash-lite` within one time budget; timeout 20 s locally / 8.5 s on Netlify (`AI_TIMEOUT_MS`); client waits 25 s. New diagnostic `GET /api/ai/test[?model=…&think=…]` (server.ts + Netlify api.mts) returns ok/ms/error/lastError without the key. Verified: real interrogation answer from Gemini in ~10 s, locked fact not leaked.

### 3.20 Session 8 (2026-12-05): stage 6 «Ayblov» (owner: full chain, scoring like stage 4, scripted prosecutor return, Javlon → separate case)
- Files: `stage6Data.ts` (evidence/traps, announce acts, split options, familiarization acts, petitions, gaps, auto folder texts), `stage6Docs.ts` (3 blank specs = blocks + checks + sample: `jalb` JPK 361, `ajratish` JPK 332, `xulosa` JPK 379–380; `runDocChecks`), `Stage6Sheet.tsx` (renders a spec on the official blank; used in editor and CaseFolder), `Stage6DocEditor.tsx` (generic doc workspace), `Stage6Indictment.tsx` (steps). State `route.s6` (`Stage6State` in routeStore), `READY_STAGES` now includes 6.
- Steps (computed by `stage6Step`): 1 Ayblov — pick admissible evidence (traps: anonim SMS, tezkor ma’lumot, sudlanganlik, iqror under JPK 88 pressure; <2 objective = −5) + JK 164 qualification (q2b required only if confession; q3a neutral — lawyer check) → jalb blank. 2 E’lon va so‘roq — acts (missing −3, wrong −5, «va’da» −10) + present ≥2 evidence → confession (or already from stage 5 without pressure). New confession after charge → `requal` (JPK 362), jalb must be re-accepted. 3 Sherik — split choice (wrong −5/−10) → ajratish blank. 4 Tanishtirish — only after all expertise results arrived; acts + 3 petitions (alibi −5 / others −3 if wrong). 5 Ayblov xulosasi → prosecutor: gaps `alibi` (mother not questioned) / `sherik` (no confession) → scripted return to additional investigation (−5 each, `s6-ret-*`), tasks in step 4, then re-familiarize (JPK 378); else AI `POST /api/prosecutor/indictment-review` (`indictmentReview` in ai-core, server.ts + api.mts) with local fallback → FileIntoCase 'sew' → `s6.done`.
- Folder: `s6-jalb`, `s6-soroq` (auto), `s6-ajratish`, `s6-tanish` (auto), `s6-xulosa`. Demo: whole stage + section buttons (ayblov, e’lon, sherik, tanishtirish, ⏩, namuna). Saida stage 6 hints.
- Bug fixed: `s5.done` was never set outside demo → now set in `Stage5Interrogations` when det.done + 3 protocols accepted; stage 5 banner leads to stage 6.
- Verified: tsc clean, vite build OK, smoke 11/13 (2 fails = 3D model absent in cloud copy only), samples 100% for all 8 ctx variants × 3 docs, empty 0%, Javlon-as-accused and anonim evidence rejected, demo 1→6 with 0 violations. Not yet clicked through in a browser. Legal refs (JPK 81, 88, 332, 361, 362, 372, 375–381, 384–385; article numbers from lex.uz table of contents) need lawyer check.

### 3.21 Session 8b (2026-12-05): skills, launcher, cleanup, shared doc engine, type scale
- Claude Code skills installed by the owner into `.claude/skills/` (21: Superpowers ×12 without `using-superpowers`, ui-ux-pro-max, frontend-design, webapp-testing, impeccable (no hooks), vercel react-best-practices/composition-patterns/web-design-guidelines, emil-design-eng, apple-design). Python+Playwright via launcher item 6. `.agents/skills` removed by owner. CLAUDE.md (RU) holds the task→skill routing. Remote tools cannot write `.claude/` — ship skills as a zip for the owner.
- `E-POLIGON.bat` menu (dev, start, rebuild, voice, GitHub push, skills tools, cleanup, GitHub replace); scripts in `scripts/win/`. Old root `.bat` files are deleted by menu item 7 (cleanup), which also deletes the unreachable legacy «Tergov ishi» files (`components/steps/`, 7 legacy components, `utils/audioEffects.ts`), `public/assets/aistudio/` (1.4 MB) and `claude-skills.zip`. Claude cannot delete files on the PC.
- `App.tsx` 1029 → 332 lines: legacy step handlers removed (shell state `SimulationState`, 3D room, duel, custom case kept). Server AI endpoints kept.
- `docEngine.ts`: single `runDocChecks` (weights, threshold, `each`, `testFields`), `initials`, `useA4Zoom`; stage 2–6 `run*Checks` are thin wrappers (exported names unchanged). `DocFailures.tsx` replaces 5 copies of the failure list. Verified: 51 baseline cases (sample/empty/half × all documents) identical before/after.
- Type scale: live UI min 12 px (`text-xs`), small captions `text-[13px]`; badge counters kept. Dark panels `bg-[#0B111C]` → `bg-ds-bg` with `data-theme="dark"`. Legacy/3D/presentation files untouched.
- Dashboard: removed duplicate number cards and header badge; score chart appears after the first finished stage, full width, measures its own width. Case picker: «N bosqich · M tayyor» from `ROUTE_STAGES/READY_STAGES`; locked cases compact on mobile. Saida FAB smaller on mobile. Route header actions wrap on mobile. Stage 6 header no longer repeats the article list.
- Open: progress storage is still global localStorage (not per user, silent quota failures, no export) — proposed options A/B/C to the owner (§ chat), not decided.

### 3.6 Legacy modules (still working, keep them)
- **Tergov ishi — REMOVED from UI in session 4, code kept (see §3.11)** (`InvestigationWorkspace.tsx` + `components/steps/Step1..6`): a 6-step cyber-fraud case (`data/caseData.ts`: bank transactions, Telegram messages, telecom billing, agency requests, JPK audit, AI interrogation with "svetofor" + ethics dilemma, prosecutor review, virtual court with AI challenge/verdict). The prosecutor role was removed as a playable role; the prosecutor and court are AI/system checks.
- **Virtual amaliyot** (`components/practice/*`, `data/practiceData.ts`, `utils/practiceEngine.ts`): 16 procedural documents to fill in, AI/local review. Light theme.
- **3D xona** (`ThreeDSceneViewer.tsx`, `scene/*`, `public/models`): old three.js room; replaced in the route by real photos but kept, reachable via search.
- **Reyting** (`LeaderboardView`, `CadetDuelModal`), **Analytics** (`InstructorAnalyticsView`), **Presentation** (`PresentationTabletView`, `public/taqdimot/*`, `docs/taqdimot-ssenariy.md`).
- `src/components/prototype/*` — **dead prototype code** (dashboard variants, scene prototype), not imported by the app; it causes the 4 tsc errors. The owner was asked whether to delete it — no answer yet. **Don't delete without consent.**

---

### 3.22 Session 8c (2026-12-05): storage layer (option C) + restyle of practice and instructor panel
- **`src/storage/storage.ts`** — the only place that touches browser storage for progress. Adapter (`localAdapter`, swap via `setStorageAdapter` for a future server), per-user keys `epoligon:v2:<uid>:<name>` (`route`, `practice`), envelope `{v:2, savedAt, data}`, one-time migration from the old global keys (`epoligon-route-164-v1`, `e_poligon_amaliyot_v1`) to the first logged-in user, quota failure → event `epoligon-storage-error` → toast in `App.tsx`, export/import file (`e-poligon-progress`) via Profil → «Zaxira nusxa», `removeUserData` on account delete.
- `routeStore.ts`: one shared store (`useSyncExternalStore`), debounced save + flush on pagehide/user switch, cross-tab sync; helpers `stageDone`, `completedStages`, `routeScore`, `readRouteOf(uid)`, `resetRouteProgress()`. `practiceStore.ts`: same per-user scheme, `readPracticeOf(uid)`.
- Dashboard / Profile / RouteView use `completedStages`/`stageDone` (one definition of "stage done").
- `PracticeView.tsx` and `InstructorAnalyticsView.tsx` restyled to the «Ish maydoni» look (rounded-[24px] surfaces, tokens only, no mono labels). Instructor panel now shows **real** results of students on this device (`listUsers()` + `usersWith('route')`); the old sample KPIs/charts/table are kept, folded into «Namuna ma’lumot». Layout header shows section names for non-nav views.
- Verified: tsc, build, smoke 11/13 (2 = 3D model absent in cloud copy), 51 doc-check baseline unchanged, demo 1→6 zero violations, migration/isolation/export/restore tests, screenshots desktop+mobile without page errors.

## 4. Incomplete features, bugs, known issues

| # | Issue | Severity | Notes |
|---|---|---|---|
| 1 | Stage 2 now uses AI-staged 360° panoramas (`public/scene/razboy/360/`). The old flat photos `public/scene/razboy/*.jpg` (real crime-scene photos from the internet) may still be in the repo / used as thumbnails elsewhere | Medium (copyright + ethics) | Verify they are unused, then delete only with consent |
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
| 18 | **`src/components/route/Stage2Protocol.tsx` is an obsolete 3-line re-export stub — owner must delete it manually** (Claude cannot delete files on the PC). It exists because on Windows `Stage2Protocol.tsx` and `stage2Protocol.ts` collide case-insensitively in imports; the real component is `Stage2ProtocolEditor.tsx` | Low | Delete the stub; never create files differing only by case |
| 19 | Protocol checks are keyword/number based (not semantic): can be gamed; unusual wording may be rejected | Medium | AI review (`/api/practice/review`) only runs when the Express/Netlify server is up; with plain Vite it 404s and only local checks are shown |
| 20 | Live ✓/◐ marks on evidence reveal whether an item counts as described — good for learning, a hint in an exam | Decision pending | Offered an "exam mode" without marks |
| 21 | Blank is in **Latin** Uzbek; the owner's 65-namuna sample is Cyrillic | Decision pending | Asked; switch `STATIC`, captions and labels if wanted |
| 22 | Single-line blank inputs clip long text on screen (print shows full text). If an item lies directly under the camera (e.g. pichoq at y≈88) the evidence card can still cover part of its pin (camera lat is clamped) | Low | |
| 23 | Print of the blank not browser-tested (opens a popup) | Low | |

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
| `components/route/Stage2Scene.tsx`, `stage2Data.ts` (+ `EVIDENCE_NOTES`), `ScenePlan.tsx`, `Stage2Debrief.tsx`, `Pano360.tsx`, `panoMath.ts` | Stage 2 inspection (360°) |
| `components/route/Stage2ProtocolEditor.tsx` | Stage 2 protocol workspace: scene pane + 65-namuna blank, EvidenceCard, NotebookPanel (session 2) |
| `components/route/stage2Protocol.ts` | Protocol data (people, conditions), fields/captions, `STATIC` template text, per-field checks, `runProtocolChecks`, `buildSample`, `itemStatus`, `measures`, `assembleText` (session 2) |
| `components/route/demoAutopass.ts` | Demo-only one-click stage completion (session 2) |
| `components/route/Stage2Protocol.tsx` | **Obsolete stub — delete** (see issue #18) |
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
  10. **Session 3 (2026-12-04 night):** `Layout.tsx`, `RouteView.tsx`, `Pano360.tsx`, `Stage2Scene.tsx`, `Stage2ProtocolEditor.tsx`, `Stage3Experts.tsx`, `routeStore.ts` (s3.sorted, s3.dec), `demoAutopass.ts` (stage 3 = sorted + accepted sample decision), new `stage3Qaror.ts`, `Stage3DecisionEditor.tsx`, `blankCss.ts`, `auth/AuthScreen.tsx`, `practice/PracticeView.tsx`, `HANDOVER.md`.
  9. **Session 2 (2026-12-04):** `stage2Data.ts` (EVIDENCE_NOTES), `stage2Protocol.ts` (new), `Stage2ProtocolEditor.tsx` (new), `Stage2Protocol.tsx` (stub to delete), `routeStore.ts` (s2p), `Stage2Scene.tsx`, `Stage2Debrief.tsx`, `RouteView.tsx` (stage-3 gate + demo button), `demoAutopass.ts` (new), `Pano360.tsx` (optional `focus`), `DashboardView.tsx` + `auth/ProfileView.tsx` (stage 2 done = protocol accepted), `HANDOVER.md`.
- **Session 2 verified:** `tsc --noEmit` clean (prototype folder not included in the cloud copy), `vite build` passes; check script: sample 100% in 8 variants, empty ≈6%, fabrication and false video caught; browser (built-in, emulated 1440×900): workspace, pins, card, camera focus, insert heading, live statuses, fullscreen/Esc, notebook tab, draft persistence, reject (23%) → accept (100%) → Namuna, demo autopass 1→2→3 (0 violations), demo button hidden for non-demo users. Test data cleaned (app opens on login page).
- **Verified (session 1):** `tsc` (only the 4 prototype errors) and `vite build` pass; browser-tested: auth flows, profile save/back button, all views lazy-load, stage 1 call, stage 2 static violation, plan validation, debrief, missed-evidence overlay.
- Test data was cleaned from the owner's browser (auth/route storage removed), so the app opens on the login page.

---

## 8. Latest task (exactly where we stopped)

### 8.-5 Session 8c (2026-12-05) — DONE: storage option C + item 3 restyle (§3.22). Next: owner review in browser; server adapter later if needed.

### 8.-4 Session 8 (2026-12-05) — stage 6 built (§3.20). Owner then asked for: install Claude Code skills (Superpowers, UI/UX Pro Max, Anthropic Frontend Design, Impeccable, Vercel Agent Skills, Emil Design Engineering, Anthropic Webapp Testing), CLAUDE.md skill routing, full audit + prioritized plan; ask before big changes.

### 8.-3 Session 7 (2026-12-04) — DONE: stage 5 parallel interrogation + official protocol blank + cadet-asked formal questions with −2 penalty (§3.19). Waiting for owner review in the browser (`npm run dev`).

### 8.-2 Session 6 (2026-12-04) — optimization pass DONE (no features removed)
- Bundle: `ROUTE_STAGES`/`READY_STAGES` moved to `routeStore.ts` (RouteView re-exports `ROUTE_STAGES`); Stage1–5 are `React.lazy` in RouteView with a Suspense skeleton. Main JS 885→455 kB (gzip 268→146).
- Assets: removed the `copy-unbundled-src-assets` vite plugin (it duplicated src/assets into dist/src, nothing referenced it); 9 hero JPGs re-encoded q80 progressive (6.8→1.3 MB, PSNR ≈37 dB). dist 22→9.4 MB, PWA precache 20.6→7.7 MB.
- Scripts: `dev` = `tsx watch server.ts` with real Vite HMR on the same HTTP server (set `DISABLE_HMR=true` to get the old WS-free stub); `start` = `tsx server.ts --prod` (flag = production mode, cross-platform); `check` = tsc + build + smoke; `clean` via node fs. Smoke test also covers /api/route/interrogate, /api/prosecutor/case-review, /api/voice/status.
- Deps: removed unused `autoprefixer`, `esbuild` (Netlify bundles functions with its own); `@types/three` → devDependencies.
- New: `CLAUDE.md` (agent guide), concise `README.md`, `.gitignore` extended, `TOZALASH.bat` (owner runs it: deletes unused `src/components/prototype`, Stage2Protocol.tsx stub, aistudio image_*.png/txt, dev-dist, bun.lock). `JONLI-REJIM.bat` now runs `npm run dev` on :3000 (previously bare vite on :5173 without /api → AI/voice did not work there).
- Voice on owner PC: voice-debug.log shows timeouts / `fetch failed` → the PC's Node cannot reach api.elevenlabs.io (network/proxy/firewall). Check `http://localhost:3000/api/voice/test`.

### 8.-1 Session 5 (2026-12-04) — DONE: stage 4 built (§3.16), stage 5 built (§3.17), stage-3 «tekshiruv materiali» wording fixed. Waiting for owner review; legal refs (JPK 321–336, JK 164, BHM) need lawyer check. Next: stage 6 «Ayblov xulosasi va prokuror tekshiruvi».

### 8.0 Session 3 (2026-12-04 night) — DONE
Owner requests in order (RU): evidence card covered the item → camera framing + compact card; remove scene texts; hide menu → finally liquid-glass logo drop on hover; 360° wheel only after click, fullscreen, scanner (neon, only evidence, nothing else changes); violations under the panorama; remove disclaimer lines; compact header (variant A chosen); compact stage-2 panels (progressive disclosure); compact protocol workspace; evidence card closes on outside click; **stage 3 = sorting → decision (cadet writes one, others auto) → conclusions; no "operational tasks" block** (owner declined it).
Open questions: should the scanner be limited (it reveals evidence locations); hide "Sxema 0/0" until first item; room names may be tight at 1440px in the protocol workspace; drag-and-drop not testable through the browser tool (click fallback verified; synthetic DragEvent drop verified).

### 8.1 Session 2 (2026-12-04) — DONE, waiting for owner feedback
Sequence of owner requests in this chat (RU):
1. "Read Project rules and HANDOVER" → done.
2. "Stage 2 must focus on writing the inspection protocol — how to do it most usefully?" → proposed plan; owner answered: score unaffected, unlimited attempts, sample after acceptance, invent plausible measurements.
3. Built v1 (3 free-text sections + notebook + dynamic checks).
4. "Demo profile: pass a stage with one click" → `demoAutopass.ts`.
5. "Protocol UI too complex; keep proportions and fonts like the sample (65-namuna scans)" → rebuilt as the official A4 blank with blanks + captions, errors highlighted in place.
6. "Student can't write without seeing the scene — workspace where he sees the scene and writes; clicking an item shows characteristics and measured distances; make it look awesome" → two-pane "Ish stoli" (§3.7).
7. "Save everything into HANDOVER" → this update.

**Open questions to the owner:** Cyrillic vs Latin blank (#21); exam mode without live ✓ marks (#20); delete stub `Stage2Protocol.tsx` (#18); manual push of all changes.

### 8.2 Session 1 task (still pending): images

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

1. **Owner review + manual push** of all unpushed work (§7). Don't push yourself. Owner deletes `src/components/route/Stage2Protocol.tsx` first.
2. Answer pending protocol questions (Cyrillic blank? exam mode?) and polish the workspace on owner feedback.
3. Reuse the 65-namuna blank engine (`bn-*` CSS, field checks, sample, workspace pattern) for **other procedural documents** in later stages (qaror on criminal case opening — stage 4, so‘roq bayonnomasi — stage 5, ekspertiza tayinlash qarori — stage 3).
4. **Finish the image task** (§8.2) after the owner chooses.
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
- (Session 3) Hidden desktop menu with the liquid-glass logo drop; compact route header with progress segments; click-to-capture wheel zoom; scanner = neon contours of evidence only; stage 3 order Saralash → Qaror → Xulosalar, decision mandatory before sending, no operational-tasks block.
- (Session 2) Stage 2 protocol: the 65-namuna blank look (A4, Times 14pt, captions), workspace layout (scene left, blank right), truthfulness checks (video, fabrication), unlimited attempts, score not affected, sample only after acceptance, stage 3 gated by acceptance. Demo autopass only for the demo account.

---

## 11. Working notes for a Claude session with this setup

- The owner's PC is reached through the Claude desktop app bridge (`mcp__remote-devices__*`): there is no shell on the PC, so files are edited in the cloud workspace and written back with `device_commit_files` (source must be under `/mnt/user-data/outputs/`). **Wait a few seconds after writing a file before committing it** — committing immediately has uploaded stale content before; verify sizes with `device_list_dir`.
- For a test build, copy the project `src` into a local folder with `node_modules` and run `npx vite build` / `npx tsc --noEmit -p .`.
- Browser checks: built-in browser tab on http://localhost:5173 (the dev server must be running via `JONLI-REJIM.bat`). Use `?view=...` or `window.__epoligonNavigate(view)`. Log in with the demo button. Clean test data afterwards (`epoligon-route-164-v1`, `epoligon-auth-v1`).
- Computer use on the PC is limited (Explorer and terminal at click tier); it was only needed for running the push `.bat`, which the owner now does manually.
- Report format required by the owner after each task: files changed · what changed · checks done · remaining problems. Keep answers short.
- (Session 2) **Windows is case-insensitive:** never create two files whose names differ only by case (`Stage2Protocol.tsx` vs `stage2Protocol.ts` broke import resolution risk). Claude has no shell on the PC (no `device_bash`), so it cannot delete or rename files there — ask the owner.
- (Session 2) Cloud build recipe that worked: stage `package.json`, `package-lock.json`, `tsconfig.json`, `vite.config.ts`, `index.html` and all of `src` (except `prototype/` and the big JPGs) → `npm ci --ignore-scripts` → create tiny placeholder JPGs for `src/assets/images/*.jpg` referenced by `visuals.ts` (do NOT commit them) → `npx tsc --noEmit -p .` and `npx vite build`. Commit back from `/mnt/user-data/outputs/…`, wait ~6 s before committing, use `expectedMtimeMs` for existing files.
- (Session 2) Fast browser testing: log in with the demo button, then write a crafted `epoligon-route-164-v1` JSON into localStorage (stage 2, `stage2Done:true`, seized items, team, kit) and reload to land on the protocol; fill fields via the native value setter + `input` event. The built-in browser pane is ~800px wide: use `resize_window` 1440×900 to see the 2-pane layout, reset to `desktop` afterwards. Remove `epoligon-route-164-v1` and `epoligon-auth-v1` when done.
