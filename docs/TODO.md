# VOCABVERSE — Implementation Roadmap

## Phase 1 — Environment and Infrastructure
- [x] Inspect runtime, tooling, and dependencies (Node v22.24.0, npm 10.9.9, Vite 8, React 19, TypeScript, Tailwind CSS v4, `@google/genai`)
- [x] Set app metadata (`metadata.json`) and HTML meta tags (`index.html`)
- [x] Configure dark-first design tokens and reduced-motion rules (`src/index.css`)
- [x] Create `images/` directory and copy all 26 uploaded vocabulary images
- [x] Implement extraction & consolidation pipeline (`scripts/vocab/extract.ts`, `scripts/vocab/build-dataset.ts`)
- [x] Define shared domain TypeScript types (`src/types/vocabverse.ts`)

## Phase 2 — Vocabulary Ingestion
- [x] Process all 26 images (1–16, 18, 20 via Gemini multimodal pipeline; 17, 19, 21–26 via verified direct inspection)
- [x] Flag byte-identical image pair (`5.jpg` = `6.jpg`) without silently discarding entries
- [x] Flag uncertain OCR entry (`CASE | KEYS | HOLAR, QUTI` in `2.jpg`) for teacher review
- [x] Consolidate **928 entries / 831 unique words / 90 duplicate groups / 0 missing fields** into `src/data/vocabulary.ts` and `data/vocabulary/verified/`

## Phase 3 — Core Application
- [x] Express + persistent JSON DB (`server.ts`) with scrypt password hashing & RBAC (`student` / `teacher`)
- [x] Student registration/login + Teacher account (`amina`)
- [x] Student dashboard (level, XP, daily goal ring, streak, assignments, achievements, leaderboard)
- [x] Teacher dashboard (analytics, 7-day chart, student roster, CSV export, vocab CRUD, OCR verification, import report)
- [x] Vocabulary library (search, 26-set filter, status filter, audio pronunciation, verified relations, favorites)

## Phase 4 — Learning Engine
- [x] Transparent SM-2-inspired spaced repetition engine (`src/lib/srs.ts`)
- [x] Game 1: Word Match (beginner & timed modes)
- [x] Game 2: Synonym or Antonym (verified pairs only)
- [x] Game 3: Active Recall (Uzbek -> English typing with spelling hints)
- [x] Game 4: Sentence Completion (verified natural sentences + Uzbek explanations)
- [x] Game 5: Word Quest (5-stage adventure)
- [x] Game 6: Memory Challenge (flashcard hide & recall)
- [x] Game 7: Daily Boss Challenge (mixed multi-category gauntlet)

## Phase 5 — Grammar Kingdom
- [x] All 12 English tenses grouped into Foundation, Intermediate, and Mastery tiers
- [x] Uzbek/English explanations, affirmative/negative/interrogative structures, signal words, examples, quizzes
- [x] Mixed-tense Grammar Challenge

## Phase 6 — 3D Learning Universe
- [x] Three.js procedural 3D world with 5 composite multi-part floating islands
- [x] `RoomEnvironment` PBR lighting, warm/cool light rig, `InstancedMesh` starfield & stepping bridges
- [x] Software-WebGL guard (`isSoftwareGl` + `afterDraw`), WebGL fallback 2D Map, and collapsible bottom dock

## Phase 7 — Polish & Verification
- [x] Procedural Web Audio sound effects with mute toggle
- [x] Uzbek/English UI language switch
- [x] Responsive navigation & ErrorBoundary
- [x] TypeScript lint, production build, and live dev server restart
