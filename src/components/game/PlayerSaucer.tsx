import { Sparkles, Trail } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import { MathUtils, Mesh, MeshStandardMaterial, Object3D, Quaternion, Vector3 } from 'three'
import { GAME, PALETTE } from '../../config/gameConfig'
import { useGameStore } from '../../state/gameStore'
import { FORWARD, playerRuntime, RIGHT, syncPlayerQuaternion, UP } from '../../state/runtime'
import { audio } from '../../systems/AudioManager'
import { input } from '../../systems/InputManager'
import { makeEffect, makeProjectile } from '../../systems/entities'
import { OBSTACLES } from './Environment'

const forward = new Vector3()
const right = new Vector3()
const up = new Vector3()
const acceleration = new Vector3()
const desiredQuaternion = new Quaternion()
const obstaclePosition = new Vector3()

export function PlayerSaucer() {
  const root = useRef<Object3D>(null)
  const body = useRef<Object3D>(null)
  const dome = useRef<Mesh>(null)
  const engine = useRef<Mesh>(null)
  const phase = useGameStore((state) => state.phase)
  const simplified = useGameStore((state) => state.simplified)
  const hull = useGameStore((state) => state.hull)

  useFrame((_, rawDelta) => {
    if (!root.current) return
    const delta = Math.min(rawDelta, 0.04)
    const state = useGameStore.getState()
    const now = performance.now() / 1000

    if (phase === 'playing') {
      const mouse = input.consumeMouse()
      const sensitivity = simplified ? 0.00145 : 0.0019
      playerRuntime.yaw -= mouse.x * sensitivity
      playerRuntime.pitch = MathUtils.clamp(playerRuntime.pitch - mouse.y * sensitivity, -1.05, 1.05)
      const manualRoll = (input.down('KeyQ') ? 1 : 0) - (input.down('KeyE') ? 1 : 0)
      const bankTarget = simplified ? MathUtils.clamp(-mouse.x * 0.004, -0.22, 0.22) : MathUtils.clamp(-mouse.x * 0.006 + manualRoll * 0.7, -0.8, 0.8)
      playerRuntime.roll = MathUtils.damp(playerRuntime.roll, bankTarget, 6, delta)
      syncPlayerQuaternion()

      forward.copy(FORWARD).applyQuaternion(playerRuntime.quaternion)
      right.copy(RIGHT).applyQuaternion(playerRuntime.quaternion)
      up.copy(UP).applyQuaternion(playerRuntime.quaternion)
      acceleration.set(0, 0, 0)
      const forwardAxis = (input.down('KeyW') ? 1 : 0) - (input.down('KeyS') ? 1 : 0)
      const strafeAxis = (input.down('KeyD') ? 1 : 0) - (input.down('KeyA') ? 1 : 0)
      const verticalAxis = (input.down('Space') ? 1 : 0) - (input.down('ControlLeft', 'ControlRight', 'KeyC') ? 1 : 0)
      acceleration.addScaledVector(forward, forwardAxis * GAME.player.acceleration)
      acceleration.addScaledVector(right, strafeAxis * GAME.player.strafeAcceleration)
      acceleration.addScaledVector(UP, verticalAxis * GAME.player.verticalAcceleration)
      playerRuntime.velocity.addScaledVector(acceleration, delta)

      const boosting = input.down('ShiftLeft', 'ShiftRight') && state.boost > 1 && forwardAxis > 0
      const speedLimit = boosting ? GAME.player.boostSpeed : GAME.player.maxSpeed
      if (playerRuntime.velocity.length() > speedLimit) playerRuntime.velocity.setLength(speedLimit)
      playerRuntime.velocity.multiplyScalar(Math.exp(-GAME.player.damping * delta * (forwardAxis || strafeAxis || verticalAxis ? 0.2 : 1)))
      playerRuntime.position.addScaledVector(playerRuntime.velocity, delta)

      const distance = playerRuntime.position.length()
      if (distance > GAME.arenaRadius) {
        playerRuntime.position.setLength(GAME.arenaRadius)
        playerRuntime.velocity.addScaledVector(playerRuntime.position.clone().normalize(), -28 * delta)
      }
      for (const obstacle of OBSTACLES) {
        obstaclePosition.set(...obstacle.position)
        const separation = playerRuntime.position.distanceTo(obstaclePosition)
        const minDistance = obstacle.radius + 2.4
        if (separation < minDistance) {
          const normal = playerRuntime.position.clone().sub(obstaclePosition).normalize()
          playerRuntime.position.copy(obstaclePosition).addScaledVector(normal, minDistance)
          playerRuntime.velocity.reflect(normal).multiplyScalar(0.38)
          playerRuntime.shake = Math.max(playerRuntime.shake, 0.35)
        }
      }

      const nextBoost = MathUtils.clamp(state.boost + (boosting ? -34 : 18) * delta, 0, 100)
      let nextHeat = Math.max(0, state.heat - GAME.primary.coolRate * delta)
      if (playerRuntime.overheated && nextHeat <= GAME.primary.overheatRecovery) playerRuntime.overheated = false
      const nextSecondary = Math.max(0, state.secondaryCooldown - delta)
      if (input.down('KeyR')) {
        nextHeat = Math.max(0, nextHeat - 70 * delta)
        playerRuntime.overheated = true
      }
      const nextShield = now - playerRuntime.lastDamageAt > GAME.player.shieldDelay
        ? Math.min(100, state.shield + GAME.player.shieldRegen * delta)
        : state.shield
      state.setPlayerStat({ boost: nextBoost, heat: nextHeat, secondaryCooldown: nextSecondary, shield: nextShield })

      if (input.primary && !playerRuntime.overheated && now - playerRuntime.lastPrimary >= GAME.primary.fireRate) {
        playerRuntime.lastPrimary = now
        const muzzle = playerRuntime.position.clone().addScaledVector(forward, 3.2).addScaledVector(up, -0.15)
        const velocity = forward.clone().multiplyScalar(GAME.primary.speed).addScaledVector(playerRuntime.velocity, 0.35)
        state.addProjectile(makeProjectile('player', muzzle, velocity, GAME.primary.damage))
        state.addEffect(makeEffect('muzzle', muzzle, 0.8, PALETTE.glacier))
        const heat = Math.min(100, nextHeat + GAME.primary.heatPerShot)
        state.setPlayerStat({ heat })
        playerRuntime.recoil = 1
        playerRuntime.shake = Math.max(playerRuntime.shake, 0.06)
        if (heat >= 99) {
          playerRuntime.overheated = true
          audio.overheat()
        } else audio.primary()
      }

      if (input.secondary && nextSecondary <= 0) {
        input.secondary = false
        const muzzle = playerRuntime.position.clone().addScaledVector(forward, 4)
        const velocity = forward.clone().multiplyScalar(GAME.secondary.speed).addScaledVector(playerRuntime.velocity, 0.2)
        state.addProjectile(makeProjectile('player', muzzle, velocity, GAME.secondary.damage, true))
        state.addEffect(makeEffect('muzzle', muzzle, 2.2, PALETTE.coral))
        state.setPlayerStat({ secondaryCooldown: GAME.secondary.cooldown })
        playerRuntime.shake = 0.22
        playerRuntime.recoil = 1.8
        audio.secondary()
      }

      playerRuntime.recoil = MathUtils.damp(playerRuntime.recoil, 0, 12, delta)
      if (body.current) body.current.position.z = playerRuntime.recoil * 0.28
      if (engine.current) {
        const material = engine.current.material as MeshStandardMaterial
        material.emissiveIntensity = MathUtils.damp(material.emissiveIntensity, boosting ? 6 : 2.8, 8, delta)
        engine.current.scale.setScalar(1 + (boosting ? 0.3 : 0.05) + Math.sin(now * 18) * 0.035)
      }
      if (dome.current) (dome.current.material as MeshStandardMaterial).emissiveIntensity = 1.2 + Math.sin(now * 2.3) * 0.25
    }

    root.current.position.copy(playerRuntime.position)
    desiredQuaternion.copy(playerRuntime.quaternion)
    root.current.quaternion.slerp(desiredQuaternion, 1 - Math.exp(-12 * delta))
  })

  return (
    <group ref={root}>
      <Trail width={hull < 30 ? 1.4 : 0.8} length={hull < 30 ? 7 : 5} color={hull < 30 ? PALETTE.coral : PALETTE.cobalt} attenuation={(t) => t * t}>
        <group ref={body}>
          <mesh castShadow scale={[1.65, 0.34, 1.65]}>
            <sphereGeometry args={[1.55, 40, 18]} />
            <meshStandardMaterial color="#9098ae" metalness={0.92} roughness={0.25} />
          </mesh>
          <mesh position={[0, 0.28, -0.08]} scale={[1, 0.58, 1]} ref={dome}>
            <sphereGeometry args={[0.9, 32, 18, 0, Math.PI * 2, 0, Math.PI / 2]} />
            <meshStandardMaterial color="#8cecff" emissive="#4d6bff" emissiveIntensity={1.4} metalness={0.15} roughness={0.08} transparent opacity={0.82} />
          </mesh>
          <mesh position={[0, -0.34, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[1.75, 0.11, 10, 56]} />
            <meshStandardMaterial color="#8cecff" emissive="#4d6bff" emissiveIntensity={4} />
          </mesh>
          <mesh ref={engine} position={[0, -0.54, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.9, 1.18, 0.13, 32]} />
            <meshStandardMaterial color="#4d6bff" emissive="#4d6bff" emissiveIntensity={3} transparent opacity={0.78} />
          </mesh>
          {Array.from({ length: 8 }, (_, index) => {
            const angle = (index / 8) * Math.PI * 2
            return (
              <mesh key={index} position={[Math.sin(angle) * 1.38, -0.38, Math.cos(angle) * 1.38]}>
                <sphereGeometry args={[0.1, 10, 8]} />
                <meshBasicMaterial color={index % 2 ? PALETTE.glacier : PALETTE.coral} />
              </mesh>
            )
          })}
          {hull < 35 && <Sparkles count={22} scale={[4, 1.2, 4]} size={2.2} speed={1.6} color={PALETTE.coral} />}
        </group>
      </Trail>
    </group>
  )
}
