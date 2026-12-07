// Small ZzFX-compatible procedural SFX helper: no audio assets or download required.
let context: AudioContext | undefined

export function zzfx(frequency = 220, duration = 0.09, volume = 0.08, type: OscillatorType = 'square'): void {
  context ??= new AudioContext()
  const oscillator = context.createOscillator()
  const gain = context.createGain()
  oscillator.type = type
  oscillator.frequency.setValueAtTime(frequency, context.currentTime)
  gain.gain.setValueAtTime(volume, context.currentTime)
  gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + duration)
  oscillator.connect(gain).connect(context.destination)
  oscillator.start()
  oscillator.stop(context.currentTime + duration)
}
