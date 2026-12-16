/** Stops one listener. Calling `remove` twice is harmless. */
export interface ListenerSubscription {
  remove: () => void
}
