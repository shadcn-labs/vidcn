export class FieldScope {
  #controller = new AbortController();
  #timers = new Set<number>();
  #frames = new Set<number>();

  get signal() {
    return this.#controller.signal;
  }

  observe(target: Node, options: MutationObserverInit, callback: MutationCallback) {
    const observer = new MutationObserver(callback);
    observer.observe(target, options);
    this.signal.addEventListener('abort', () => observer.disconnect(), { once: true });
  }

  timeout = (callback: () => void, delay = 0) => {
    const id = window.setTimeout(() => {
      this.#timers.delete(id);
      callback();
    }, delay);
    this.#timers.add(id);
    return id;
  };

  clearTimeout = (id: number) => {
    window.clearTimeout(id);
    this.#timers.delete(id);
  };

  frame = (callback: FrameRequestCallback) => {
    const id = window.requestAnimationFrame((time) => {
      this.#frames.delete(id);
      callback(time);
    });
    this.#frames.add(id);
    return id;
  };

  cancelFrame = (id: number) => {
    window.cancelAnimationFrame(id);
    this.#frames.delete(id);
  };

  dispose() {
    this.#controller.abort();
    for (const timer of this.#timers) window.clearTimeout(timer);
    for (const frame of this.#frames) window.cancelAnimationFrame(frame);
    this.#timers.clear();
    this.#frames.clear();
  }
}
