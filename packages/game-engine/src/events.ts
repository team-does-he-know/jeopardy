type AnyHandler<Events extends object> = (
  event: keyof Events,
  payload: Events[keyof Events],
) => void;

/** Minimal strongly-typed event emitter with no dependencies. */
export class TypedEmitter<Events extends object> {
  private anyListeners?: Set<AnyHandler<Events>>;
  private listeners: {
    [K in keyof Events]?: Set<(payload: Events[K]) => void>;
  } = {};

  /** Subscribe to an event. Returns an unsubscribe function. */
  on<K extends keyof Events>(
    event: K,
    handler: (payload: Events[K]) => void,
  ): () => void {
    let set = this.listeners[event];
    if (!set) {
      set = new Set();
      this.listeners[event] = set;
    }
    set.add(handler);
    return () => this.off(event, handler);
  }

  /** Subscribe for a single emission. */
  once<K extends keyof Events>(
    event: K,
    handler: (payload: Events[K]) => void,
  ): () => void {
    const off = this.on(event, (payload) => {
      off();
      handler(payload);
    });
    return off;
  }

  off<K extends keyof Events>(
    event: K,
    handler: (payload: Events[K]) => void,
  ): void {
    this.listeners[event]?.delete(handler);
  }

  /** Subscribe to every emitted event. Returns an unsubscribe function. */
  onAny(handler: AnyHandler<Events>): () => void {
    this.anyListeners ??= new Set();
    this.anyListeners.add(handler);
    return () => this.offAny(handler);
  }

  offAny(handler: AnyHandler<Events>): void {
    this.anyListeners?.delete(handler);
  }

  protected emit<K extends keyof Events>(event: K, payload: Events[K]): void {
    const set = this.listeners[event];
    if (set) {
      for (const handler of [...set]) handler(payload);
    }
    if (this.anyListeners) {
      for (const handler of [...this.anyListeners]) handler(event, payload);
    }
  }
}
