import { Float, Sparkles, Stars } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useLayoutEffect, useMemo, useRef } from 'react'
import { AdditiveBlending, BufferAttribute, BufferGeometry, Color, Group, InstancedMesh, LineBasicMaterial, LineSegments, MathUtils, Object3D } from 'three'
import { playerRuntime } from '../../state/runtime'

export interface Obstacle {
  position: [number, number, number]
  radius: number
}

export const OBSTACLES: Obstacle[] = [
  { position: [-32, -7, -48], radius: 7 },
  { position: [38, 14, -65], radius: 9 },
  { position: [58, -18, 18], radius: 6 },
  { position: [-62, 20, 24], radius: 8 },
]

function Asteroid({ position, radius }: Obstacle) {
  return (
    <Float speed={0.35} rotationIntensity={0.45} floatIntensity={0.6}>
      <mesh position={position} castShadow>
        <dodecahedronGeometry args={[radius, 1]} />
        <meshStandardMaterial color="#242943" roughness={0.82} metalness={0.42} flatShading />
      </mesh>
    </Float>
  )
}

const MOTION_STARS = 520
const MOTION_FIELD_RADIUS = 72

function MotionStarfield() {
  const lines = useRef<LineSegments<BufferGeometry, LineBasicMaterial>>(null)
  const positions = useMemo(() => {
    const data = new Float32Array(MOTION_STARS * 6)
    for (let index = 0; index < MOTION_STARS; index++) {
      const offset = index * 6
      const x = (Math.random() - 0.5) * MOTION_FIELD_RADIUS * 2
      const y = (Math.random() - 0.5) * MOTION_FIELD_RADIUS * 2
      const z = (Math.random() - 0.5) * MOTION_FIELD_RADIUS * 2
      data.set([x, y, z, x, y, z], offset)
    }
    return data
  }, [])

  useFrame(() => {
    if (!lines.current) return
    const velocity = playerRuntime.velocity
    const speed = velocity.length()
    const tailScale = MathUtils.clamp(speed / 48, 0.05, 1.45) * 0.09
    for (let index = 0; index < MOTION_STARS; index++) {
      const offset = index * 6
      let x = positions[offset]
      let y = positions[offset + 1]
      let z = positions[offset + 2]
      const px = playerRuntime.position.x
      const py = playerRuntime.position.y
      const pz = playerRuntime.position.z
      if (x - px > MOTION_FIELD_RADIUS) x -= MOTION_FIELD_RADIUS * 2
      if (x - px < -MOTION_FIELD_RADIUS) x += MOTION_FIELD_RADIUS * 2
      if (y - py > MOTION_FIELD_RADIUS) y -= MOTION_FIELD_RADIUS * 2
      if (y - py < -MOTION_FIELD_RADIUS) y += MOTION_FIELD_RADIUS * 2
      if (z - pz > MOTION_FIELD_RADIUS) z -= MOTION_FIELD_RADIUS * 2
      if (z - pz < -MOTION_FIELD_RADIUS) z += MOTION_FIELD_RADIUS * 2
      positions[offset] = x
      positions[offset + 1] = y
      positions[offset + 2] = z
      positions[offset + 3] = x - velocity.x * tailScale
      positions[offset + 4] = y - velocity.y * tailScale
      positions[offset + 5] = z - velocity.z * tailScale
    }
    const attribute = lines.current.geometry.attributes.position as BufferAttribute
    attribute.needsUpdate = true
    lines.current.material.opacity = MathUtils.lerp(0.2, 0.78, MathUtils.clamp(speed / 55, 0, 1))
  })

  return (
    <lineSegments ref={lines} frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <lineBasicMaterial color="#b9f5ff" transparent opacity={0.25} depthWrite={false} toneMapped={false} />
    </lineSegments>
  )
}

function DebrisField() {
  const mesh = useRef<InstancedMesh>(null)
  const transforms = useMemo(() => Array.from({ length: 95 }, () => ({
    position: [(Math.random() - 0.5) * 260, (Math.random() - 0.5) * 170, (Math.random() - 0.5) * 260] as [number, number, number],
    rotation: [Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI] as [number, number, number],
    scale: 0.18 + Math.random() * 0.72,
  })), [])
  useLayoutEffect(() => {
    if (!mesh.current) return
    const dummy = new Object3D()
    transforms.forEach((transform, index) => {
      dummy.position.set(...transform.position)
      dummy.rotation.set(...transform.rotation)
      dummy.scale.setScalar(transform.scale)
      dummy.updateMatrix()
      mesh.current!.setMatrixAt(index, dummy.matrix)
    })
    mesh.current.instanceMatrix.needsUpdate = true
  }, [transforms])
  useFrame((_, delta) => {
    if (mesh.current) mesh.current.rotation.y += delta * 0.012
  })
  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, transforms.length]}>
      <tetrahedronGeometry args={[1, 0]} />
      <meshStandardMaterial color="#6b7088" metalness={0.72} roughness={0.58} />
    </instancedMesh>
  )
}

const BEACONS: Array<{ position: [number, number, number]; color: string }> = [
  { position: [-48, 22, -12], color: '#8cecff' },
  { position: [46, -16, -38], color: '#ffc857' },
  { position: [78, 29, 54], color: '#ff5d6c' },
  { position: [-82, -25, 67], color: '#4d6bff' },
  { position: [12, 42, -91], color: '#8cecff' },
]

