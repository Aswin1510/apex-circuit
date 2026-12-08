import { useGameStore } from '../../store/GameStore';

export function Toast() {
  const toast = useGameStore((state) => state.toast);
  if (!toast) return null;
  return (
    <div key={toast.id} className={`toast toast--${toast.tone}`} role="status">
      <span className="toast__bar" />
      {toast.text}
    </div>
  );
}
