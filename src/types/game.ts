import type { Vector3 } from 'three'

export type GamePhase = 'menu' | 'playing' | 'paused' | 'gameover'
export type EnemyType = 'scout' | 'fighter' | 'heavy' | 'turret' | 'boss'
export type ProjectileOwner = 'player' | 'enemy'
export type CameraMode = 'chase' | 'cockpit'

export interface EnemyEntity {
  id: number
  type: EnemyType
  position: Vector3
  velocity: Vector3
  health: number
  maxHealth: number
  radius: number
  score: number
  seed: number
  lastShot: number
  hitAt: number
  weakPoint?: Vector3
}

export interface ProjectileEntity {
  id: number
  owner: ProjectileOwner
  position: Vector3
  velocity: Vector3
  damage: number
  radius: number
  life: number
  secondary: boolean
}

export interface EffectEntity {
  id: number
  kind: 'impact' | 'explosion' | 'muzzle' | 'damage'
  position: Vector3
  color: string
  scale: number
  createdAt: number
}

export interface PickupEntity {
  id: number
  kind: 'repair' | 'shield'
  position: Vector3
}
