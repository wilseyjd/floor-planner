import { useState, useRef, useCallback, useEffect } from 'react';
import { Stage, Layer, Line, Rect, Text, Circle, Arc, Group } from 'react-konva';
import {
  snapToPoint, wallLengthFt, wallAngleDeg,
  closestPointOnWall, pointOnWall, formatFeet, uid, SNAP_PX,
} from '../utils/geometry';
import WallInputPanel from './WallInputPanel';
import RoomInputPanel from './RoomInputPanel';
import OpeningInputPanel from './OpeningInputPanel';
import WallEditPanel from './WallEditPanel';
import ViewControls from './ViewControls';

const WALL_COLOR = '#cdd6f4';
const WALL_SELECTED = '#cba6f7';
const ROOM_FILL = 'rgba(137,180,250,0.08)';
const ROOM_STROKE = '#89b4fa';
const ROOM_SELECTED = 'rgba(137,180,250,0.2)';
const OPENING_HIT_PX = 20; // screen pixels

// Render a wall with door/window gaps
function WallSegments({ wall, openings, scale, isSelected, onClick }) {
  const wallOpenings = openings
    .filter(o => o.wallId === wall.id)
    .sort((a, b) => a.t - b.t);

  const color = isSelected ? WALL_SELECTED : WALL_COLOR;
  const sw = Math.max(wall.thickness * scale, 4);
  const lenFt = wallLengthFt(wall);
  const pts = (t1, t2) => {
    const a = pointOnWall(wall, t1);
    const b = pointOnWall(wall, t2);
    return [a.x * scale, a.y * scale, b.x * scale, b.y * scale];
  };

  if (wallOpenings.length === 0) {
    return (
      <Line
        points={[wall.x1 * scale, wall.y1 * scale, wall.x2 * scale, wall.y2 * scale]}
        stroke={color} strokeWidth={sw} lineCap="square"
        onClick={onClick} hitStrokeWidth={Math.max(sw, 14)}
      />
    );
  }

  const segs = [];
  let prev = 0;
  for (const op of wallOpenings) {
    const half = op.width / lenFt / 2;
    const t1 = Math.max(0, op.t - half);
    const t2 = Math.min(1, op.t + half);
    if (t1 > prev + 0.001) segs.push({ t1: prev, t2: t1, kind: 'wall' });
    segs.push({ t1, t2, kind: op.type, op });
    prev = t2;
  }
  if (prev < 0.999) segs.push({ t1: prev, t2: 1, kind: 'wall' });

  return (
    <>
      {segs.map((seg, i) => {
        if (seg.kind === 'wall') {
          return (
            <Line key={i} points={pts(seg.t1, seg.t2)}
              stroke={color} strokeWidth={sw} lineCap="square"
              onClick={onClick} hitStrokeWidth={Math.max(sw, 14)} />
          );
        }
        if (seg.kind === 'door') {
          return <DoorSymbol key={i} wall={wall} t1={seg.t1} t2={seg.t2} scale={scale} />;
        }
        if (seg.kind === 'window') {
          return <WindowSymbol key={i} wall={wall} t1={seg.t1} t2={seg.t2} scale={scale} sw={sw} />;
        }
        return null;
      })}
    </>
  );
}

function DoorSymbol({ wall, t1, t2, scale }) {
  const p1 = pointOnWall(wall, t1);
  const angle = wallAngleDeg(wall);
  const p2 = pointOnWall(wall, t2);
  const widthPx = Math.hypot((p2.x - p1.x) * scale, (p2.y - p1.y) * scale);
  return (
    <Group x={p1.x * scale} y={p1.y * scale} rotation={-angle}>
      <Line points={[0, 0, widthPx, 0]} stroke="#f9e2af" strokeWidth={2} dash={[4, 3]} />
      <Arc innerRadius={0} outerRadius={widthPx} angle={90} rotation={0}
        stroke="#f9e2af" strokeWidth={1.5} fill="rgba(249,226,175,0.07)" />
    </Group>
  );
}

