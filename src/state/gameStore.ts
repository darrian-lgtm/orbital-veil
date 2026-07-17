import { create } from 'zustand'
import type { CameraMode, EffectEntity, EnemyEntity, GamePhase, PickupEntity, ProjectileEntity } from '../types/game'
import { resetPlayerRuntime } from './runtime'

interface GameState {
  phase: GamePhase
  score: number
  bestScore: number
  wave: number
  kills: number
  hull: number
  shield: number
  boost: number
  heat: number
  secondaryCooldown: number
  cameraMode: CameraMode
  muted: boolean
  simplified: boolean
  damageNumbers: boolean
  waveBanner: string
  enemies: EnemyEntity[]
  projectiles: ProjectileEntity[]
  effects: EffectEntity[]
  pickups: PickupEntity[]
  startGame: () => void
  setPhase: (phase: GamePhase) => void
  togglePause: () => void
  toggleMute: () => void
  toggleCamera: () => void
  setSimplified: (value: boolean) => void
  setDamageNumbers: (value: boolean) => void
  setPlayerStat: (stats: Partial<Pick<GameState, 'hull' | 'shield' | 'boost' | 'heat' | 'secondaryCooldown'>>) => void
  addScore: (value: number) => void
  setWave: (wave: number, banner?: string) => void
  setWaveBanner: (banner: string) => void
  addEnemy: (enemy: EnemyEntity) => void
  updateEnemy: (id: number, patch: Partial<EnemyEntity>) => void
  removeEnemy: (id: number) => void
  addProjectile: (projectile: ProjectileEntity) => void
  removeProjectiles: (ids: Set<number>) => void
  addEffect: (effect: EffectEntity) => void
  removeEffects: (ids: Set<number>) => void
  addPickup: (pickup: PickupEntity) => void
  removePickup: (id: number) => void
  gameOver: () => void
}

const savedBest = Number(localStorage.getItem('orbital-veil-best') ?? 0)

export const useGameStore = create<GameState>((set, get) => ({
  phase: 'menu',
  score: 0,
  bestScore: savedBest,
  wave: 0,
  kills: 0,
  hull: 100,
  shield: 100,
  boost: 100,
  heat: 0,
  secondaryCooldown: 0,
  cameraMode: 'chase',
  muted: false,
  simplified: false,
  damageNumbers: true,
  waveBanner: '',
  enemies: [],
  projectiles: [],
  effects: [],
  pickups: [],
  startGame: () => {
    resetPlayerRuntime()
    set({
      phase: 'playing', score: 0, wave: 0, kills: 0, hull: 100, shield: 100,
      boost: 100, heat: 0, secondaryCooldown: 0, waveBanner: 'VEIL BREACH',
      enemies: [], projectiles: [], effects: [], pickups: [],
    })
  },
  setPhase: (phase) => set({ phase }),
  togglePause: () => {
    const phase = get().phase
    if (phase === 'playing') set({ phase: 'paused' })
    if (phase === 'paused') set({ phase: 'playing' })
  },
  toggleMute: () => set((state) => ({ muted: !state.muted })),
  toggleCamera: () => set((state) => ({ cameraMode: state.cameraMode === 'chase' ? 'cockpit' : 'chase' })),
  setSimplified: (simplified) => set({ simplified }),
  setDamageNumbers: (damageNumbers) => set({ damageNumbers }),
  setPlayerStat: (stats) => set(stats),
  addScore: (value) => set((state) => ({ score: state.score + value, kills: state.kills + 1 })),
  setWave: (wave, waveBanner = `WAVE ${String(wave).padStart(2, '0')}`) => set({ wave, waveBanner }),
  setWaveBanner: (waveBanner) => set({ waveBanner }),
  addEnemy: (enemy) => set((state) => ({ enemies: [...state.enemies, enemy] })),
  updateEnemy: (id, patch) => set((state) => ({ enemies: state.enemies.map((enemy) => enemy.id === id ? { ...enemy, ...patch } : enemy) })),
  removeEnemy: (id) => set((state) => ({ enemies: state.enemies.filter((enemy) => enemy.id !== id) })),
  addProjectile: (projectile) => set((state) => ({ projectiles: [...state.projectiles, projectile] })),
  removeProjectiles: (ids) => set((state) => ({ projectiles: state.projectiles.filter((projectile) => !ids.has(projectile.id)) })),
  addEffect: (effect) => set((state) => ({ effects: [...state.effects, effect] })),
  removeEffects: (ids) => set((state) => ({ effects: state.effects.filter((effect) => !ids.has(effect.id)) })),
  addPickup: (pickup) => set((state) => ({ pickups: [...state.pickups, pickup] })),
  removePickup: (id) => set((state) => ({ pickups: state.pickups.filter((pickup) => pickup.id !== id) })),
  gameOver: () => {
    const score = get().score
    const bestScore = Math.max(get().bestScore, score)
    localStorage.setItem('orbital-veil-best', String(bestScore))
    set({ phase: 'gameover', bestScore })
  },
}))
