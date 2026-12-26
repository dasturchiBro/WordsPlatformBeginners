# VOCABVERSE

**Enter. Explore. Learn.**

An immersive 3D English vocabulary and grammar learning platform designed for Uzbek learners and their teacher, Amina.

## Current Status

**Phase 1 Complete — Ready for Vocabulary Image Upload.**

Upload all 26 original vocabulary list images into `images/` before extraction and final dataset import. No sample or invented vocabulary is used.

## Architecture Overview

- **Frontend:** React 19, TypeScript, Vite 8, Tailwind CSS v4 (dark-first design system)
- **3D Experience (Phase 6):** Interactive Learning Universe (Vocabulary Island, Grammar Kingdom, Challenge Arena, Memory Observatory, Achievement Hall) with graceful 2D/reduced-motion fallback
- **Backend & Persistence (Phase 3+):** Express API routes + persistent multi-user data layer (student/teacher roles, spaced repetition progress, assignments, analytics)
- **Vocabulary Ingestion Pipeline:** `scripts/vocab/extract.ts` using server-side `@google/genai` (`ai.interactions.create` with `gemini-helium`) for faithful multimodal extraction, traceability, duplicate detection, and verification reporting

## Directory Structure

```text
images/                  # Drop zone for the 26 original vocabulary images
data/vocabulary/
  raw/                   # Per-image raw extraction snapshots
  review/                # Flagged entries and duplicate groups for verification
  verified/              # Verified dataset, sets, and import summary
scripts/vocab/
  extract.ts             # Image extraction & verification pipeline
src/
  types/vocabverse.ts    # Shared domain types
  index.css              # Design tokens & reduced-motion baseline
  App.tsx                # Application entry shell
docs/
  TODO.md                # Phased implementation checklist
```

## Commands

```bash
npm run dev              # Run Vite development server on port 3000
npm run build            # Build production bundle
npm run lint             # TypeScript type-check (tsc --noEmit)
npm run vocab:extract    # Extract, verify, and stage vocabulary from images/
npm run vocab:extract -- --dry-run
npm run vocab:extract -- --single <filename>
```
