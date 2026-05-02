# Floor Planner

A web-based floor plan designer built for designing a detached garage structure (30'×30' to 46'×50') with mixed-use spaces.

## Features

- Interactive 2D canvas for drawing walls, rooms, doors, and windows
- Exact dimension entry (feet) for precise placement
- Room labeling with square footage toggle
- Export/import plans as JSON
- PDF export via jsPDF
- Preset room shapes as shortcuts

## Spaces Supported

Garage bays, carport, bathroom, workshop, storage, gym, sunroom, hangout area — single story with attic storage only.

## Stack

- **React + Vite** — UI shell, toolbar, input panels
- **Konva.js / react-konva** — interactive 2D canvas
- **jsPDF** — PDF export

## Getting Started

```bash
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) in your browser.

## Usage

1. Use the **Wall** tool to draw walls by entering exact dimensions
2. Connect walls via endpoint snapping
3. Add **Doors** and **Windows** to walls
4. Label areas as **Rooms** and toggle square footage display
5. **Export** to save your plan as JSON or PDF

## Data Format

Plans are stored as a JSON-serializable object:

```json
{
  "walls":    [{ "id", "x1", "y1", "x2", "y2", "thickness" }],
  "rooms":    [{ "id", "name", "wallIds", "sqft" }],
  "openings": [{ "id", "type", "wallId", "position", "width" }]
}
```

All coordinates are in **real-world feet**, converted to canvas pixels at render time.
