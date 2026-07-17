import { Float, Sparkles } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import { Group, MathUtils, MeshStandardMaterial, Vector3 } from 'three'
import { GAME, PALETTE } from '../../config/gameConfig'
import { useGameStore } from '../../state/gameStore'
import { playerRuntime } from '../../state/runtime'
import { audio } from '../../systems/AudioManager'
import { makeProjectile } from '../../systems/entities'
import type { EnemyEntity } from '../../types/game'

const toPlayer = new Vector3()
const desired = new Vector3()
const tangent = new Vector3()
const UP = new Vector3(0, 1, 0)

function EnemyShell({ enemy }: { enemy: EnemyEntity }) {
  const common = { roughness: 0.32, metalness: 0.78 }
  if (enemy.type === 'scout') {
    return (
      <group>
        <mesh rotation={[Math.PI / 2, 0, 0]} scale={[1, 1.5, 0.5]}><octahedronGeometry args={[1.6, 0]} /><meshStandardMaterial color="#ff6f7d" emissive="#5b0f21" emissiveIntensity={0.5} {...common} /></mesh>
        <mesh position={[0, 0, -1.7]}><coneGeometry args={[0.42, 1.5, 10]} /><meshBasicMaterial color={PALETTE.coral} /></mesh>
      </group>
    )
  }
  if (enemy.type === 'fighter') {
    return (
      <group>
        <mesh scale={[2.5, 0.48, 1.6]}><octahedronGeometry args={[1.4, 0]} /><meshStandardMaterial color="#747c9d" emissive="#21294d" emissiveIntensity={0.5} {...common} /></mesh>
        <mesh position={[-2.2, 0, 0.2]} rotation={[0, 0, 0.2]}><boxGeometry args={[2.7, 0.2, 0.8]} /><meshStandardMaterial color="#454c70" {...common} /></mesh>
        <mesh position={[2.2, 0, 0.2]} rotation={[0, 0, -0.2]}><boxGeometry args={[2.7, 0.2, 0.8]} /><meshStandardMaterial color="#454c70" {...common} /></mesh>
        <mesh position={[0, 0.35, -0.7]}><sphereGeometry args={[0.44, 14, 10]} /><meshBasicMaterial color={PALETTE.coral} /></mesh>
      </group>
    )
  }
  if (enemy.type === 'heavy') {
    return (
      <group>
        <mesh scale={[1.35, 0.75, 2.1]}><dodecahedronGeometry args={[2.7, 0]} /><meshStandardMaterial color="#4e5571" emissive="#25182e" emissiveIntensity={0.35} {...common} /></mesh>
        {[-1, 1].map((side) => <mesh key={side} position={[side * 3.5, 0, 0]}><boxGeometry args={[2.4, 1.2, 3.4]} /><meshStandardMaterial color="#333951" {...common} /></mesh>)}
        <mesh position={[0, 0, -4.4]}><cylinderGeometry args={[0.75, 1.2, 2.4, 12]} /><meshStandardMaterial color={PALETTE.coral} emissive={PALETTE.coral} emissiveIntensity={2.4} /></mesh>
      </group>
    )
  }
  if (enemy.type === 'turret') {
    return (
      <Float speed={0.5} rotationIntensity={0.2} floatIntensity={0.4}>
        <mesh><icosahedronGeometry args={[3.3, 1]} /><meshStandardMaterial color="#474e68" {...common} /></mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[4.2, 0.28, 8, 32]} /><meshStandardMaterial color="#706789" {...common} /></mesh>
        <mesh position={[0, 0, -3.6]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.45, 0.7, 2.7, 10]} /><meshStandardMaterial color="#aab0c5" {...common} /></mesh>
        <pointLight color={PALETTE.coral} intensity={35} distance={14} />
      </Float>
    )
  }
  return (
    <group>
      <mesh scale={[1.6, 0.62, 1]}><dodecahedronGeometry args={[7.5, 1]} /><meshStandardMaterial color="#3e465f" emissive="#26152d" emissiveIntensity={0.5} {...common} /></mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[10.5, 0.75, 12, 40]} /><meshStandardMaterial color="#6b5b7d" metalness={0.9} roughness={0.22} /></mesh>
      {[-1, 1].map((side) => (
        <group key={side} position={[side * 8.2, 0, -1.2]}>
          <mesh><octahedronGeometry args={[2.8, 0]} /><meshStandardMaterial color="#7b6688" {...common} /></mesh>
          <mesh position={[0, 0, -2.2]}><sphereGeometry args={[0.9, 16, 12]} /><meshStandardMaterial color={PALETTE.coral} emissive={PALETTE.coral} emissiveIntensity={4} /></mesh>
        </group>
      ))}
      <mesh position={[0, 1.8, -6.4]}><sphereGeometry args={[1.65, 20, 14]} /><meshStandardMaterial color={PALETTE.amber} emissive={PALETTE.coral} emissiveIntensity={3.5} /></mesh>
      <Sparkles count={38} scale={[24, 8, 18]} size={2.2} color={PALETTE.coral} speed={0.45} />
    </group>
  )
}

