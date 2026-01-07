type Listener<T> = (state: T) => void;

export class SimpleStore<T> {
  private listeners = new Set<Listener<T>>();

  constructor(private state: T) {}

  get(): T {
    return this.state;
  }

  set(next: T): void {
    this.state = next;
    for (const l of this.listeners) l(this.state);
  }

  subscribe(listener: Listener<T>): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }
}
