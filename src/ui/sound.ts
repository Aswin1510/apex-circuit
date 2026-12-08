import { gameEvents } from '../core/EventBus';

export function uiClick(): void {
  gameEvents.emit('ui:sound', { kind: 'click' });
}

export function uiBack(): void {
  gameEvents.emit('ui:sound', { kind: 'back' });
}
