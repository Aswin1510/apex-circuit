import type { PointerEvent } from 'react';
import { game } from '../../core/Game';

type TouchKey = 'left' | 'right' | 'throttle' | 'brake' | 'handbrake';

function bindTouch(key: TouchKey) {
  const down = (event: PointerEvent<HTMLButtonElement>): void => {
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    game.input.setTouch(key, true);
  };
  const up = (event: PointerEvent<HTMLButtonElement>): void => {
    event.preventDefault();
    game.input.setTouch(key, false);
  };
  return {
    onPointerDown: down,
    onPointerUp: up,
    onPointerCancel: up,
    onPointerLeave: up,
    onContextMenu: (event: { preventDefault: () => void }) => event.preventDefault(),
  };
}

export function TouchControls() {
  return (
    <div className="touch-controls" aria-label="Touch driving controls">
      <div className="touch-cluster touch-cluster--steer">
        <button type="button" className="touch-btn" {...bindTouch('left')} aria-label="Steer left">
          ◀
        </button>
        <button type="button" className="touch-btn" {...bindTouch('right')} aria-label="Steer right">
          ▶
        </button>
      </div>
      <button type="button" className="touch-btn touch-btn--small" {...bindTouch('handbrake')} aria-label="Handbrake">
        HB
      </button>
      <div className="touch-cluster touch-cluster--pedals">
        <button type="button" className="touch-btn touch-btn--brake" {...bindTouch('brake')} aria-label="Brake">
          BRAKE
        </button>
        <button type="button" className="touch-btn touch-btn--gas" {...bindTouch('throttle')} aria-label="Throttle">
          GAS
        </button>
      </div>
    </div>
  );
}
