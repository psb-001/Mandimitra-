// Tracks every AudioContext the page creates (including the ElevenLabs SDK's own)
// so we can resume them inside a user tap. Mobile browsers start them "suspended".
const all: AudioContext[] = [];

const Native = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
if (Native && !(Native as unknown as { __tracked?: boolean }).__tracked) {
  class Tracked extends Native {
    constructor(opts?: AudioContextOptions) {
      super(opts);
      all.push(this);
    }
  }
  (Tracked as unknown as { __tracked: boolean }).__tracked = true;
  window.AudioContext = Tracked;
  (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext = Tracked;
}

/** Resume all audio and (re)start any paused <audio>. Call from a tap for it to work on phones. */
export function unlockAllAudio() {
  for (const c of all) if (c.state === "suspended") void c.resume().catch(() => {});
  document.querySelectorAll("audio").forEach((a) => {
    a.muted = false;
    a.volume = 1;
    if (a.paused && (a.srcObject || a.src)) void a.play().catch(() => {});
  });
}

/** True when the browser is still holding audio back (needs a tap). */
export function audioBlocked() {
  if (all.some((c) => c.state === "suspended")) return true;
  return [...document.querySelectorAll("audio")].some((a) => a.paused && !!a.srcObject);
}
