export const PLAYER_STATS = {
  maxHp: 100,
  speedUnitsPerSecond: 5.5,
  bodyRadiusUnits: 0.4,
  idleSpriteHeightPx: 132,
  attackSpriteHeightPx: 152,
  invulnerabilityMs: 900,
  blinkIntervalMs: 80,
} as const

export const LIGHT_ATTACK = {
  arcDegrees: 150,
  rangeUnits: 2.8,
  damage: 25,
  cooldownMs: 150,
  windupMs: 0,
  knockbackUnitsPerSecond: 6,
  knockbackMs: 120,
  hitStopMs: 0,
  visualMs: 100,
  poseMs: 180,
  visualColor: 0xa7f3d0,
  visualAlpha: 0.35,
} as const

export const HEAVY_ATTACK = {
  arcDegrees: 270,
  rangeUnits: 3.6,
  damage: 55,
  cooldownMs: 500,
  windupMs: 120,
  knockbackUnitsPerSecond: 14,
  knockbackMs: 220,
  hitStopMs: 30,
  visualMs: 150,
  poseMs: 300,
  visualColor: 0xfbbf24,
  visualAlpha: 0.45,
} as const

export const DASH = {
  speedUnitsPerSecond: 14,
  durationMs: 180,
  cooldownMs: 1200,
  iFrameMs: 150,
} as const
