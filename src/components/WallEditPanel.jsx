import { useState, useEffect, useRef } from 'react';
import { cardinalAngle, wallEndpoint, wallLengthFt, wallAngleDeg, formatFeet, panelPos } from '../utils/geometry';

const CARDINALS = ['N', 'E', 'S', 'W'];

export default function WallEditPanel({ wall, screenPos, onUpdate, onDelete, onClose }) {
  const lenFt = wallLengthFt(wall);
  const angleDeg = wallAngleDeg(wall);

  const nearCardinal = CARDINALS.find(d => Math.abs(cardinalAngle(d) - angleDeg) < 5);

  const [length, setLength] = useState(String(Math.round(lenFt * 10) / 10));
  const [direction, setDirection] = useState(nearCardinal ?? 'E');
  const [customAngle, setCustomAngle] = useState(String(Math.round(angleDeg)));
  const [useCustom, setUseCustom] = useState(!nearCardinal);
  const lengthRef = useRef();

  useEffect(() => { lengthRef.current?.focus(); lengthRef.current?.select(); }, []);

  // Sync if a different wall gets selected
  useEffect(() => {
    const len = wallLengthFt(wall);
    const ang = wallAngleDeg(wall);
    const card = CARDINALS.find(d => Math.abs(cardinalAngle(d) - ang) < 5);
    setLength(String(Math.round(len * 10) / 10));
    setCustomAngle(String(Math.round(ang)));
    if (card) { setDirection(card); setUseCustom(false); }
    else setUseCustom(true);
  }, [wall.id]);

  const handleUpdate = () => {
    const len = parseFloat(length);
    if (!len || len <= 0) return;
    const angle = useCustom ? parseFloat(customAngle) || 0 : cardinalAngle(direction);
    const { x2, y2 } = wallEndpoint(wall.x1, wall.y1, len, angle);
    onUpdate(wall.id, { x1: wall.x1, y1: wall.y1, x2, y2 });
  };

  const handleKey = (e) => {
    if (e.key === 'Enter') handleUpdate();
    if (e.key === 'Escape') onClose();
  };

  const { left, top } = panelPos(screenPos.x, screenPos.y, 224, 300);

  return (
    <div style={{ ...s.panel, left, top }} onKeyDown={handleKey}>
      <div style={s.header}>
        <span style={s.title}>Edit Wall</span>
        <button style={s.closeBtn} onClick={onClose} title="Close">✕</button>
      </div>

      <div style={s.info}>
        Start: ({Math.round(wall.x1 * 10) / 10}′, {Math.round(wall.y1 * 10) / 10}′)
      </div>

      <div style={s.field}>
        <label style={s.lbl}>Length (ft)</label>
        <input
          ref={lengthRef}
          type="number" min="0.5" step="0.5"
          value={length}
          onChange={e => setLength(e.target.value)}
          style={s.input}
        />
        <span style={s.preview}>{formatFeet(parseFloat(length) || 0)}</span>
      </div>

      <div style={s.field}>
        <label style={s.lbl}>Direction</label>
        <div style={s.dirRow}>
          {CARDINALS.map(d => (
            <button
              key={d}
              style={{ ...s.dirBtn, ...(!useCustom && direction === d ? s.dirActive : {}) }}
              onClick={() => { setDirection(d); setUseCustom(false); }}
              tabIndex={-1}
            >
              {d}
            </button>
          ))}
        </div>
        <div style={s.customRow}>
          <input type="checkbox" id="editCustom" checked={useCustom}
            onChange={e => setUseCustom(e.target.checked)} />
          <label htmlFor="editCustom" style={s.lbl}>Custom °</label>
          <input
            type="number" min="0" max="359"
            value={customAngle} disabled={!useCustom}
            onChange={e => { setCustomAngle(e.target.value); setUseCustom(true); }}
            style={{ ...s.input, width: 60 }}
          />
        </div>
      </div>

      <div style={s.actions}>
        <button style={{ ...s.btn, ...s.btnPrimary }} onClick={handleUpdate}>Update ↵</button>
        <button style={s.btn} onClick={onClose}>Cancel</button>
      </div>

      <button style={s.deleteBtn} onClick={() => onDelete(wall.id)}>
        🗑 Delete Wall
      </button>
    </div>
  );
}

const s = {
  panel: {
    position: 'fixed', zIndex: 100,
    background: '#1e1e2e', border: '1px solid #45475a',
    borderRadius: 8, padding: 14, width: 224,
    boxShadow: '0 8px 24px rgba(0,0,0,0.5)',
    display: 'flex', flexDirection: 'column', gap: 10,
  },
  header: { display: 'flex', alignItems: 'center', justifyContent: 'space-between' },
  title: { fontSize: 13, fontWeight: 600, color: '#cba6f7' },
  closeBtn: {
    background: 'transparent', color: '#6c7086', fontSize: 14,
    padding: '0 4px', borderRadius: 4,
    ':hover': { color: '#cdd6f4' },
  },
  info: { fontSize: 11, color: '#585b70' },
  field: { display: 'flex', flexDirection: 'column', gap: 4 },
  lbl: { fontSize: 11, color: '#6c7086' },
  input: {
    background: '#313244', border: '1px solid #45475a',
    borderRadius: 4, color: '#cdd6f4',
    padding: '5px 8px', fontSize: 13, outline: 'none', width: '100%',
  },
  preview: { fontSize: 11, color: '#a6e3a1', alignSelf: 'flex-end' },
  dirRow: { display: 'flex', gap: 4 },
  dirBtn: {
    flex: 1, padding: '4px 0', borderRadius: 4,
    background: '#313244', color: '#cdd6f4',
    fontSize: 12, fontWeight: 600, border: '1px solid #45475a',
  },
  dirActive: { background: '#45475a', color: '#cba6f7', borderColor: '#cba6f7' },
  customRow: { display: 'flex', alignItems: 'center', gap: 6, marginTop: 2 },
  actions: { display: 'flex', gap: 6 },
  btn: {
    flex: 1, padding: '6px 0', borderRadius: 5,
    background: '#313244', color: '#cdd6f4',
    fontSize: 11, border: '1px solid #45475a',
  },
  btnPrimary: {
    background: '#cba6f7', color: '#1e1e2e',
    fontWeight: 600, border: 'none',
  },
  deleteBtn: {
    width: '100%', padding: '6px 0', borderRadius: 5,
    background: 'rgba(243,139,168,0.12)', color: '#f38ba8',
    fontSize: 11, border: '1px solid rgba(243,139,168,0.3)',
    marginTop: 2,
  },
};
