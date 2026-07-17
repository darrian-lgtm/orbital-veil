export const GAME = {
  arenaRadius: 145,
  player: {
    maxHull: 100,
    maxShield: 100,
    maxBoost: 100,
    acceleration: 42,
    strafeAcceleration: 33,
    verticalAcceleration: 29,
    maxSpeed: 48,
    boostSpeed: 74,
    damping: 2.8,
    shieldDelay: 4,
    shieldRegen: 14,
  },
  primary: {
    damage: 18,
    speed: 130,
    fireRate: 0.13,
    heatPerShot: 9,
    coolRate: 25,
    overheatRecovery: 38,
  },
  secondary: {
    damage: 58,
    splashDamage: 28,
    splashRadius: 10,
    speed: 82,
    cooldown: 4.5,
  },
  enemies: {
    scout: { health: 34, speed: 26, radius: 2.1, score: 120, damage: 8 },
    fighter: { health: 72, speed: 19, radius: 3.1, score: 260, damage: 12 },
    heavy: { health: 220, speed: 9, radius: 5.8, score: 650, damage: 22 },
    turret: { health: 130, speed: 1, radius: 4.2, score: 400, damage: 16 },
    boss: { health: 1400, speed: 7, radius: 13, score: 5000, damage: 25 },
  },
} as const

export const PALETTE = {
  ink: '#070a16',
  cobalt: '#4d6bff',
  glacier: '#8cecff',
  coral: '#ff5d6c',
  amber: '#ffc857',
  bone: '#f2f4ed',
}
