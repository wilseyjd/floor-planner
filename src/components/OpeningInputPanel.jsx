import { useState, useEffect, useRef } from 'react';
import { formatFeet, panelPos } from '../utils/geometry';

export default function OpeningInputPanel({ screenPos, type, onConfirm, onCancel }) {
  const [width, setWidth] = useState(type === 'door' ? '3' : '3');
  const inputRef = useRef();

  useEffect(() => {
    inputRef.current?.focus();
    inputRef.current?.select();
  }, []);

  const handleConfirm = () => {
    const w = parseFloat(width);
    if (!w || w <= 0) return;
    onConfirm(w);
  };

  const handleKey = (e) => {
    if (e.key === 'Enter') handleConfirm();
    if (e.key === 'Escape') onCancel();
  };

  const label = type === 'door' ? 'Door' : 'Window';
  const color = type === 'door' ? '#f9e2af' : '#89dceb';

  const { left, top } = panelPos(screenPos.x, screenPos.y, 194, 130);

  return (
    <div style={{ ...s.panel, left, top }} onKeyDown={handleKey}>
      <div style={{ ...s.title, color }}>{label} Width</div>
      <div style={s.row}>
        <input
          ref={inputRef}
          type="number"
          min="0.5"
          step="0.5"
          value={width}
          onChange={e => setWidth(e.target.value)}
          style={s.input}
        />
        <span style={s.unit}>ft</span>
        {parseFloat(width) > 0 && <span style={s.preview}>{formatFeet(parseFloat(width))}</span>}
      </div>
      <div style={s.actions}>
        <button style={{ ...s.btn, background: color, color: '#1e1e2e', fontWeight: 600, border: 'none' }} onClick={handleConfirm}>
          Place ↵
        </button>
        <button style={s.btn} onClick={onCancel}>Cancel</button>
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
    width: 190,
    boxShadow: '0 8px 24px rgba(0,0,0,0.5)',
    display: 'flex',
    flexDirection: 'column',
    gap: 8,
  },
  title: { fontSize: 13, fontWeight: 600 },
  row: { display: 'flex', alignItems: 'center', gap: 6 },
  input: {
    background: '#313244',
    border: '1px solid #45475a',
    borderRadius: 4,
    color: '#cdd6f4',
    padding: '5px 8px',
    fontSize: 13,
    width: 70,
    outline: 'none',
  },
  unit: { fontSize: 12, color: '#6c7086' },
  preview: { fontSize: 11, color: '#a6e3a1' },
  actions: { display: 'flex', gap: 6 },
  btn: {
    flex: 1,
    padding: '6px 0',
    borderRadius: 5,
    background: '#313244',
    color: '#cdd6f4',
    fontSize: 11,
    border: '1px solid #45475a',
  },
};
