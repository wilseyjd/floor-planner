import { useRef } from 'react';

const TOOLS = [
  { id: 'select', label: 'Select', icon: '↖' },
  { id: 'wall',   label: 'Wall',   icon: '▬' },
  { id: 'room',   label: 'Room',   icon: '⬜' },
  { id: 'door',   label: 'Door',   icon: '🚪' },
  { id: 'window', label: 'Window', icon: '⬛' },
];

export default function Toolbar({
  tool, setTool,
  showSqft, setShowSqft,
  scale, setScale,
  onExportJSON, onImportJSON, onExportPDF,
  onDelete, onClear, hasSelection,
}) {
  const importRef = useRef();

  return (
    <div style={styles.bar}>
      <div style={styles.section}>
        <span style={styles.label}>TOOLS</span>
        {TOOLS.map(t => (
          <button
            key={t.id}
            title={t.label}
            style={{ ...styles.btn, ...(tool === t.id ? styles.btnActive : {}) }}
            onClick={() => setTool(t.id)}
          >
            <span style={styles.icon}>{t.icon}</span>
            <span>{t.label}</span>
          </button>
        ))}
      </div>

      <div style={styles.section}>
        <span style={styles.label}>VIEW</span>
        <div style={styles.row}>
          <span style={styles.smallLabel}>Scale</span>
          <select
            value={scale}
            onChange={e => setScale(Number(e.target.value))}
            style={styles.select}
          >
            <option value={10}>1ft = 10px</option>
            <option value={15}>1ft = 15px</option>
            <option value={20}>1ft = 20px</option>
            <option value={30}>1ft = 30px</option>
            <option value={40}>1ft = 40px</option>
          </select>
        </div>
        <button
          style={{ ...styles.btn, ...(showSqft ? styles.btnActive : {}) }}
          onClick={() => setShowSqft(v => !v)}
        >
          <span style={styles.icon}>㎡</span>
          <span>Sq Ft</span>
        </button>
      </div>

      <div style={styles.section}>
        <span style={styles.label}>FILE</span>
        <button style={styles.btn} onClick={onExportJSON}>
          <span style={styles.icon}>💾</span>
          <span>Save</span>
        </button>
        <button style={styles.btn} onClick={() => importRef.current.click()}>
          <span style={styles.icon}>📂</span>
          <span>Open</span>
        </button>
        <input
          ref={importRef}
          type="file"
          accept=".json"
          style={{ display: 'none' }}
          onChange={e => {
            const file = e.target.files[0];
            if (file) onImportJSON(file);
            e.target.value = '';
          }}
        />
        <button style={styles.btn} onClick={onExportPDF}>
          <span style={styles.icon}>🖨</span>
          <span>Export PDF</span>
        </button>
      </div>

      <div style={styles.section}>
        <span style={styles.label}>EDIT</span>
        {hasSelection && (
          <button style={{ ...styles.btn, ...styles.btnDanger }} onClick={onDelete}>
            <span style={styles.icon}>🗑</span>
            <span>Delete</span>
          </button>
        )}
        <button style={{ ...styles.btn, ...styles.btnDanger }} onClick={onClear}>
          <span style={styles.icon}>✕</span>
          <span>Clear All</span>
        </button>
      </div>

      <div style={{ ...styles.section, marginTop: 'auto' }}>
        <span style={{ ...styles.smallLabel, opacity: 0.4, fontSize: 10 }}>
          Middle-drag to pan · Scroll to zoom · ESC to cancel
        </span>
      </div>
    </div>
  );
}

const styles = {
  bar: {
    width: 120,
    minWidth: 120,
    background: '#181825',
    borderRight: '1px solid #313244',
    display: 'flex',
    flexDirection: 'column',
    gap: 0,
    padding: '8px 0',
    overflowY: 'auto',
    userSelect: 'none',
  },
  section: {
    display: 'flex',
    flexDirection: 'column',
    gap: 2,
    padding: '8px 8px',
    borderBottom: '1px solid #313244',
  },
  label: {
    fontSize: 9,
    fontWeight: 700,
    letterSpacing: '0.1em',
    color: '#6c7086',
    marginBottom: 4,
  },
  smallLabel: {
    fontSize: 11,
    color: '#6c7086',
  },
  btn: {
    display: 'flex',
    alignItems: 'center',
    gap: 6,
    padding: '6px 8px',
    borderRadius: 6,
    background: 'transparent',
    color: '#cdd6f4',
    fontSize: 12,
    transition: 'background 0.15s',
    textAlign: 'left',
    width: '100%',
  },
  btnActive: {
    background: '#313244',
    color: '#cba6f7',
  },
  btnDanger: {
    color: '#f38ba8',
  },
  icon: {
    fontSize: 14,
    width: 18,
    textAlign: 'center',
  },
  row: {
    display: 'flex',
    flexDirection: 'column',
    gap: 3,
  },
  select: {
    background: '#313244',
    color: '#cdd6f4',
    border: '1px solid #45475a',
    borderRadius: 4,
    padding: '3px 4px',
    fontSize: 11,
    width: '100%',
  },
};
