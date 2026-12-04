// js/core/bus.js : bus d'événements minimal entre modules (HUD, sons, niveaux).
const listeners = new Map();

export const bus = {
  on(type, fn) {
    if (!listeners.has(type)) listeners.set(type, new Set());
    listeners.get(type).add(fn);
    return () => listeners.get(type).delete(fn);
  },
  emit(type, payload) {
    (listeners.get(type) || []).forEach((fn) => fn(payload));
  },
};
