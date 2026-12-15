// A tiny event bus: systems announce what happened, the UI listens.
// Events so far: "day" and "month", both with the game state.

export function createBus() {
  const handlers = {};
  return {
    on(name, fn) { (handlers[name] = handlers[name] || []).push(fn); return () => this.off(name, fn); },
    off(name, fn) { handlers[name] = (handlers[name] || []).filter((h) => h !== fn); },
    emit(name, data) { (handlers[name] || []).slice().forEach((h) => h(data)); },
  };
}
