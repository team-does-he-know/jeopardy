export type EventCallback<TDetails> = (details: TDetails) => void;

export interface EventSubscription<TDetails> {
  readonly callback: EventCallback<TDetails>;

  [Symbol.dispose](): void;
}

export interface Event<TDetails> {
  dispatch(details: TDetails): void;

  subscribe(callback: EventCallback<TDetails>): EventSubscription<TDetails>;
}

export class SubscriptionExistsError extends Error {
  constructor(message: string, options?: ErrorOptions) {
    super(message, options);

    this.name = SubscriptionExistsError.name;
  }
}

export function makeEvent<TDetails>(): Event<TDetails> {
  const subscribers: Set<EventCallback<TDetails>> = new Set();

  return {
    dispatch(details) {
      for (const callback of subscribers) callback(details);
    },

    subscribe(callback) {
      if (subscribers.has(callback)) {
        throw new SubscriptionExistsError(
          `bad argument #0 to 'IEvent.subscribe' (function '${callback}' was already subscribed)`,
        );
      }

      subscribers.add(callback);

      return {
        callback,

        [Symbol.dispose]() {
          subscribers.delete(callback);
        },
      };
    },
  };
}