function NavigationBeacon({ position, color }: { position: [number, number, number]; color: string }) {
  return (
    <Float speed={1.1} rotationIntensity={0.18} floatIntensity={0.45}>
      <group position={position}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[2.8, 0.08, 8, 32]} />
          <meshBasicMaterial color={color} transparent opacity={0.72} />
        </mesh>
        <mesh rotation={[0, 0, Math.PI / 4]}>
          <octahedronGeometry args={[0.7, 0]} />
          <meshStandardMaterial color={color} emissive={color} emissiveIntensity={3} />
        </mesh>
        <mesh position={[0, 4.5, 0]}>
          <cylinderGeometry args={[0.025, 0.025, 8, 4]} />
          <meshBasicMaterial color={color} transparent opacity={0.36} />
        </mesh>
        <pointLight color={color} intensity={32} distance={12} />
      </group>
    </Float>
  )
}

function Sun({
  position,
  radius,
  core,
  corona,
  pulseSpeed,
}: {
  position: [number, number, number]
  radius: number
  core: string
  corona: string
  pulseSpeed: number
}) {
  const root = useRef<Group>(null)
  const halo = useRef<Group>(null)
  useFrame(({ clock }, delta) => {
    if (!root.current || !halo.current) return
    root.current.rotation.y += delta * 0.018
    root.current.rotation.x += delta * 0.006
    const pulse = 1 + Math.sin(clock.elapsedTime * pulseSpeed) * 0.035
    halo.current.scale.setScalar(pulse)
  })
  return (
    <group ref={root} position={position}>
      <mesh>
        <sphereGeometry args={[radius, 48, 32]} />
        <meshBasicMaterial color={core} toneMapped={false} fog={false} />
      </mesh>
      <group ref={halo}>
        <mesh>
          <sphereGeometry args={[radius * 1.14, 40, 28]} />
          <meshBasicMaterial color={corona} transparent opacity={0.2} blending={AdditiveBlending} depthWrite={false} toneMapped={false} fog={false} />
        </mesh>
        <mesh>
          <sphereGeometry args={[radius * 1.42, 36, 24]} />
          <meshBasicMaterial color={corona} transparent opacity={0.07} blending={AdditiveBlending} depthWrite={false} toneMapped={false} fog={false} />
        </mesh>
      </group>
      <Sparkles count={radius > 20 ? 70 : 44} scale={radius * 2.8} size={radius > 20 ? 5 : 3.5} speed={0.28} color={corona} opacity={0.65} />
    </group>
  )
}

export function Environment() {
  const dust = useMemo(() => new Color('#4d6bff'), [])
  return (
    <>
      <color attach="background" args={['#050711']} />
      <fog attach="fog" args={['#050711', 90, 250]} />
      <ambientLight intensity={0.28} color="#8cecff" />
      <directionalLight position={[150, 90, -230]} intensity={1.9} color="#ffe8a3" />
      <directionalLight position={[-185, -55, -185]} intensity={0.95} color="#ff624d" />
      <directionalLight position={[38, 50, 22]} intensity={0.65} color="#b7c8ff" />
      <Stars radius={210} depth={100} count={6200} factor={3.2} saturation={0.35} fade speed={0.35} />
      <Sparkles count={160} scale={240} size={1.2} speed={0.08} color={dust} opacity={0.35} />
      <MotionStarfield />
      <DebrisField />
      <Sun position={[150, 90, -230]} radius={25} core="#fff2a6" corona="#ffc94d" pulseSpeed={1.15} />
      <Sun position={[-185, -55, -185]} radius={15} core="#ff694d" corona="#ff2f24" pulseSpeed={1.9} />

      <group position={[-86, 32, -145]}>
        <mesh>
          <sphereGeometry args={[28, 48, 48]} />
          <meshStandardMaterial color="#3b2257" roughness={0.9} emissive="#271443" emissiveIntensity={0.25} />
        </mesh>
        <mesh rotation={[1.18, 0.1, -0.22]}>
          <torusGeometry args={[39, 2.1, 10, 96]} />
          <meshBasicMaterial color="#9c6b9f" transparent opacity={0.34} />
        </mesh>
      </group>

      <group position={[70, -28, -100]} rotation={[0.6, 0.2, 0]}>
        <mesh>
          <torusGeometry args={[13, 1.2, 10, 48]} />
          <meshStandardMaterial color="#393d54" metalness={0.86} roughness={0.34} />
        </mesh>
        <mesh>
          <octahedronGeometry args={[5, 0]} />
          <meshStandardMaterial color="#4d6bff" emissive="#4d6bff" emissiveIntensity={1.4} />
        </mesh>
      </group>

      <group position={[4, 17, 72]} rotation={[0.28, -0.42, 0.14]}>
        {[0, 1, 2].map((ring) => (
          <mesh key={ring} rotation={[Math.PI / 2, 0, 0]} scale={1 + ring * 0.28}>
            <torusGeometry args={[8.5, 0.12, 8, 56]} />
            <meshBasicMaterial color={ring === 1 ? '#ffc857' : '#4d6bff'} transparent opacity={0.34 - ring * 0.06} />
          </mesh>
        ))}
        <mesh><octahedronGeometry args={[1.3, 0]} /><meshStandardMaterial color="#ffc857" emissive="#ffc857" emissiveIntensity={2.5} /></mesh>
      </group>

      {OBSTACLES.map((obstacle, index) => <Asteroid key={index} {...obstacle} />)}
      {BEACONS.map((beacon, index) => <NavigationBeacon key={index} {...beacon} />)}
    </>
  )
}
