/**
 * Sound effects, synthesised with the Web Audio API: no audio files, so no
 * third-party assets or licences involved. Each host's sticker has its own
 * pitch, so picking up André, Jota or Back sounds slightly different.
 */
import type { MemberId } from '@/data/members'

const MUTE_KEY = 'falha:sfx-muted'
let ctx: AudioContext | null = null
const listeners = new Set<() => void>()

export function isMuted(): boolean {
  try {
    return localStorage.getItem(MUTE_KEY) === '1'
  } catch {
    return false
  }
}

export function setMuted(muted: boolean) {
  try {
    localStorage.setItem(MUTE_KEY, muted ? '1' : '0')
  } catch {
    // Private mode: the toggle just won't persist.
  }
  listeners.forEach((l) => l())
}

export function subscribeMuted(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

let bus: AudioNode | null = null

/**
 * Everything goes through one soft chain: a low-pass (no harsh highs), a short
 * generated reverb for air, and a gentle compressor so nothing pokes out.
 */
function output(a: AudioContext): AudioNode {
  if (bus) return bus
  const lowpass = a.createBiquadFilter()
  lowpass.type = 'lowpass'
  lowpass.frequency.value = 2600
  lowpass.Q.value = 0.5

  const comp = a.createDynamicsCompressor()
  comp.threshold.value = -24
  comp.ratio.value = 3
  comp.attack.value = 0.01
  comp.release.value = 0.2

  // Small room: a second of decaying noise, generated here (no audio files).
  const reverb = a.createConvolver()
  const len = Math.floor(a.sampleRate * 0.9)
  const ir = a.createBuffer(2, len, a.sampleRate)
  for (let c = 0; c < 2; c++) {
    const d = ir.getChannelData(c)
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 3
  }
  reverb.buffer = ir
  const wet = a.createGain()
  wet.gain.value = 0.22

  lowpass.connect(comp)
  lowpass.connect(reverb).connect(wet).connect(comp)
  comp.connect(a.destination)
  bus = lowpass
  return bus
}

function audio(): AudioContext | null {
  if (isMuted() || typeof window === 'undefined' || !('AudioContext' in window)) return null
  ctx ??= new AudioContext()
  if (ctx.state === 'suspended') void ctx.resume()
  return ctx
}

/** A soft sine note: rounded attack, long smooth tail. */
function note(a: AudioContext, opts: { from: number; to?: number; dur: number; gain: number; delay?: number; attack?: number }) {
  const t = a.currentTime + (opts.delay ?? 0)
  const attack = opts.attack ?? 0.02
  const osc = a.createOscillator()
  const g = a.createGain()
  osc.type = 'sine'
  osc.frequency.setValueAtTime(opts.from, t)
  if (opts.to) osc.frequency.exponentialRampToValueAtTime(opts.to, t + opts.dur * 0.6)
  g.gain.setValueAtTime(0, t)
  g.gain.linearRampToValueAtTime(opts.gain, t + attack)
  g.gain.setTargetAtTime(0, t + attack, opts.dur / 4)
  osc.connect(g).connect(output(a))
  osc.start(t)
  osc.stop(t + opts.dur + 0.3)
}

/** Each host's own key (a pentatonic-friendly set, so they sound good together). */
const PITCH: Record<string, number> = { andre: 523.25, jota: 587.33, falha: 440 }

/** How "good" a board spot is, 0–1 (top-right is 1). Kept for callers; the soft set ignores it. */
export function spotLevel(position: { x: number; y: number }): number {
  return (position.x + (1 - position.y)) / 2
}

export const sfx = {
  /** Picking a sticker up: a soft rising "bloop" in the host's key. */
  pick(member?: MemberId) {
    const a = audio()
    if (!a) return
    const base = PITCH[member ?? ''] ?? 523.25
    note(a, { from: base * 0.75, to: base, dur: 0.22, gain: 0.12, attack: 0.015 })
    note(a, { from: base * 1.5, dur: 0.3, gain: 0.04, delay: 0.04, attack: 0.03 })
  },
  /** Crossing into another cell while dragging: a barely-there tap. */
  tick(_level?: number) {
    const a = audio()
    if (!a) return
    note(a, { from: 1046.5, dur: 0.06, gain: 0.018, attack: 0.006 })
  },
  /** Dropping on the board: a warm low "thump" and a gentle two-note chime. */
  stamp(member?: MemberId, _level?: number) {
    const a = audio()
    if (!a) return
    const base = PITCH[member ?? ''] ?? 523.25
    note(a, { from: 180, to: 90, dur: 0.25, gain: 0.22, attack: 0.008 })
    note(a, { from: base, dur: 0.45, gain: 0.07, delay: 0.03 })
    note(a, { from: base * 1.5, dur: 0.6, gain: 0.05, delay: 0.1 })
  },
  /** A promise fulfilled: a soft thump and a slow, warm three-note rise. */
  complete() {
    const a = audio()
    if (!a) return
    note(a, { from: 160, to: 80, dur: 0.25, gain: 0.18, attack: 0.008 })
    ;[523.25, 659.25, 783.99].forEach((f, i) => note(a, { from: f, dur: i === 2 ? 0.9 : 0.4, gain: 0.07, delay: 0.06 + i * 0.09, attack: 0.02 }))
  },
  /** Taking a sticker off the board: a soft falling glide. */
  remove() {
    const a = audio()
    if (!a) return
    note(a, { from: 660, to: 330, dur: 0.35, gain: 0.08, attack: 0.02 })
  },
}
