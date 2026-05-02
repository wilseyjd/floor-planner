export const SNAP_PX = 14;

export function uid() {
  return Math.random().toString(36).slice(2, 9);
}

export function snapToPoint(px, py, walls, scale) {
  for (const wall of walls) {
    const pts = [
      [wall.x1 * scale, wall.y1 * scale],
      [wall.x2 * scale, wall.y2 * scale],
    ];
    for (const [ex, ey] of pts) {
      if (Math.hypot(px - ex, py - ey) < SNAP_PX) return { x: ex / scale, y: ey / scale, snapped: true };
    }
  }
  return { x: px / scale, y: py / scale, snapped: false };
}

export function wallEndpoint(x1, y1, lengthFt, angleDeg) {
  const rad = (angleDeg * Math.PI) / 180;
  return {
    x2: x1 + lengthFt * Math.cos(rad),
    y2: y1 - lengthFt * Math.sin(rad),
  };
}

export function wallLengthFt(wall) {
  return Math.hypot(wall.x2 - wall.x1, wall.y2 - wall.y1);
}

export function wallAngleDeg(wall) {
  const rad = Math.atan2(-(wall.y2 - wall.y1), wall.x2 - wall.x1);
  return ((rad * 180) / Math.PI + 360) % 360;
}

export function pointOnWall(wall, t) {
  return {
    x: wall.x1 + t * (wall.x2 - wall.x1),
    y: wall.y1 + t * (wall.y2 - wall.y1),
  };
}

export function closestPointOnWall(wall, px, py, scale) {
  const ax = wall.x1 * scale, ay = wall.y1 * scale;
  const bx = wall.x2 * scale, by = wall.y2 * scale;
  const dx = bx - ax, dy = by - ay;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return { t: 0, dist: Math.hypot(px - ax, py - ay) };
  let t = ((px - ax) * dx + (py - ay) * dy) / lenSq;
  t = Math.max(0, Math.min(1, t));
  const cx = ax + t * dx, cy = ay + t * dy;
  return { t, dist: Math.hypot(px - cx, py - cy) };
}

export function formatFeet(ft) {
  if (ft == null || isNaN(ft)) return '';
  const totalInches = Math.round(ft * 12);
  const feet = Math.floor(totalInches / 12);
  const inches = totalInches % 12;
  if (inches === 0) return `${feet}'`;
  return `${feet}' ${inches}"`;
}

export function cardinalAngle(dir) {
  return { N: 90, S: 270, E: 0, W: 180 }[dir] ?? 0;
}

// Smart panel positioning — flips away from screen edges
export function panelPos(screenX, screenY, panelW, panelH, offset = 14) {
  let left = screenX + offset;
  let top = screenY + offset;
  if (left + panelW > window.innerWidth - 8) left = screenX - panelW - offset;
  if (top + panelH > window.innerHeight - 8) top = screenY - panelH - offset;
  return {
    left: Math.max(8, left),
    top: Math.max(8, top),
  };
}
