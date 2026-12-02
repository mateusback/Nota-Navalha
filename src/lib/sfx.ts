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
  lowpass.frequency.value = 6000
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

interface NoteOptions {
  from: number
  to?: number
  dur: number
  gain: number
  delay?: number
  attack?: number
  /** Glide time to `to`, in seconds (default: most of the note). */
  glide?: number
}

/** A sine note: rounded attack, smooth exponential tail. */
function note(a: AudioContext, o: NoteOptions) {
  const t = a.currentTime + (o.delay ?? 0)
  const attack = o.attack ?? 0.01
  const osc = a.createOscillator()
  const g = a.createGain()
  osc.type = 'sine'
  osc.frequency.setValueAtTime(o.from, t)
  if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, t + (o.glide ?? o.dur * 0.6))
  g.gain.setValueAtTime(0, t)
  g.gain.linearRampToValueAtTime(o.gain, t + attack)
  g.gain.setTargetAtTime(0, t + attack, o.dur / 4)
  osc.connect(g).connect(output(a))
  osc.start(t)
  osc.stop(t + o.dur + 0.3)
}

/** A marimba-ish hit: the fundamental plus a bright partial that dies fast. Woody, round, satisfying. */
function mallet(a: AudioContext, freq: number, gain: number, delay = 0, dur = 0.5) {
  note(a, { from: freq, dur, gain, delay, attack: 0.003 })
  note(a, { from: freq * 4, dur: dur * 0.18, gain: gain * 0.35, delay, attack: 0.002 })
  note(a, { from: freq * 2, dur: dur * 0.35, gain: gain * 0.15, delay, attack: 0.002 })
}

/** A bubble pop: a quick downward chirp. */
function pop(a: AudioContext, gain = 0.16, delay = 0) {
  note(a, { from: 1100, to: 380, glide: 0.05, dur: 0.08, gain, delay, attack: 0.002 })
}

/** C major pentatonic over two octaves: any two notes sound good together. */
const SCALE = [261.63, 293.66, 329.63, 392, 440, 523.25, 587.33, 659.25, 783.99, 880, 1046.5]
const at = (level: number) => SCALE[Math.round(Math.min(1, Math.max(0, level)) * (SCALE.length - 1))]
const stepOf = (freq: number) => SCALE.indexOf(freq)

/** Each host's own note, so picking up André, Jota or Back sounds a little different. */
const PITCH: Record<string, number> = { andre: 523.25, jota: 659.25, falha: 392 }

/**
 * How "good" a board spot is, 0–1: top-right (Bom + Interessante) is 1.
 * Drives the pitch, so dragging toward a better grade climbs the scale.
 */
export function spotLevel(position: { x: number; y: number }): number {
  return (position.x + (1 - position.y)) / 2
}

export const sfx = {
  /** Picking a sticker up: a bubble pop and the host's note. */
  pick(member?: MemberId) {
    const a = audio()
    if (!a) return
    pop(a)
    mallet(a, PITCH[member ?? ''] ?? 523.25, 0.12, 0.03, 0.4)
  },
  /** Crossing into another cell while dragging: one note of the scale, higher for better grades. */
  tick(level = 0.5) {
    const a = audio()
    if (!a) return
    mallet(a, at(level), 0.05, 0, 0.22)
  },
  /** Dropping on the board: a soft thump, then a quick arpeggio rising to the cell's note. */
  stamp(_member?: MemberId, level = 0.5) {
    const a = audio()
    if (!a) return
    note(a, { from: 150, to: 55, glide: 0.12, dur: 0.2, gain: 0.25, attack: 0.003 })
    pop(a, 0.08)
    const top = Math.max(2, stepOf(at(level)))
    ;[top - 2, top - 1, top].forEach((i, n) => mallet(a, SCALE[i], 0.09 - n * 0.012 + (n === 2 ? 0.03 : 0), 0.04 + n * 0.055, n === 2 ? 0.8 : 0.3))
  },
  /** Taking a sticker off the board: the arpeggio falling away. */
  remove() {
    const a = audio()
    if (!a) return
    ;[6, 4, 2].forEach((i, n) => mallet(a, SCALE[i], 0.07 - n * 0.015, n * 0.06, 0.3))
    pop(a, 0.06, 0.15)
  },
}
