import { useState, useRef, useCallback } from 'react';
import Toolbar from './components/Toolbar';
import Canvas from './components/Canvas';
import { exportJSON, importJSON } from './utils/fileIO';
import { exportPDF } from './utils/pdf';
import './App.css';

const EMPTY_PLAN = { walls: [], rooms: [], openings: [] };

export default function App() {
  const [plan, setPlan] = useState(EMPTY_PLAN);
  const [tool, setTool] = useState('select');
  const [showSqft, setShowSqft] = useState(false);
  const [scale, setScale] = useState(20);
  const [selectedId, setSelectedId] = useState(null);
  const stageRef = useRef();

  const addWall = useCallback((wall) => {
    setPlan(p => ({ ...p, walls: [...p.walls, wall] }));
  }, []);

  const addRoom = useCallback((room) => {
    setPlan(p => ({ ...p, rooms: [...p.rooms, room] }));
  }, []);

  const addOpening = useCallback((opening) => {
    setPlan(p => ({ ...p, openings: [...p.openings, opening] }));
  }, []);

  const deleteSelected = useCallback(() => {
    if (!selectedId) return;
    setPlan(p => ({
      walls: p.walls.filter(w => w.id !== selectedId),
      rooms: p.rooms.filter(r => r.id !== selectedId),
      openings: p.openings.filter(o => o.id !== selectedId),
    }));
    setSelectedId(null);
  }, [selectedId]);

  const handleImport = useCallback(async (file) => {
    try {
      const loaded = await importJSON(file);
      setPlan(loaded);
      setSelectedId(null);
    } catch {
      alert('Could not load file — make sure it is a valid floor plan JSON.');
    }
  }, []);

  const handleClear = useCallback(() => {
    if (!confirm('Clear the entire plan?')) return;
    setPlan(EMPTY_PLAN);
    setSelectedId(null);
  }, []);

  return (
    <div className="app">
      <Toolbar
        tool={tool}
        setTool={setTool}
        showSqft={showSqft}
        setShowSqft={setShowSqft}
        scale={scale}
        setScale={setScale}
        onExportJSON={() => exportJSON(plan)}
        onImportJSON={handleImport}
        onExportPDF={() => exportPDF(stageRef)}
        onDelete={deleteSelected}
        hasSelection={!!selectedId}
        onClear={handleClear}
      />
      <Canvas
        plan={plan}
        tool={tool}
        scale={scale}
        showSqft={showSqft}
        selectedId={selectedId}
        setSelectedId={setSelectedId}
        onAddWall={addWall}
        onAddRoom={addRoom}
        onAddOpening={addOpening}
        setPlan={setPlan}
        stageRef={stageRef}
      />
    </div>
  );
}
