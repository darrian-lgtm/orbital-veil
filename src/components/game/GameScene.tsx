import { Canvas } from '@react-three/fiber'
import { Suspense } from 'react'
import { useGameStore } from '../../state/gameStore'
import { CameraRig } from './CameraRig'
import { CollisionSystem, EffectsSystem } from './CombatSystems'
import { EnemyManager } from './Enemies'
import { Environment } from './Environment'
import { PlayerSaucer } from './PlayerSaucer'
import { ProjectileSystem } from './Projectiles'
import { WaveManager } from './WaveManager'

export function GameScene() {
  const phase = useGameStore((state) => state.phase)
  const lockPointer = (event: React.PointerEvent<HTMLDivElement>) => {
    if (phase === 'playing' && event.button === 0 && !document.pointerLockElement) {
      const canvas = event.currentTarget.querySelector('canvas')
      void canvas?.requestPointerLock()
    }
  }
  return (
    <div className="game-canvas" onPointerDown={lockPointer}>
      <Canvas camera={{ position: [0, 5, 18], fov: 68, near: 0.1, far: 520 }} dpr={[1, 1.6]} gl={{ antialias: true, powerPreference: 'high-performance' }}>
        <Suspense fallback={null}>
          <Environment />
          <PlayerSaucer />
          <EnemyManager />
          <ProjectileSystem />
          <EffectsSystem />
          <CollisionSystem />
          <WaveManager />
          <CameraRig />
        </Suspense>
      </Canvas>
    </div>
  )
}
