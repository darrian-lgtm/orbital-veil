import { Euler, Quaternion, Vector3 } from 'three'

export const playerRuntime = {
  position: new Vector3(0, 0, 18),
  velocity: new Vector3(),
  quaternion: new Quaternion(),
  yaw: 0,
  pitch: 0,
  roll: 0,
  lastPrimary: 0,
  lastDamageAt: -100,
  overheated: false,
  shake: 0,
  recoil: 0,
}

export function resetPlayerRuntime() {
  playerRuntime.position.set(0, 0, 18)
  playerRuntime.velocity.set(0, 0, 0)
  playerRuntime.quaternion.identity()
  playerRuntime.yaw = 0
  playerRuntime.pitch = 0
  playerRuntime.roll = 0
  playerRuntime.lastPrimary = 0
  playerRuntime.lastDamageAt = -100
  playerRuntime.overheated = false
  playerRuntime.shake = 0
  playerRuntime.recoil = 0
}

export function syncPlayerQuaternion() {
  playerRuntime.quaternion.setFromEuler(
    new Euler(playerRuntime.pitch, playerRuntime.yaw, playerRuntime.roll, 'YXZ'),
  )
}

export const FORWARD = new Vector3(0, 0, -1)
export const RIGHT = new Vector3(1, 0, 0)
export const UP = new Vector3(0, 1, 0)
