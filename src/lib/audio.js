/** Tiny Web Audio SFX — no asset files required */

let ctx

function getCtx() {
  if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)()
  return ctx
}

function tone(freq, duration, type = 'sine', gain = 0.08, when = 0) {
  const c = getCtx()
  const t0 = c.currentTime + when
  const osc = c.createOscillator()
  const g = c.createGain()
  osc.type = type
  osc.frequency.value = freq
  g.gain.setValueAtTime(gain, t0)
  g.gain.exponentialRampToValueAtTime(0.001, t0 + duration)
  osc.connect(g)
  g.connect(c.destination)
  osc.start(t0)
  osc.stop(t0 + duration)
}

export function playTick(muted) {
  if (muted) return
  try {
    tone(880, 0.06, 'triangle', 0.05)
  } catch {
    /* ignore */
  }
}

export function playCorrect(muted) {
  if (muted) return
  try {
    tone(523.25, 0.08, 'sine', 0.07)
    tone(659.25, 0.1, 'sine', 0.06, 0.07)
    tone(783.99, 0.12, 'sine', 0.05, 0.14)
  } catch {
    /* ignore */
  }
}

export function playWrong(muted) {
  if (muted) return
  try {
    tone(200, 0.15, 'sawtooth', 0.04)
    tone(150, 0.18, 'sawtooth', 0.03, 0.08)
  } catch {
    /* ignore */
  }
}

export function playReveal(muted) {
  if (muted) return
  try {
    tone(660, 0.05, 'sine', 0.04)
  } catch {
    /* ignore */
  }
}