function EnemyUnit({ enemy }: { enemy: EnemyEntity }) {
  const root = useRef<Group>(null)
  const material = useRef<MeshStandardMaterial>(null)

  useFrame((_, rawDelta) => {
    if (!root.current || useGameStore.getState().phase !== 'playing') return
    const delta = Math.min(0.04, rawDelta)
    const now = performance.now() / 1000
    const config = GAME.enemies[enemy.type]
    toPlayer.copy(playerRuntime.position).sub(enemy.position)
    const distance = toPlayer.length()
    const direction = toPlayer.normalize()
    tangent.crossVectors(direction, UP).normalize().multiplyScalar(Math.sin(now * (enemy.type === 'scout' ? 2.2 : 0.8) + enemy.seed))
    desired.set(0, 0, 0)

    if (enemy.type === 'scout') {
      desired.addScaledVector(direction, distance > 15 ? 1 : -0.45).addScaledVector(tangent, 1.25)
    } else if (enemy.type === 'fighter') {
      desired.addScaledVector(direction, distance > 34 ? 1 : distance < 20 ? -0.8 : 0).addScaledVector(tangent, 0.85)
    } else if (enemy.type === 'heavy') {
      desired.addScaledVector(direction, distance > 52 ? 1 : -0.12).addScaledVector(tangent, 0.24)
    } else if (enemy.type === 'boss') {
      desired.addScaledVector(direction, distance > 65 ? 1 : distance < 42 ? -0.5 : 0).addScaledVector(tangent, 0.7)
    } else {
      desired.addScaledVector(tangent, 0.08)
    }

    const aggression = 1 + Math.max(0, useGameStore.getState().wave - 1) * 0.025
    const healthAggression = enemy.type === 'boss' ? 1.55 - (enemy.health / enemy.maxHealth) * 0.55 : 1
    enemy.velocity.lerp(desired.normalize().multiplyScalar(config.speed * aggression * healthAggression), 1 - Math.exp(-2.4 * delta))
    enemy.position.addScaledVector(enemy.velocity, delta)
    root.current.position.copy(enemy.position)
    root.current.lookAt(playerRuntime.position)
    root.current.rotateY(Math.PI)
    root.current.rotation.z = Math.sin(now * 1.7 + enemy.seed) * (enemy.type === 'scout' ? 0.42 : 0.12)

    const shotInterval = enemy.type === 'boss' ? 0.55 : enemy.type === 'turret' ? 1.35 : enemy.type === 'heavy' ? 2.1 : enemy.type === 'fighter' ? 1.65 : 2.4
    const range = enemy.type === 'boss' ? 105 : enemy.type === 'turret' ? 90 : 68
    if (distance < range && now - enemy.lastShot > shotInterval / healthAggression) {
      enemy.lastShot = now + Math.random() * 0.25
      const spread = new Vector3((Math.random() - 0.5) * 0.04, (Math.random() - 0.5) * 0.04, (Math.random() - 0.5) * 0.04)
      const velocity = direction.clone().add(spread).normalize().multiplyScalar(enemy.type === 'boss' ? 58 : 46)
      const projectile = makeProjectile('enemy', enemy.position.clone().addScaledVector(direction, 2), velocity, config.damage, enemy.type === 'boss' && Math.random() > 0.78)
      useGameStore.getState().addProjectile(projectile)
    }

    if (material.current) {
      material.current.emissiveIntensity = now - enemy.hitAt < 0.09 ? 4 : MathUtils.damp(material.current.emissiveIntensity, 0.15, 15, delta)
    }
  })

  return (
    <group ref={root} position={enemy.position}>
      <EnemyShell enemy={enemy} />
      <mesh scale={enemy.radius * 0.96}>
        <sphereGeometry args={[1, 12, 8]} />
        <meshStandardMaterial ref={material} color="#000000" emissive="#ffffff" emissiveIntensity={0} transparent opacity={0} depthWrite={false} />
      </mesh>
      {enemy.type !== 'scout' && (
        <group position={[0, enemy.radius + 1.5, 0]}>
          <mesh scale={[Math.min(8, enemy.radius * 1.4), 0.13, 0.13]}><boxGeometry /><meshBasicMaterial color="#241c2d" /></mesh>
          <mesh position={[-Math.min(8, enemy.radius * 1.4) * (1 - enemy.health / enemy.maxHealth) / 2, 0.01, 0.01]} scale={[Math.min(8, enemy.radius * 1.4) * (enemy.health / enemy.maxHealth), 0.08, 0.08]}><boxGeometry /><meshBasicMaterial color={enemy.type === 'boss' ? PALETTE.amber : PALETTE.coral} /></mesh>
        </group>
      )}
    </group>
  )
}

export function EnemyManager() {
  const enemies = useGameStore((state) => state.enemies)
  return <>{enemies.map((enemy) => <EnemyUnit key={enemy.id} enemy={enemy} />)}</>
}
