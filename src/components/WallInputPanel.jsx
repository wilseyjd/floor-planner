import { useState, useEffect, useRef } from 'react';
import { cardinalAngle, wallEndpoint, formatFeet, panelPos } from '../utils/geometry';

const CARDINALS = ['N', 'E', 'S', 'W'];

export default function WallInputPanel({ screenPos, startFt, prefilledLength, prefilledAngle, onConfirm, onCancel }) {
  const [length, setLength] = useState(prefilledLength ?? '');
  const [direction, setDirection] = useState('E');
  const [customAngle, setCustomAngle] = useState(prefilledAngle != null ? String(Math.round(prefilledAngle)) : '0');
  const [useCustom, setUseCustom] = useState(false);
  const lengthRef = useRef();

  useEffect(() => {
    lengthRef.current?.focus();
    lengthRef.current?.select();
  }, []);

  useEffect(() => {
    if (prefilledLength != null) setLength(prefilledLength);
    if (prefilledAngle != null) {
      setCustomAngle(String(Math.round(prefilledAngle)));
      const nearCardinal = CARDINALS.find(d => Math.abs(cardinalAngle(d) - prefilledAngle) < 10);
      if (nearCardinal) { setDirection(nearCardinal); setUseCustom(false); }
      else setUseCustom(true);
    }
  }, [prefilledLength, prefilledAngle]);

  const handleConfirm = () => {
    const len = parseFloat(length);
    if (!len || len <= 0) return;
    const angle = useCustom ? parseFloat(customAngle) || 0 : cardinalAngle(direction);
    const { x2, y2 } = wallEndpoint(startFt.x, startFt.y, len, angle);
    onConfirm({ x1: startFt.x, y1: startFt.y, x2, y2, thickness: 0.5 });
  };

  const handleKey = (e) => {
    if (e.key === 'Enter') handleConfirm();
    if (e.key === 'Escape') onCancel();
  };

  const angle = useCustom ? parseFloat(customAngle) || 0 : cardinalAngle(direction);
  const previewLen = parseFloat(length);
  const preview = !isNaN(previewLen) && previewLen > 0 ? formatFeet(previewLen) : null;

  const { left, top } = panelPos(screenPos.x, screenPos.y, 224, 280);

  return (
    <div style={{ ...s.panel, left, top }} onKeyDown={handleKey}>
      <div style={s.title}>Place Wall</div>

      <div style={s.field}>
        <label style={s.lbl}>Length (ft)</label>
        <input
          ref={lengthRef}
          type="number"
          min="0.5"
          step="0.5"
          value={length}
          onChange={e => setLength(e.target.value)}
          style={s.input}
          placeholder="e.g. 12"
        />
        {preview && <span style={s.preview}>{preview}</span>}
      </div>

      <div style={s.field}>
        <label style={s.lbl}>Direction</label>
        <div style={s.dirRow}>
          {CARDINALS.map(d => (
            <button
              key={d}
              style={{ ...s.dirBtn, ...(!useCustom && direction === d ? s.dirBtnActive : {}) }}
              onClick={() => { setDirection(d); setUseCustom(false); }}
              tabIndex={-1}
            >
              {d}
            </button>
          ))}
        </div>
        <div style={s.customRow}>
          <input
            type="checkbox"
            id="customAngle"
            checked={useCustom}
            onChange={e => setUseCustom(e.target.checked)}
          />
          <label htmlFor="customAngle" style={s.lbl}>Custom °</label>
          <input
            type="number"
            min="0"
            max="359"
            value={customAngle}
            disabled={!useCustom}
            onChange={e => { setCustomAngle(e.target.value); setUseCustom(true); }}
            style={{ ...s.input, width: 60 }}
          />
        </div>
        <div style={s.angleHint}>0°=E · 90°=N · 180°=W · 270°=S</div>
      </div>

      <div style={s.actions}>
        <button style={{ ...s.btn, ...s.btnPrimary }} onClick={handleConfirm}>
          Place Wall ↵
        </button>
        <button style={s.btn} onClick={onCancel}>Cancel ESC</button>
      </div>
    </div>
  );
}

const s = {
  panel: {
    position: 'fixed',
    zIndex: 100,
    background: '#1e1e2e',
    border: '1px solid #45475a',
    borderRadius: 8,
    padding: 14,
    width: 220,
    boxShadow: '0 8px 24px rgba(0,0,0,0.5)',
    display: 'flex',
    flexDirection: 'column',
    gap: 10,
  },
  title: { fontSize: 13, fontWeight: 600, color: '#cba6f7' },
  field: { display: 'flex', flexDirection: 'column', gap: 4 },
  lbl: { fontSize: 11, color: '#6c7086' },
  input: {
    background: '#313244',
    border: '1px solid #45475a',
    borderRadius: 4,
    color: '#cdd6f4',
    padding: '5px 8px',
    fontSize: 13,
    width: '100%',
    outline: 'none',
  },
  preview: { fontSize: 11, color: '#a6e3a1', alignSelf: 'flex-end' },
  dirRow: { display: 'flex', gap: 4 },
  dirBtn: {
    flex: 1,
    padding: '4px 0',
    borderRadius: 4,
    background: '#313244',
    color: '#cdd6f4',
    fontSize: 12,
    fontWeight: 600,
    border: '1px solid #45475a',
  },
  dirBtnActive: {
    background: '#45475a',
    color: '#cba6f7',
    borderColor: '#cba6f7',
  },
  customRow: { display: 'flex', alignItems: 'center', gap: 6, marginTop: 2 },
  angleHint: { fontSize: 10, color: '#585b70' },
  actions: { display: 'flex', gap: 6, marginTop: 2 },
  btn: {
    flex: 1,
    padding: '6px 0',
    borderRadius: 5,
    background: '#313244',
    color: '#cdd6f4',
    fontSize: 11,
    border: '1px solid #45475a',
  },
  btnPrimary: {
    background: '#cba6f7',
    color: '#1e1e2e',
    fontWeight: 600,
    border: 'none',
  },
};
