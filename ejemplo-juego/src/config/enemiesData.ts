import { TEXTURES } from './gameConfig.ts'

export type FacingDirection = 'left' | 'right'

export type EnemySkin = {
  texture: string
  defaultFacing: FacingDirection
  displayHeightPx: number
}

export const ENEMY_SKINS: readonly EnemySkin[] = [
  {
    texture: TEXTURES.enemyTree,
    defaultFacing: 'right',
    displayHeightPx: 96,
  },
  {
    texture: TEXTURES.enemyGhost,
    defaultFacing: 'left',
    displayHeightPx: 76,
  },
] as const

export const BIOME_ENEMY_SKINS: Record<number, readonly EnemySkin[]> = {
  1: ENEMY_SKINS,
  2: [{ texture: TEXTURES.enemySlug2, defaultFacing: 'right', displayHeightPx: 86 }, { texture: TEXTURES.enemyGhost2, defaultFacing: 'right', displayHeightPx: 78 }],
  3: [{ texture: TEXTURES.enemySpecter3, defaultFacing: 'right', displayHeightPx: 82 }, { texture: TEXTURES.enemyGolem3, defaultFacing: 'right', displayHeightPx: 104 }],
  4: [{ texture: TEXTURES.enemyScorpion4, defaultFacing: 'right', displayHeightPx: 88 }, { texture: TEXTURES.enemySpecter4, defaultFacing: 'right', displayHeightPx: 82 }],
}

export const BIOME_BOSS_TEXTURES: Record<number, string> = { 1: TEXTURES.enemyBoss, 2: TEXTURES.enemyBoss2, 3: TEXTURES.enemyBoss3, 4: TEXTURES.enemyBoss4 }

export const CHASER_ENEMY = {
  maxHp: 40,
  speedUnitsPerSecond: 3.2,
  contactDamage: 6,
  bodyRadiusUnits: 0.36,
  separationRadiusUnits: 1.1,
  separationWeight: 1.35,
  hitFlashMs: 80,
} as const

export const BIOME_BOSS = {
  wave: 5,
  texture: TEXTURES.enemyBoss,
  defaultFacing: 'right' as FacingDirection,
  displayHeightPx: 148,
  maxHp: 320,
  speedUnitsPerSecond: 2.55,
  contactDamage: 14,
  bodyRadiusUnits: 0.78,
  separationRadiusUnits: 1.5,
  separationWeight: 1.0,
  hitFlashMs: 80,
} as const
