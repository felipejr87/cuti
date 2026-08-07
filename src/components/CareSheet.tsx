import { useRef, useState } from 'react';
import type { PointerEvent as ReactPointerEvent } from 'react';
import type { Action } from '../lib/petStats';
import './CareSheet.css';

const ACTIONS: { action: Action; label: string }[] = [
  { action: 'alimentar', label: '🍎 Alimentar' },
  { action: 'brincar', label: '🎾 Brincar' },
  { action: 'limpar', label: '🧼 Limpar' },
  { action: 'descansar', label: '💤 Descansar' },
];

const OPEN_SWIPE_THRESHOLD = 40;
const CLOSE_SWIPE_THRESHOLD = 60;

export function CareSheet({
  disabled,
  pending,
  onAction,
}: {
  disabled: boolean;
  pending: Action | null;
  onAction: (action: Action) => Promise<void>;
}) {
  const [open, setOpen] = useState(false);
  const dragStartY = useRef<number | null>(null);

  function handleTriggerPointerUp(e: ReactPointerEvent) {
    const startY = dragStartY.current;
    dragStartY.current = null;
    if (startY === null) return;
    const deltaY = startY - e.clientY;
    if (deltaY > OPEN_SWIPE_THRESHOLD || !open) setOpen(true);
  }

  function handleSheetPointerUp(e: ReactPointerEvent) {
    const startY = dragStartY.current;
    dragStartY.current = null;
    if (startY === null) return;
    const deltaY = e.clientY - startY;
    if (deltaY > CLOSE_SWIPE_THRESHOLD) setOpen(false);
  }

  async function handleAction(action: Action) {
    await onAction(action);
    window.setTimeout(() => setOpen(false), 1000);
  }

  return (
    <>
      <button
        type="button"
        className="care-sheet-trigger"
        aria-label="Abrir ações de cuidado"
        onPointerDown={(e) => (dragStartY.current = e.clientY)}
        onPointerUp={handleTriggerPointerUp}
      >
        ▲
      </button>

      <div className={`care-sheet-backdrop ${open ? 'care-sheet-backdrop--visible' : ''}`} onClick={() => setOpen(false)} />

      <div
        className={`care-sheet ${open ? 'care-sheet--open' : ''}`}
        onPointerDown={(e) => (dragStartY.current = e.clientY)}
        onPointerUp={handleSheetPointerUp}
      >
        <div className="care-sheet-handle" />
        <div className="care-sheet-actions">
          {ACTIONS.map(({ action, label }) => (
            <button
              key={action}
              type="button"
              className="care-sheet-action"
              disabled={disabled || pending !== null}
              onClick={() => handleAction(action)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
    </>
  );
}
