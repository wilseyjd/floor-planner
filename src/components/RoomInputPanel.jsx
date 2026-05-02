import { useState, useEffect, useRef } from 'react';
import { formatFeet, panelPos } from '../utils/geometry';

export default function RoomInputPanel({ screenPos, draftFt, onConfirm, onCancel }) {
  const [name, setName] = useState('');
  const nameRef = useRef();

  useEffect(() => { nameRef.current?.focus(); }, []);

  const w = Math.abs(draftFt.w);
  const h = Math.abs(draftFt.h);
  const sqft = Math.round(w * h * 10) / 10;

  const handleConfirm = () => {
    if (!name.trim()) return;
    onConfirm({ name: name.trim(), ...draftFt, sqft });
  };

  const handleKey = (e) => {
    if (e.key === 'Enter') handleConfirm();
    if (e.key === 'Escape') onCancel();
  };

  const { left, top } = panelPos(screenPos.x, screenPos.y, 214, 160);

  return (
    <div style={{ ...s.panel, left, top }} onKeyDown={handleKey}>
      <div style={s.title}>Add Room</div>
      <div style={s.dims}>
        {formatFeet(w)} × {formatFeet(h)} = {sqft} sq ft
      </div>
      <input
        ref={nameRef}
        type="text"
        placeholder="Room name…"
        value={name}
        onChange={e => setName(e.target.value)}
        style={s.input}
      />
      <div style={s.actions}>
        <button style={{ ...s.btn, ...s.btnPrimary }} onClick={handleConfirm}>Add ↵</button>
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
    width: 210,
    boxShadow: '0 8px 24px rgba(0,0,0,0.5)',
    display: 'flex',
    flexDirection: 'column',
    gap: 8,
  },
  title: { fontSize: 13, fontWeight: 600, color: '#89b4fa' },
  dims: { fontSize: 12, color: '#a6e3a1' },
  input: {
    background: '#313244',
    border: '1px solid #45475a',
    borderRadius: 4,
    color: '#cdd6f4',
    padding: '5px 8px',
    fontSize: 13,
    outline: 'none',
  },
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
  btnPrimary: {
    background: '#89b4fa',
    color: '#1e1e2e',
    fontWeight: 600,
    border: 'none',
  },
};
