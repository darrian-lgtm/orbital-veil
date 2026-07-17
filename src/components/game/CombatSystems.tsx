import { Html, Sparkles } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import { Group, MathUtils, Vector3 } from 'three'
import { GAME, PALETTE } from '../../config/gameConfig'
import { useGameStore } from '../../state/gameStore'
import { playerRuntime } from '../../state/runtime'
import { audio } from '../../systems/AudioManager'
import { id, makeEffect } from '../../systems/entities'
import type { EffectEntity, EnemyEntity, PickupEntity } from '../../types/game'

function damageEnemy(enemy: EnemyEntity, damage: number, hitPosition: Vector3) {
  const state = useGameStore.getState()
  const weakPointBonus = enemy.type === 'boss' && hitPosition.distanceTo(enemy.position.clone().add(new Vector3(0, 1.8, -6.4))) < 4.5 ? 1.8 : 1
  const finalDamage = damage * weakPointBonus
  const health = enemy.health - finalDamage
  state.addEffect(makeEffect('impact', hitPosition, enemy.type === 'boss' ? 1.8 : 0.9))
  if (state.damageNumbers) state.addEffect(makeEffect('damage', hitPosition.clone().add(new Vector3(0, 1.5, 0)), Math.round(finalDamage), weakPointBonus > 1 ? PALETTE.amber : PALETTE.bone))
  audio.impact()
  if (health <= 0) {
    state.removeEnemy(enemy.id)
    state.addScore(enemy.score)
    state.addEffect(makeEffect('explosion', enemy.position, enemy.type === 'boss' ? 9 : Math.max(2.2, enemy.radius * 0.9)))
    playerRuntime.shake = Math.max(playerRuntime.shake, enemy.type === 'boss' ? 1.2 : enemy.type === 'heavy' ? 0.5 : 0.18)
    audio.explosion(enemy.type === 'boss' || enemy.type === 'heavy')
    if (enemy.type !== 'boss' && Math.random() < 0.13) {
      state.addPickup({ id: id(), kind: Math.random() > 0.5 ? 'repair' : 'shield', position: enemy.position.clone() })
    }
  } else {
    enemy.velocity.add(hitPosition.clone().sub(enemy.position).normalize().multiplyScalar(-2.5))
    state.updateEnemy(enemy.id, { health, hitAt: performance.now() / 1000, velocity: enemy.velocity })
  }
}

function damagePlayer(damage: number) {
  const state = useGameStore.getState()
  const now = performance.now() / 1000
  if (now - playerRuntime.lastDamageAt < 0.28) return
  let shield = state.shield
  let hull = state.hull
  if (shield > 0) {
    const absorbed = Math.min(shield, damage)
    shield -= absorbed
    damage -= absorbed
  }
  if (damage > 0) hull = Math.max(0, hull - damage)
  state.setPlayerStat({ shield, hull })
  state.addEffect(makeEffect('impact', playerRuntime.position, 1.5, PALETTE.coral))
  playerRuntime.lastDamageAt = now
  playerRuntime.shake = Math.max(playerRuntime.shake, 0.42)
  audio.playerHit()
  if (hull <= 0) {
    state.addEffect(makeEffect('explosion', playerRuntime.position, 7, PALETTE.coral))
    state.gameOver()
    if (document.pointerLockElement) void document.exitPointerLock()
  }
}

