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

function audio(): AudioContext | null {
  if (isMuted() || typeof window === 'undefined' || !('AudioContext' in window)) return null
  ctx ??= new AudioContext()
  if (ctx.state === 'suspended') void ctx.resume()
  return ctx
}

/** A short tone with a fast attack and exponential decay. */
function tone(a: AudioContext, opts: { from: number; to?: number; type?: OscillatorType; dur: number; gain: number; delay?: number }) {
  const t = a.currentTime + (opts.delay ?? 0)
  const osc = a.createOscillator()
  const g = a.createGain()
  osc.type = opts.type ?? 'sine'
  osc.frequency.setValueAtTime(opts.from, t)
  if (opts.to) osc.frequency.exponentialRampToValueAtTime(opts.to, t + opts.dur)
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(opts.gain, t + 0.008)
  g.gain.exponentialRampToValueAtTime(0.0001, t + opts.dur)
  osc.connect(g).connect(a.destination)
  osc.start(t)
  osc.stop(t + opts.dur + 0.02)
}

/** A burst of filtered noise: paper, tape, a stamp. */
function noise(a: AudioContext, opts: { dur: number; gain: number; freq: number; q?: number }) {
  const t = a.currentTime
  const buffer = a.createBuffer(1, Math.ceil(a.sampleRate * opts.dur), a.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length) ** 2
  const src = a.createBufferSource()
  src.buffer = buffer
  const filter = a.createBiquadFilter()
  filter.type = 'bandpass'
  filter.frequency.value = opts.freq
  filter.Q.value = opts.q ?? 1.2
  const g = a.createGain()
  g.gain.value = opts.gain
  src.connect(filter).connect(g).connect(a.destination)
  src.start(t)
}

const PITCH: Record<string, number> = { andre: 520, jota: 620, falha: 440 }

export const sfx = {
  /** Picking a sticker up: a rising "pop" in the host's pitch. */
  pick(member?: MemberId) {
    const a = audio()
    if (!a) return
    const base = PITCH[member ?? ''] ?? 520
    tone(a, { from: base, to: base * 1.9, type: 'triangle', dur: 0.12, gain: 0.16 })
    noise(a, { dur: 0.05, gain: 0.08, freq: 3500 })
  },
  /** Crossing into another cell while dragging: a soft tick. */
  tick() {
    const a = audio()
    if (!a) return
    tone(a, { from: 1800, type: 'sine', dur: 0.03, gain: 0.035 })
  },
  /** Dropping on the board: a stamp thud plus a little chime. */
  stamp(member?: MemberId) {
    const a = audio()
    if (!a) return
    const base = PITCH[member ?? ''] ?? 520
    tone(a, { from: 160, to: 60, type: 'sine', dur: 0.18, gain: 0.4 })
    noise(a, { dur: 0.09, gain: 0.22, freq: 900, q: 0.8 })
    tone(a, { from: base * 2, type: 'triangle', dur: 0.22, gain: 0.07, delay: 0.05 })
    tone(a, { from: base * 3, type: 'sine', dur: 0.25, gain: 0.04, delay: 0.09 })
  },
  /** Taking a sticker off the board: a falling swoosh. */
  remove() {
    const a = audio()
    if (!a) return
    tone(a, { from: 700, to: 220, type: 'triangle', dur: 0.2, gain: 0.1 })
    noise(a, { dur: 0.15, gain: 0.06, freq: 1800 })
  },
}
