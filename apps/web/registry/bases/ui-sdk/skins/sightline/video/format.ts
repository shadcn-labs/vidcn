/** `m:ss`, or `h:mm:ss` from one hour. Unknown or negative times read `—:—`. */
export const formatTime = (time: number): string => {
  if (!Number.isFinite(time) || time < 0) {
    return "—:—";
  }
  const seconds = Math.floor(time);
  const tail = `${Math.floor(seconds / 60) % 60}:${String(seconds % 60).padStart(2, "0")}`;
  return seconds >= 3600
    ? `${Math.floor(seconds / 3600)}:${tail.padStart(5, "0")}`
    : tail;
};

/** A clock that reads `0:00` until the time is known. */
export const formatClock = (time: number): string =>
  formatTime(Number.isFinite(time) && time > 0 ? time : 0);

/** `m:ss.t`, to a tenth of a second, for loop points. */
export const formatPoint = (time: number): string => {
  if (!Number.isFinite(time) || time < 0) {
    return "—:—";
  }
  const tenths = Math.round(time * 10);
  return `${Math.floor(tenths / 600)}:${String(Math.floor(tenths / 10) % 60).padStart(2, "0")}.${tenths % 10}`;
};