function WindowSymbol({ wall, t1, t2, scale, sw }) {
  const p1 = pointOnWall(wall, t1);
  const angle = wallAngleDeg(wall);
  const p2 = pointOnWall(wall, t2);
  const widthPx = Math.hypot((p2.x - p1.x) * scale, (p2.y - p1.y) * scale);
  return (
    <Group x={p1.x * scale} y={p1.y * scale} rotation={-angle}>
      <Line points={[0, -sw * 0.4, widthPx, -sw * 0.4]} stroke="#89dceb" strokeWidth={sw * 0.25} />
      <Line points={[0, 0, widthPx, 0]} stroke="#89dceb" strokeWidth={sw} />
      <Line points={[0, sw * 0.4, widthPx, sw * 0.4]} stroke="#89dceb" strokeWidth={sw * 0.25} />
    </Group>
  );
}

export default function Canvas({
  plan, tool, scale, showSqft,
  selectedId, setSelectedId,
  onAddWall, onAddRoom, onAddOpening,
  setPlan, stageRef,
}) {
  const containerRef = useRef();
  const [size, setSize] = useState({ w: window.innerWidth - 120, h: window.innerHeight });

  // Stage transform
  const [stageScale, setStageScale] = useState(1);
  const [stagePos, setStagePos] = useState({ x: 60, y: 60 });
  const stagePosRef = useRef({ x: 60, y: 60 });
  const stageScaleRef = useRef(1);
  useEffect(() => { stagePosRef.current = stagePos; }, [stagePos]);
  useEffect(() => { stageScaleRef.current = stageScale; }, [stageScale]);

  // Wall drawing
  const wallStartRef = useRef(null);
  const [wallStart, setWallStart] = useState(null);
  const [wallPreview, setWallPreview] = useState(null);
  const [wallInputVisible, setWallInputVisible] = useState(false);
  const [wallInputPrefill, setWallInputPrefill] = useState(null);
  const [snapDot, setSnapDot] = useState(null); // { x, y } in feet for snap indicator

  // Room drawing
  const roomDraftStartRef = useRef(null);
  const [roomDraft, setRoomDraft] = useState(null);
  const roomDraftRef = useRef(null);
  const [roomInputVisible, setRoomInputVisible] = useState(false);
  const [roomInputPos, setRoomInputPos] = useState({ x: 0, y: 0 });

  // Opening
  const [openingTarget, setOpeningTarget] = useState(null);

  // Wall editing
  const [editPanelPos, setEditPanelPos] = useState(null); // { x, y } screen coords

  // Panning — middle mouse always; left-drag on background in select mode
  const panRef = useRef(null);       // middle mouse pan
  const leftPanRef = useRef(null);   // left-click-drag pan: { mx, my, pos, moved }
  const didLeftPanRef = useRef(false); // true if left drag turned into a pan (suppress click deselect)

  useEffect(() => {
    const obs = new ResizeObserver(([e]) =>
      setSize({ w: e.contentRect.width, h: e.contentRect.height })
    );
    if (containerRef.current) obs.observe(containerRef.current);
    return () => obs.disconnect();
  }, []);

  // Global ESC + Delete keys
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') {
        wallStartRef.current = null;
        setWallStart(null);
        setWallPreview(null);
        setWallInputVisible(false);
        setWallInputPrefill(null);
        setSnapDot(null);
        roomDraftStartRef.current = null;
        roomDraftRef.current = null;
        setRoomDraft(null);
        setRoomInputVisible(false);
        setOpeningTarget(null);
        setEditPanelPos(null);
      }
      if ((e.key === 'Delete' || e.key === 'Backspace') && selectedId && document.activeElement === document.body) {
        setPlan(p => ({
          walls: p.walls.filter(w => w.id !== selectedId),
          rooms: p.rooms.filter(r => r.id !== selectedId),
          openings: p.openings.filter(o => o.id !== selectedId),
        }));
        setSelectedId(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selectedId, setPlan, setSelectedId]);

  // Convert Konva stage pos → feet (with endpoint snapping)
  // evt is the native DOM event (for viewport-relative clientX/Y)
  const screenToFt = useCallback((stage, evt) => {
    const pos = stage.getPointerPosition();
    if (!pos) return null;
    const kx = (pos.x - stagePosRef.current.x) / stageScaleRef.current;
    const ky = (pos.y - stagePosRef.current.y) / stageScaleRef.current;
    const snapped = snapToPoint(kx, ky, plan.walls, scale);
    return { ...snapped, screenX: evt?.clientX ?? pos.x, screenY: evt?.clientY ?? pos.y, kx, ky };
  }, [plan.walls, scale]);

  // Convert feet → viewport px for fixed-positioned panels
  const ftToScreen = useCallback((xFt, yFt) => {
    const container = stageRef.current?.container();
    const rect = container?.getBoundingClientRect() ?? { left: 0, top: 0 };
    return {
      x: rect.left + xFt * scale * stageScaleRef.current + stagePosRef.current.x,
      y: rect.top + yFt * scale * stageScaleRef.current + stagePosRef.current.y,
    };
  }, [scale, stageRef]);

  const handleWheel = useCallback((e) => {
    e.evt.preventDefault();
    const stage = e.target.getStage();
    const pointer = stage.getPointerPosition();
    const factor = e.evt.deltaY < 0 ? 1.1 : 0.9;
    const newScale = Math.max(0.15, Math.min(8, stageScaleRef.current * factor));
    const mpTo = {
      x: (pointer.x - stagePosRef.current.x) / stageScaleRef.current,
      y: (pointer.y - stagePosRef.current.y) / stageScaleRef.current,
    };
    const newPos = { x: pointer.x - mpTo.x * newScale, y: pointer.y - mpTo.y * newScale };
    setStageScale(newScale);
    setStagePos(newPos);
  }, []);

  const zoomAt = useCallback((factor) => {
    const cx = size.w / 2, cy = size.h / 2;
    const newScale = Math.max(0.15, Math.min(8, stageScaleRef.current * factor));
    const mpTo = {
      x: (cx - stagePosRef.current.x) / stageScaleRef.current,
      y: (cy - stagePosRef.current.y) / stageScaleRef.current,
    };
    setStageScale(newScale);
    setStagePos({ x: cx - mpTo.x * newScale, y: cy - mpTo.y * newScale });
  }, [size]);

  const handleFitAll = useCallback(() => {
    if (plan.walls.length === 0 && plan.rooms.length === 0) {
      setStageScale(1);
      setStagePos({ x: 60, y: 60 });
      return;
    }
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (const w of plan.walls) {
      minX = Math.min(minX, w.x1, w.x2); minY = Math.min(minY, w.y1, w.y2);
      maxX = Math.max(maxX, w.x1, w.x2); maxY = Math.max(maxY, w.y1, w.y2);
    }
    for (const r of plan.rooms) {
      minX = Math.min(minX, r.x); minY = Math.min(minY, r.y);
      maxX = Math.max(maxX, r.x + r.w); maxY = Math.max(maxY, r.y + r.h);
    }
    const pad = 80;
    const planW = (maxX - minX) * scale || 1;
    const planH = (maxY - minY) * scale || 1;
    const fitScale = Math.min((size.w - pad * 2) / planW, (size.h - pad * 2) / planH, 4);
    setStageScale(fitScale);
    setStagePos({ x: pad - minX * scale * fitScale, y: pad - minY * scale * fitScale });
  }, [plan, scale, size]);

  const handleMouseDown = useCallback((e) => {
    // Middle mouse → pan (always)
    if (e.evt.button === 1) {
      panRef.current = { mx: e.evt.clientX, my: e.evt.clientY, pos: { ...stagePosRef.current } };
      e.evt.preventDefault();
      return;
    }
    if (e.evt.button !== 0) return;

    // Left-click-drag on canvas background → pan (all modes)
    if (e.target === e.target.getStage()) {
      didLeftPanRef.current = false;
      leftPanRef.current = { mx: e.evt.clientX, my: e.evt.clientY, pos: { ...stagePosRef.current } };
      // Don't return yet — tool-specific logic below still runs for quick clicks
    }

    const stage = e.target.getStage();
    const pt = screenToFt(stage, e.evt);
    if (!pt) return;

    setSnapDot(pt.snapped ? { x: pt.x, y: pt.y } : null);

    if (tool === 'wall') {
      if (!wallStartRef.current) {
        // First click: set start point and show panel
        const start = { x: pt.x, y: pt.y, screenX: pt.screenX, screenY: pt.screenY };
        wallStartRef.current = start;
        setWallStart(start);
        setWallPreview({ x: pt.x, y: pt.y });
        setWallInputVisible(true);
      }
      return;
    }

    if (tool === 'room') {
      roomDraftStartRef.current = { x: pt.x, y: pt.y };
      setRoomDraft({ x: pt.x, y: pt.y, w: 0, h: 0 });
      return;
    }

    if (tool === 'door' || tool === 'window') {
      // Find closest wall within threshold
      const hitKonvaPx = OPENING_HIT_PX / stageScaleRef.current;
      let best = null;
      let bestDist = hitKonvaPx;
      for (const wall of plan.walls) {
        const { t, dist } = closestPointOnWall(wall, pt.kx, pt.ky, scale);
        if (dist < bestDist) { best = { wallId: wall.id, t }; bestDist = dist; }
      }
      if (best) setOpeningTarget({ ...best, screenX: pt.screenX, screenY: pt.screenY });
      return;
    }
  }, [tool, plan.walls, scale, screenToFt]);

  const handleMouseMove = useCallback((e) => {
    // Middle mouse pan
    if (panRef.current) {
      const dx = e.evt.clientX - panRef.current.mx;
      const dy = e.evt.clientY - panRef.current.my;
      setStagePos({ x: panRef.current.pos.x + dx, y: panRef.current.pos.y + dy });
      return;
    }

    // Left-click-drag pan (activates after 5px of movement)
    if (leftPanRef.current) {
      const dx = e.evt.clientX - leftPanRef.current.mx;
      const dy = e.evt.clientY - leftPanRef.current.my;
      if (!didLeftPanRef.current && Math.hypot(dx, dy) > 5) {
        didLeftPanRef.current = true;
      }
      if (didLeftPanRef.current) {
        setStagePos({ x: leftPanRef.current.pos.x + dx, y: leftPanRef.current.pos.y + dy });
        const el = stageRef.current?.container();
        if (el) el.style.cursor = 'grabbing';
        return;
      }
    }

    const stage = e.target.getStage();
    const pt = screenToFt(stage, e.evt);
    if (!pt) return;

    setSnapDot(pt.snapped ? { x: pt.x, y: pt.y } : null);

    if (tool === 'wall' && wallStartRef.current && !wallInputVisible) {
      setWallPreview({ x: pt.x, y: pt.y });
    }

    if (tool === 'room' && roomDraftStartRef.current) {
      const sx = roomDraftStartRef.current.x;
      const sy = roomDraftStartRef.current.y;
      const draft = {
        x: Math.min(pt.x, sx), y: Math.min(pt.y, sy),
        w: Math.abs(pt.x - sx), h: Math.abs(pt.y - sy),
      };
      roomDraftRef.current = draft;
      setRoomDraft(draft);
    }
  }, [tool, wallInputVisible, screenToFt]);

  const handleMouseUp = useCallback((e) => {
    if (e.evt.button === 1) { panRef.current = null; return; }
    if (e.evt.button !== 0) return;

    // Clear left-pan state; if it was a pan don't process tool actions
    const wasPanning = didLeftPanRef.current;
    leftPanRef.current = null;
    didLeftPanRef.current = false;
    const el = stageRef.current?.container();
    if (el) el.style.cursor = '';
    if (wasPanning) return;

    if (tool === 'room' && roomDraftStartRef.current) {
      const draft = roomDraftRef.current;
      if (draft && (draft.w > 0.3 || draft.h > 0.3)) {
        setRoomInputPos({ x: e.evt.clientX, y: e.evt.clientY });
        setRoomInputVisible(true);
      } else {
        roomDraftStartRef.current = null;
        roomDraftRef.current = null;
        setRoomDraft(null);
      }
    }
  }, [tool]);

  const handleWallConfirm = useCallback(({ x1, y1, x2, y2, thickness }) => {
    onAddWall({ id: uid(), x1, y1, x2, y2, thickness });
    // Chain: next wall starts at end of this one
    const screen = ftToScreen(x2, y2);
    const next = { x: x2, y: y2, screenX: screen.x, screenY: screen.y };
    wallStartRef.current = next;
    setWallStart(next);
    setWallPreview({ x: x2, y: y2 });
    setWallInputPrefill(null);
    // Panel stays open for chaining
  }, [onAddWall, ftToScreen]);

  const handleWallCancel = useCallback(() => {
    wallStartRef.current = null;
    setWallStart(null);
    setWallPreview(null);
    setWallInputVisible(false);
    setWallInputPrefill(null);
    setSnapDot(null);
  }, []);

  const handleRoomConfirm = useCallback(({ name, x, y, w, h, sqft }) => {
    onAddRoom({ id: uid(), name, x, y, w, h, sqft });
    roomDraftStartRef.current = null;
    roomDraftRef.current = null;
    setRoomDraft(null);
    setRoomInputVisible(false);
  }, [onAddRoom]);

  const handleRoomCancel = useCallback(() => {
    roomDraftStartRef.current = null;
    roomDraftRef.current = null;
    setRoomDraft(null);
    setRoomInputVisible(false);
  }, []);

  const handleOpeningConfirm = useCallback((width) => {
    if (!openingTarget) return;
    onAddOpening({ id: uid(), type: tool, wallId: openingTarget.wallId, t: openingTarget.t, width });
    setOpeningTarget(null);
  }, [openingTarget, tool, onAddOpening]);

  const handleWallUpdate = useCallback((id, changes) => {
    setPlan(p => ({ ...p, walls: p.walls.map(w => w.id === id ? { ...w, ...changes } : w) }));
  }, [setPlan]);

  const handleWallDelete = useCallback((id) => {
    setPlan(p => ({
      walls: p.walls.filter(w => w.id !== id),
      rooms: p.rooms,
      openings: p.openings.filter(o => o.wallId !== id),
    }));
    setSelectedId(null);
    setEditPanelPos(null);
  }, [setPlan, setSelectedId]);

  // When a wall is clicked in select mode, position the edit panel at midpoint
  const handleWallClick = useCallback((wall, e) => {
    e.cancelBubble = true;
    setSelectedId(wall.id);
    if (tool === 'select') {
      const container = stageRef.current?.container();
      const rect = container?.getBoundingClientRect() ?? { left: 0, top: 0 };
      const mx = (wall.x1 + wall.x2) / 2 * scale * stageScaleRef.current + stagePosRef.current.x;
      const my = (wall.y1 + wall.y2) / 2 * scale * stageScaleRef.current + stagePosRef.current.y;
      setEditPanelPos({ x: rect.left + mx, y: rect.top + my });
    }
  }, [tool, scale, stageRef, setSelectedId]);

  // Endpoint drag: snap to nearby endpoints on release
  const handleEndpointDragEnd = useCallback((wallId, key, e) => {
    const kx = e.target.x() / scale;
    const ky = e.target.y() / scale;
    const threshFt = SNAP_PX / stageScaleRef.current / scale;
    let sx = kx, sy = ky;
    for (const w of plan.walls) {
      if (w.id === wallId) continue;
      for (const [ex, ey] of [[w.x1, w.y1], [w.x2, w.y2]]) {
        if (Math.hypot(kx - ex, ky - ey) < threshFt) { sx = ex; sy = ey; break; }
      }
    }
    e.target.position({ x: sx * scale, y: sy * scale });
    setPlan(p => ({
      ...p,
      walls: p.walls.map(w => w.id === wallId ? { ...w, [key + '1']: undefined, [key]: undefined, ...( key === 'x1y1' ? { x1: sx, y1: sy } : { x2: sx, y2: sy }) } : w),
    }));
  }, [plan.walls, scale, setPlan]);

  const handleP1DragEnd = useCallback((wallId, e) => {
    const kx = e.target.x() / scale;
    const ky = e.target.y() / scale;
    const threshFt = SNAP_PX / stageScaleRef.current / scale;
    let sx = kx, sy = ky;
    for (const w of plan.walls) {
      if (w.id === wallId) continue;
      for (const [ex, ey] of [[w.x1, w.y1], [w.x2, w.y2]]) {
        if (Math.hypot(kx - ex, ky - ey) < threshFt) { sx = ex; sy = ey; break; }
      }
    }
    e.target.position({ x: sx * scale, y: sy * scale });
    setPlan(p => ({ ...p, walls: p.walls.map(w => w.id === wallId ? { ...w, x1: sx, y1: sy } : w) }));
  }, [plan.walls, scale, setPlan]);

  const handleP2DragEnd = useCallback((wallId, e) => {
    const kx = e.target.x() / scale;
    const ky = e.target.y() / scale;
    const threshFt = SNAP_PX / stageScaleRef.current / scale;
    let sx = kx, sy = ky;
    for (const w of plan.walls) {
      if (w.id === wallId) continue;
      for (const [ex, ey] of [[w.x1, w.y1], [w.x2, w.y2]]) {
        if (Math.hypot(kx - ex, ky - ey) < threshFt) { sx = ex; sy = ey; break; }
      }
    }
    e.target.position({ x: sx * scale, y: sy * scale });
    setPlan(p => ({ ...p, walls: p.walls.map(w => w.id === wallId ? { ...w, x2: sx, y2: sy } : w) }));
  }, [plan.walls, scale, setPlan]);

  return (
    <div ref={containerRef} style={{ flex: 1, position: 'relative', overflow: 'hidden', background: '#13131f' }}>
      <Stage
        ref={stageRef}
        width={size.w} height={size.h}
        x={stagePos.x} y={stagePos.y}
        scaleX={stageScale} scaleY={stageScale}
        onWheel={handleWheel}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onClick={(e) => {
          if (didLeftPanRef.current) return; // suppress if was a pan drag
          if (e.target === e.target.getStage()) { setSelectedId(null); setEditPanelPos(null); }
        }}
      >
        {/* Rooms */}
        <Layer>
          {plan.rooms.map(room => (
            <Group key={room.id} onClick={(e) => { e.cancelBubble = true; setSelectedId(room.id); }}>
              <Rect
                x={room.x * scale} y={room.y * scale}
                width={room.w * scale} height={room.h * scale}
                fill={selectedId === room.id ? ROOM_SELECTED : ROOM_FILL}
                stroke={selectedId === room.id ? WALL_SELECTED : ROOM_STROKE}
                strokeWidth={1} dash={[6, 4]}
              />
              <Text
                x={room.x * scale + 6} y={room.y * scale + 6}
                text={room.name}
                fontSize={13 / stageScale}
                fill={ROOM_STROKE}
              />
              {showSqft && (
                <Text
                  x={room.x * scale + 6} y={room.y * scale + 22 / stageScale}
                  text={`${room.sqft} sq ft`}
                  fontSize={11 / stageScale}
                  fill="#a6e3a1"
                />
              )}
            </Group>
          ))}

          {/* Room draft */}
          {roomDraft && roomDraft.w > 0 && roomDraft.h > 0 && (
            <Rect
              x={roomDraft.x * scale} y={roomDraft.y * scale}
              width={roomDraft.w * scale} height={roomDraft.h * scale}
              fill="rgba(137,180,250,0.05)"
              stroke="#89b4fa" strokeWidth={1} dash={[4, 4]}
            />
          )}
        </Layer>

        {/* Walls */}
        <Layer>
          {plan.walls.map(wall => (
            <WallSegments
              key={wall.id} wall={wall} openings={plan.openings}
              scale={scale} isSelected={selectedId === wall.id}
              onClick={(e) => handleWallClick(wall, e)}
            />
          ))}

          {/* Endpoint drag handles for selected wall */}
          {tool === 'select' && (() => {
            const wall = plan.walls.find(w => w.id === selectedId);
            if (!wall) return null;
            const hr = 7 / stageScale;
            return (
              <>
                <Circle
                  x={wall.x1 * scale} y={wall.y1 * scale}
                  radius={hr} fill="#cba6f7" stroke="#1e1e2e" strokeWidth={2 / stageScale}
                  draggable
                  onMouseEnter={e => { e.target.getStage().container().style.cursor = 'move'; }}
                  onMouseLeave={e => { e.target.getStage().container().style.cursor = ''; }}
                  onDragEnd={(e) => handleP1DragEnd(wall.id, e)}
                />
                <Circle
                  x={wall.x2 * scale} y={wall.y2 * scale}
                  radius={hr} fill="#cba6f7" stroke="#1e1e2e" strokeWidth={2 / stageScale}
                  draggable
                  onMouseEnter={e => { e.target.getStage().container().style.cursor = 'move'; }}
                  onMouseLeave={e => { e.target.getStage().container().style.cursor = ''; }}
                  onDragEnd={(e) => handleP2DragEnd(wall.id, e)}
                />
              </>
            );
          })()}

          {/* Dimension labels on walls */}
          {plan.walls.map(wall => {
            const mx = (wall.x1 + wall.x2) / 2 * scale;
            const my = (wall.y1 + wall.y2) / 2 * scale;
            const len = wallLengthFt(wall);
            const angle = wallAngleDeg(wall);
            const rad = (angle * Math.PI) / 180;
            const offset = 12 / stageScale;
            return (
              <Text
                key={`d-${wall.id}`}
                x={mx + Math.sin(rad) * offset}
                y={my + Math.cos(rad) * offset}
                text={formatFeet(len)}
                fontSize={11 / stageScale}
                fill="#585b70"
                offsetX={16}
              />
            );
          })}

          {/* Wall preview line */}
          {wallStart && wallPreview && !wallInputVisible && (
            <Line
              points={[
                wallStart.x * scale, wallStart.y * scale,
                wallPreview.x * scale, wallPreview.y * scale,
              ]}
              stroke="#cba6f7" strokeWidth={4} dash={[6, 4]} lineCap="square"
            />
          )}

          {/* Start point dot */}
          {wallStart && (
            <Circle
              x={wallStart.x * scale} y={wallStart.y * scale}
              radius={5 / stageScale} fill="#cba6f7"
            />
          )}

          {/* Snap indicator ring */}
          {snapDot && (
            <Circle
              x={snapDot.x * scale} y={snapDot.y * scale}
              radius={8 / stageScale}
              stroke="#a6e3a1" strokeWidth={1.5 / stageScale} fill="transparent"
            />
          )}
        </Layer>
      </Stage>

      {/* Floating panels */}
      {wallInputVisible && wallStart && (
        <WallInputPanel
          screenPos={{ x: wallStart.screenX, y: wallStart.screenY }}
          startFt={{ x: wallStart.x, y: wallStart.y }}
          prefilledLength={wallInputPrefill?.length}
          prefilledAngle={wallInputPrefill?.angle}
          onConfirm={handleWallConfirm}
          onCancel={handleWallCancel}
        />
      )}

      {roomInputVisible && roomDraft && (
        <RoomInputPanel
          screenPos={roomInputPos}
          draftFt={roomDraft}
          onConfirm={handleRoomConfirm}
          onCancel={handleRoomCancel}
        />
      )}

      {openingTarget && (
        <OpeningInputPanel
          screenPos={{ x: openingTarget.screenX, y: openingTarget.screenY }}
          type={tool}
          onConfirm={handleOpeningConfirm}
          onCancel={() => setOpeningTarget(null)}
        />
      )}

      {/* Wall edit panel — shown when a wall is selected in select mode */}
      {tool === 'select' && editPanelPos && (() => {
        const wall = plan.walls.find(w => w.id === selectedId);
        if (!wall) return null;
        return (
          <WallEditPanel
            wall={wall}
            screenPos={editPanelPos}
            onUpdate={handleWallUpdate}
            onDelete={handleWallDelete}
            onClose={() => { setSelectedId(null); setEditPanelPos(null); }}
          />
        );
      })()}

      {/* View controls */}
      <ViewControls
        stageScale={stageScale}
        onZoomIn={() => zoomAt(1.2)}
        onZoomOut={() => zoomAt(1 / 1.2)}
        onReset={() => { setStageScale(1); setStagePos({ x: 60, y: 60 }); }}
        onFitAll={handleFitAll}
      />

      {/* Status hint */}
      <div style={statusBar}>
        {tool === 'wall' && !wallStart && 'Click to place wall start point'}
        {tool === 'wall' && wallStart && 'Enter dimensions · ESC to cancel · walls chain automatically'}
        {tool === 'room' && !roomDraft && 'Click and drag to draw a room rectangle'}
        {tool === 'door' && 'Click on a wall to place a door'}
        {tool === 'window' && 'Click on a wall to place a window'}
        {tool === 'select' && !selectedId && 'Click a wall or room to select'}
        {tool === 'select' && selectedId && 'Drag endpoints to reshape · Edit panel to change dimensions · Delete to remove'}
      </div>
    </div>
  );
}

const statusBar = {
  position: 'absolute',
  bottom: 12,
  left: '50%',
  transform: 'translateX(-50%)',
  background: 'rgba(24,24,37,0.9)',
  border: '1px solid #313244',
  borderRadius: 6,
  padding: '4px 14px',
  fontSize: 12,
  color: '#6c7086',
  pointerEvents: 'none',
  whiteSpace: 'nowrap',
};
