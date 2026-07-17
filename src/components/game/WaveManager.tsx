import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import { Vector3 } from 'three'
import { useGameStore } from '../../state/gameStore'
import { playerRuntime } from '../../state/runtime'
import { audio } from '../../systems/AudioManager'
import { makeEnemy } from '../../systems/entities'
import type { EnemyType } from '../../types/game'

function spawnPosition(index: number, total: number, radius: number) {
  const angle = (index / Math.max(1, total)) * Math.PI * 2 + Math.random() * 0.5
  return playerRuntime.position.clone().add(new Vector3(
    Math.cos(angle) * radius,
    (Math.random() - 0.5) * 42,
    Math.sin(angle) * radius,
  ))
}

function composition(wave: number): EnemyType[] {
  if (wave % 5 === 0) return ['boss', ...Array.from({ length: Math.min(6, 2 + Math.floor(wave / 5)) }, () => 'scout' as const)]
  const enemies: EnemyType[] = []
  const count = Math.min(18, 3 + Math.floor(wave * 1.45))
  for (let index = 0; index < count; index++) {
    const roll = Math.random()
    if (wave >= 4 && roll > 0.86) enemies.push('heavy')
    else if (wave >= 3 && roll > 0.72) enemies.push('turret')
    else if (wave >= 2 && roll > 0.4) enemies.push('fighter')
    else enemies.push('scout')
  }
  return enemies
}

export function WaveManager() {
  const nextWaveAt = useRef(0)
  const lastWave = useRef(0)
  useFrame(() => {
    const state = useGameStore.getState()
    if (state.phase !== 'playing') return
    const now = performance.now() / 1000
    if (state.wave === 0 && lastWave.current !== 0) {
      lastWave.current = 0
      nextWaveAt.current = 0
    }
    if (state.enemies.length === 0) {
      if (!nextWaveAt.current) nextWaveAt.current = now + (state.wave === 0 ? 0.55 : 2.8)
      if (now >= nextWaveAt.current && lastWave.current === state.wave) {
        const wave = state.wave + 1
        const enemies = composition(wave)
        state.setWave(wave, wave % 5 === 0 ? `OMEGA SIGNAL · BOSS ${wave / 5}` : `WAVE ${String(wave).padStart(2, '0')}`)
        enemies.forEach((type, index) => state.addEnemy(makeEnemy(type, spawnPosition(index, enemies.length, type === 'boss' ? 118 : 72 + Math.random() * 35), wave)))
        audio.wave()
        lastWave.current = wave
        nextWaveAt.current = 0
        window.setTimeout(() => {
          if (useGameStore.getState().wave === wave) useGameStore.getState().setWaveBanner('')
        }, 2100)
      }
    } else {
      nextWaveAt.current = 0
      lastWave.current = state.wave
    }
  })
  return null
}
