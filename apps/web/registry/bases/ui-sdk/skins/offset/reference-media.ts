const MEDIA_EVENTS = ["loadedmetadata", "loadeddata", "canplay", "seeked"];

/**
 * Resolves once `ready()` holds, checking now and on every media event.
 * Rejects on a media error or when `signal` aborts (cancelled or timed out).
 */
const waitFor = (
  video: HTMLVideoElement,
  signal: AbortSignal,
  ready: () => boolean,
  start?: () => void
) => {
  const { promise, resolve, reject } = Promise.withResolvers<true>();
  const listeners = new AbortController();
  const settle = (error?: unknown) => {
    listeners.abort();
    if (error) {
      reject(error);
    } else {
      resolve(true);
    }
  };
  const check = () => {
    if (signal.aborted) {
      settle(signal.reason);
    } else if (video.error) {
      settle(video.error);
    } else if (ready()) {
      settle();
    }
  };
  const options = { signal: listeners.signal };
  for (const name of [...MEDIA_EVENTS, "error"]) {
    video.addEventListener(name, check, options);
  }
  signal.addEventListener("abort", check, options);
  try {
    signal.throwIfAborted();
    start?.();
    check();
  } catch (error) {
    settle(error);
  }
  return promise;
};

/** Resolves on the next animation frame, so the seeked frame has painted. */
const nextFrame = (signal: AbortSignal) => {
  const { promise, resolve, reject } = Promise.withResolvers<true>();
  const listeners = new AbortController();
  const frame = requestAnimationFrame(() => {
    listeners.abort();
    resolve(true);
  });
  const abort = () => {
    listeners.abort();
    cancelAnimationFrame(frame);
    reject(signal.reason);
  };
  signal.addEventListener("abort", abort, { signal: listeners.signal });
  if (signal.aborted) {
    abort();
  }
  return promise;
};

/** Seek one paused reference surface. Never wait on rVFC for paused media. */
export const captureReference = async (
  video: HTMLVideoElement,
  target: number,
  signal: AbortSignal,
  timeoutMs = 15_000
): Promise<number> => {
  // Each step gets its own deadline, and stops as soon as the pin is replaced.
  const deadline = () =>
    AbortSignal.any([signal, AbortSignal.timeout(timeoutMs)]);

  signal.throwIfAborted();
  video.pause();
  // A new pin is also an explicit retry after a failed media request.
  if (video.error) {
    video.load();
  }
  if (video.readyState < 1) {
    await waitFor(
      video,
      deadline(),
      () => video.readyState >= 1,
      () => {
        // Do not restart an in-flight metadata fetch on every rapid repin.
        if (video.networkState === 0) {
          video.load();
        }
      }
    );
  }
  signal.throwIfAborted();
  const safeTarget =
    Number.isFinite(video.duration) && video.duration > 0
      ? Math.min(Math.max(0, target), Math.max(0, video.duration - 0.001))
      : Math.max(0, target);
  await waitFor(
    video,
    deadline(),
    () => !video.seeking && video.readyState >= 2,
    () => {
      if (Math.abs(video.currentTime - safeTarget) >= 0.002) {
        video.currentTime = safeTarget;
      }
    }
  );
  signal.throwIfAborted();
  // Keep the stable seeked + paint correctness boundary, with cancellation.
  await nextFrame(deadline());
  signal.throwIfAborted();
  video.pause();
  return safeTarget;
};
