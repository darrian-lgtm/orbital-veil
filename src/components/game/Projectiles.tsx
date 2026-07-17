import { Trail } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import { Mesh, Vector3 } from 'three'
import { PALETTE } from '../../config/gameConfig'
import { useGameStore } from '../../state/gameStore'
import type { ProjectileEntity } from '../../types/game'

const seek = new Vector3()

function Projectile({ projectile }: { projectile: ProjectileEntity }) {
  const mesh = useRef<Mesh>(null)
  useFrame((_, delta) => {
    if (!mesh.current || useGameStore.getState().phase !== 'playing') return
    if (projectile.secondary && projectile.owner === 'player') {
      const enemies = useGameStore.getState().enemies
      let nearest = enemies[0]
      let nearestDistance = Infinity
      for (const enemy of enemies) {
        const distance = enemy.position.distanceToSquared(projectile.position)
        if (distance < nearestDistance) { nearest = enemy; nearestDistance = distance }
      }
      if (nearest) {
        seek.copy(nearest.position).sub(projectile.position).normalize().multiplyScalar(projectile.velocity.length())
        projectile.velocity.lerp(seek, Math.min(1, delta * 2.6))
      }
    }
    mesh.current.position.copy(projectile.position)
  })
  const color = projectile.owner === 'enemy' ? PALETTE.coral : projectile.secondary ? PALETTE.amber : PALETTE.glacier
  return (
    <Trail width={projectile.secondary ? 1.7 : 0.45} length={projectile.secondary ? 7 : 3} color={color} attenuation={(t) => t * t}>
      <mesh ref={mesh} position={projectile.position} scale={projectile.secondary ? 1.4 : 0.55}>
        <sphereGeometry args={[1, 10, 8]} />
        <meshBasicMaterial color={color} toneMapped={false} />
        {projectile.secondary && <pointLight color={color} intensity={50} distance={16} />}
      </mesh>
    </Trail>
  )
}

export function ProjectileSystem() {
  const projectiles = useGameStore((state) => state.projectiles)
  return <>{projectiles.map((projectile) => <Projectile key={projectile.id} projectile={projectile} />)}</>
}
