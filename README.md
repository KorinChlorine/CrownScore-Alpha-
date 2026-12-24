# CrownScore

A universal, precision competition judging and tabulation platform built with React and Vite, styled in a luxury black-and-purple glassmorphic interface.

## Highlights
- **Multi-Role Auth & Onboarding:** Sign up as a standard user and choose to **Host a Competition** or **Join as Contestant** via a competition join code, or log in directly as a **Judge** using a private access code (`?judge=CODE`).
- **Organizer Console:**
  - Rich editable competition details, custom cover banner upload / presets, join code control, and visibility toggles.
  - Multi-round & weighted criteria builder (inline editing + quick natural-language rule parser + Back-to-Zero final rounds).
  - Expandable Judgify-style results matrix with per-judge scores, criterion-by-criterion breakdowns, panel calibration averages, optional Z-Score normalization, audit log, CSV export, Print/PDF, and full-screen **Stage Podium Reveal**.
- **Judge Portal:** First-time judge profile setup, isolated ballot scoring (slider, direct numeric input, quick score pills), score edit history with reason tags, shortlist flagging, quick impression tags, structured remarks (strengths, growth notes, private notes, share toggle), and digital ballot certification.
- **Contestant Portal:** Profile editor with avatar upload, bio, submission title & link, join-by-code registration, rubric preview, and official verified score cards once published.
- **Email Dispatch Center:** Publish official score reports to contestants and ballot confirmation receipts to judges with live email previews and one-click mail app launch.

## Quick Start

```bash
npm install
npm run dev
```

## Production Build & Lint

```bash
npm run build
npm run lint
npm run preview
```

## Demo Access
- **Organizer:** `camille@crownscore.io` / `demo`
- **Contestant:** `maya.reyes@studio.co` / `demo`
- **Event Join Code:** `MRD-2026`
- **Judge Codes:** `JDG-101`, `JDG-204`, `JDG-309`
