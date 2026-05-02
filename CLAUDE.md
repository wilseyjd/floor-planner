# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

A web-based floor plan designer built to spec for designing a detached garage structure (30'x30' to 46'x50') with mixed-use spaces: garage bays, carport, bathroom, workshop, storage, gym, sunroom, and hangout area. Single story with attic storage only.

## Stack

- **React** (via Vite) — UI shell, toolbar, input panels
- **Konva.js / react-konva** — interactive 2D canvas layer (walls, rooms, doors, windows)
- **jsPDF** — PDF export
- **No backend** — persistence is file-based (export/import JSON)

## Commands

```bash
npm install        # install dependencies
npm run dev        # start dev server (Vite)
npm run build      # production build
npm run preview    # preview production build
```

## Architecture

The app is split into two primary layers:

**UI Layer (React)** — toolbar, side panels, dimension input fields, toggles. Manages global app state (selected tool, active element, room list, sq footage toggle).

**Canvas Layer (react-konva)** — renders all floor plan elements as Konva shapes. Handles pointer events for placing and selecting walls, doors, windows. Canvas state is kept in a single plan data structure (see below).

### Plan Data Structure

The core state is a JSON-serializable plan object — this is what gets exported/imported:

```json
{
  "walls": [{ "id", "x1", "y1", "x2", "y2", "thickness" }],
  "rooms":  [{ "id", "name", "wallIds", "sqft" }],
  "openings": [{ "id", "type", "wallId", "position", "width" }]
}
```

All coordinates are in **real-world feet**, converted to canvas pixels via a scale factor (pixels-per-foot) at render time. This keeps the data clean and dimension entry straightforward.

### Key Design Decisions

- **Numerical input is primary** — entering exact dimensions (e.g., "12 ft") places walls precisely. Click-and-drag is secondary.
- **No snap-to-grid** — walls connect via explicit endpoint snapping only (when close enough to an existing endpoint).
- **Square footage** — calculated per room, displayed as a toggle (off by default).
- **Wall-by-wall drawing** is the primary room creation method; preset rectangles are a nice-to-have shortcut.
- **No multi-floor support** — single story only.
