class AudioManager {
  private context?: AudioContext
  private master?: GainNode
  muted = false

  unlock() {
    if (!this.context) {
      this.context = new AudioContext()
      this.master = this.context.createGain()
      this.master.gain.value = this.muted ? 0 : 0.28
      this.master.connect(this.context.destination)
    }
    void this.context.resume()
  }

  setMuted(value: boolean) {
    this.muted = value
    if (this.master && this.context) {
      this.master.gain.setTargetAtTime(value ? 0 : 0.28, this.context.currentTime, 0.03)
    }
  }

  private tone(frequency: number, duration: number, type: OscillatorType, slide = 1, volume = 0.2) {
    if (!this.context || !this.master || this.muted) return
    const now = this.context.currentTime
    const oscillator = this.context.createOscillator()
    const gain = this.context.createGain()
    oscillator.type = type
    oscillator.frequency.setValueAtTime(frequency, now)
    oscillator.frequency.exponentialRampToValueAtTime(Math.max(30, frequency * slide), now + duration)
    gain.gain.setValueAtTime(volume, now)
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration)
    oscillator.connect(gain).connect(this.master)
    oscillator.start(now)
    oscillator.stop(now + duration)
  }

  primary() { this.tone(460, 0.08, 'sawtooth', 1.7, 0.11) }
  secondary() { this.tone(170, 0.42, 'sine', 3.4, 0.36) }
  impact() { this.tone(125, 0.08, 'square', 0.5, 0.1) }
  explosion(big = false) { this.tone(big ? 90 : 140, big ? 0.8 : 0.34, 'sawtooth', 0.22, big ? 0.5 : 0.25) }
  playerHit() { this.tone(74, 0.25, 'square', 0.7, 0.34) }
  wave() { this.tone(330, 0.45, 'sine', 2.8, 0.28) }
  pickup() { this.tone(520, 0.28, 'sine', 2.1, 0.2) }
  overheat() { this.tone(210, 0.35, 'square', 0.72, 0.18) }
}

export const audio = new AudioManager()