export function CollisionSystem() {
  useFrame((_, rawDelta) => {
    const state = useGameStore.getState()
    if (state.phase !== 'playing') return
    const delta = Math.min(0.04, rawDelta)
    const remove = new Set<number>()

    for (const projectile of state.projectiles) {
      projectile.position.addScaledVector(projectile.velocity, delta)
      projectile.life -= delta
      if (projectile.life <= 0 || projectile.position.length() > GAME.arenaRadius * 1.35) {
        remove.add(projectile.id)
        continue
      }
      if (projectile.owner === 'player') {
        for (const enemy of state.enemies) {
          if (remove.has(projectile.id)) break
          if (projectile.position.distanceToSquared(enemy.position) < (projectile.radius + enemy.radius) ** 2) {
            remove.add(projectile.id)
            damageEnemy(enemy, projectile.damage, projectile.position)
            if (projectile.secondary) {
              for (const nearby of state.enemies) {
                if (nearby.id !== enemy.id && nearby.position.distanceTo(projectile.position) < GAME.secondary.splashRadius) {
                  damageEnemy(nearby, GAME.secondary.splashDamage, projectile.position)
                }
              }
            }
          }
        }
      } else if (projectile.position.distanceToSquared(playerRuntime.position) < (projectile.radius + 2.2) ** 2) {
        remove.add(projectile.id)
        damagePlayer(projectile.damage)
      }
    }
    if (remove.size) state.removeProjectiles(remove)

    for (const pickup of state.pickups) {
      if (pickup.position.distanceToSquared(playerRuntime.position) < 18) {
        if (pickup.kind === 'repair') state.setPlayerStat({ hull: Math.min(100, state.hull + 28) })
        else state.setPlayerStat({ shield: Math.min(100, state.shield + 45) })
        state.removePickup(pickup.id)
        audio.pickup()
      }
    }

    for (const enemy of state.enemies) {
      if (enemy.position.distanceToSquared(playerRuntime.position) < (enemy.radius + 2.1) ** 2) {
        const normal = playerRuntime.position.clone().sub(enemy.position).normalize()
        playerRuntime.velocity.addScaledVector(normal, 20)
        enemy.velocity.addScaledVector(normal, -12)
        damagePlayer(enemy.type === 'boss' ? 30 : 12)
      }
    }
  })
  return null
}

function Effect({ effect }: { effect: EffectEntity }) {
  const root = useRef<Group>(null)
  const removeEffect = useGameStore((state) => state.removeEffects)
  const life = effect.kind === 'explosion' ? 1.15 : effect.kind === 'damage' ? 0.75 : 0.34
  useFrame(() => {
    if (!root.current) return
    const age = performance.now() / 1000 - effect.createdAt
    if (age >= life) {
      removeEffect(new Set([effect.id]))
      return
    }
    const progress = age / life
    if (effect.kind === 'damage') root.current.position.y += 0.025
    else root.current.scale.setScalar(MathUtils.lerp(0.15, effect.scale, Math.sin(progress * Math.PI * 0.78)))
  })
  if (effect.kind === 'damage') {
    return (
      <group ref={root} position={effect.position}>
        <Html center className="damage-number" style={{ color: effect.color }}>{effect.scale}</Html>
      </group>
    )
  }
  return (
    <group ref={root} position={effect.position}>
      <mesh>
        <icosahedronGeometry args={[1, 1]} />
        <meshBasicMaterial color={effect.color} transparent opacity={effect.kind === 'explosion' ? 0.5 : 0.8} wireframe={effect.kind !== 'muzzle'} depthWrite={false} />
      </mesh>
      {effect.kind === 'explosion' && <Sparkles count={Math.round(14 + effect.scale * 4)} scale={3} size={4} speed={2.4} color={effect.color} />}
      <pointLight color={effect.color} intensity={effect.kind === 'explosion' ? 120 : 40} distance={effect.scale * 4 + 8} />
    </group>
  )
}

function Pickup({ pickup }: { pickup: PickupEntity }) {
  const root = useRef<Group>(null)
  useFrame(({ clock }) => {
    if (!root.current) return
    root.current.rotation.y += 0.02
    root.current.position.y = pickup.position.y + Math.sin(clock.elapsedTime * 2 + pickup.id) * 0.6
  })
  const color = pickup.kind === 'repair' ? '#71f5a5' : PALETTE.glacier
  return (
    <group ref={root} position={pickup.position}>
      <mesh><octahedronGeometry args={[1.15, 0]} /><meshStandardMaterial color={color} emissive={color} emissiveIntensity={2.2} /></mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[1.8, 0.08, 8, 28]} /><meshBasicMaterial color={color} /></mesh>
      <pointLight color={color} intensity={28} distance={10} />
    </group>
  )
}

export function EffectsSystem() {
  const effects = useGameStore((state) => state.effects)
  const pickups = useGameStore((state) => state.pickups)
  return <>{effects.map((effect) => <Effect key={effect.id} effect={effect} />)}{pickups.map((pickup) => <Pickup key={pickup.id} pickup={pickup} />)}</>
}
