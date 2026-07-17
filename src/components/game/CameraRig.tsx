import { useFrame, useThree } from '@react-three/fiber'
import { MathUtils, PerspectiveCamera, Vector3 } from 'three'
import { useGameStore } from '../../state/gameStore'
import { FORWARD, playerRuntime, UP } from '../../state/runtime'

const desiredPosition = new Vector3()
const target = new Vector3()
const offset = new Vector3()
const forward = new Vector3()

export function CameraRig() {
  const camera = useThree((state) => state.camera)
  useFrame((_, rawDelta) => {
    const delta = Math.min(0.04, rawDelta)
    const mode = useGameStore.getState().cameraMode
    forward.copy(FORWARD).applyQuaternion(playerRuntime.quaternion)
    if (mode === 'cockpit') {
      offset.set(0, 0.65, -0.1).applyQuaternion(playerRuntime.quaternion)
      desiredPosition.copy(playerRuntime.position).add(offset)
      camera.position.lerp(desiredPosition, 1 - Math.exp(-18 * delta))
      camera.quaternion.slerp(playerRuntime.quaternion, 1 - Math.exp(-12 * delta))
    } else {
      offset.set(0, 4.8, 13.5).applyQuaternion(playerRuntime.quaternion)
      desiredPosition.copy(playerRuntime.position).add(offset)
      const shake = playerRuntime.shake
      desiredPosition.x += (Math.random() - 0.5) * shake
      desiredPosition.y += (Math.random() - 0.5) * shake
      camera.position.lerp(desiredPosition, 1 - Math.exp(-6.5 * delta))
      target.copy(playerRuntime.position).addScaledVector(forward, 18).addScaledVector(UP, 0.9)
      camera.lookAt(target)
    }
    playerRuntime.shake = MathUtils.damp(playerRuntime.shake, 0, 8, delta)
    const perspectiveCamera = camera as PerspectiveCamera
    perspectiveCamera.fov = MathUtils.damp(perspectiveCamera.fov, 66 + Math.min(10, playerRuntime.velocity.length() * 0.12), 4, delta)
    camera.updateProjectionMatrix()
  })
  return null
}
