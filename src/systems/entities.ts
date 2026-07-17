import { Vector3 } from 'three'
import { GAME, PALETTE } from '../config/gameConfig'
import type { EffectEntity, EnemyEntity, EnemyType, ProjectileEntity } from '../types/game'

let nextId = 1
export const id = () => nextId++

export function makeProjectile(
  owner: 'player' | 'enemy',
  position: Vector3,
  velocity: Vector3,
  damage: number,
  secondary = false,
): ProjectileEntity {
  return { id: id(), owner, position: position.clone(), velocity: velocity.clone(), damage, radius: secondary ? 1.5 : 0.55, life: secondary ? 5 : 3.2, secondary }
}

export function makeEnemy(type: EnemyType, position: Vector3, wave: number): EnemyEntity {
  const config = GAME.enemies[type]
  const healthScale = 1 + Math.max(0, wave - 1) * (type === 'boss' ? 0.11 : 0.075)
  return {
    id: id(), type, position: position.clone(), velocity: new Vector3(),
    health: config.health * healthScale, maxHealth: config.health * healthScale,
    radius: config.radius, score: Math.round(config.score * (1 + wave * 0.04)),
    seed: Math.random() * 1000, lastShot: performance.now() / 1000 + Math.random() * 2,
    hitAt: -10,
  }
}

export function makeEffect(kind: EffectEntity['kind'], position: Vector3, scale = 1, color?: string): EffectEntity {
  return {
    id: id(), kind, position: position.clone(), scale,
    color: color ?? (kind === 'damage' ? PALETTE.coral : kind === 'explosion' ? PALETTE.amber : PALETTE.glacier),
    createdAt: performance.now() / 1000,
  }
}
