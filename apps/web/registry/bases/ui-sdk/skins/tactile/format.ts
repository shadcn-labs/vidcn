/** `1` → `1.0×`, `1.5` → `1.5×`, `0.75` → `0.75×`. One decimal unless the rate needs two. */
export const formatRate = (rate: number): string => {
  const text = Number.isInteger(rate * 10) ? rate.toFixed(1) : rate.toFixed(2);
  return `${text}×`;
};

/** Formats seconds as `m:ss`, or `h:mm:ss` from one hour. Unknown or negative times read `0:00`. */
export const formatTime = (seconds: number): string => {
  const total =
    Number.isFinite(seconds) && seconds > 0 ? Math.floor(seconds) : 0;
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor(total / 60) % 60;
  const secs = String(total % 60).padStart(2, "0");
  return hours > 0
    ? `${hours}:${String(minutes).padStart(2, "0")}:${secs}`
    : `${minutes}:${secs}`;
};

/** A boolean as a data attribute: present when true. */
export const flag = (value: boolean | undefined) => (value ? "" : undefined);

/** Runs a player request whose rejection (blocked autoplay, denied fullscreen) needs no handling. */
export const attempt = async (request: () => Promise<unknown> | undefined) => {
  try {
    await request();
  } catch {
    // The key stays usable; the viewer can press it again.
  }
};
