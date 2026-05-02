export default function ViewControls({ stageScale, onZoomIn, onZoomOut, onReset, onFitAll }) {
  const pct = Math.round(stageScale * 100);
  return (
    <div style={s.wrap}>
      <button style={s.btn} onClick={onFitAll} title="Fit all elements in view">⊞ Fit</button>
      <div style={s.divider} />
      <button style={s.btn} onClick={onZoomOut} title="Zoom out">−</button>
      <span style={s.pct}>{pct}%</span>
      <button style={s.btn} onClick={onZoomIn} title="Zoom in">+</button>
      <button style={s.btn} onClick={onReset} title="Reset to 100%">⊙</button>
    </div>
  );
}

const s = {
  wrap: {
    position: 'absolute', bottom: 12, right: 12,
    display: 'flex', alignItems: 'center', gap: 2,
    background: 'rgba(24,24,37,0.92)',
    border: '1px solid #313244', borderRadius: 7,
    padding: '3px 6px',
  },
  btn: {
    background: 'transparent', color: '#6c7086',
    padding: '3px 8px', borderRadius: 4,
    fontSize: 14, lineHeight: 1,
    transition: 'color 0.1s',
    ':hover': { color: '#cdd6f4' },
  },
  pct: {
    fontSize: 12, color: '#cdd6f4', minWidth: 38,
    textAlign: 'center', userSelect: 'none',
  },
  divider: {
    width: 1, height: 16, background: '#313244', margin: '0 4px',
  },
};
