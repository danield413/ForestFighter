export const GAME_WIDTH = 1280
export const GAME_HEIGHT = 720

export const UNIT = 48

export const ARENA_COLS = 25
export const ARENA_ROWS = 14
export const ARENA_WIDTH = ARENA_COLS * UNIT
export const ARENA_HEIGHT = ARENA_ROWS * UNIT
export const ARENA_X = (GAME_WIDTH - ARENA_WIDTH) / 2
export const ARENA_Y = (GAME_HEIGHT - ARENA_HEIGHT) / 2

export const PHYSICS_DEBUG = false

export const SCENE_KEYS = {
  boot: 'boot',
  start: 'start',
  arena: 'arena',
} as const

export const TEXTURES = {
  startBackground: 'fondo-pantalla-inicio',
  backgroundBiome1: 'bioma1',
  backgroundBiome2: 'bioma2',
  backgroundBiome3: 'bioma3', backgroundBiome4: 'bioma4',
  playerIdleRight: 'player-idle-right',
  playerIdleLeft: 'player-idle-left',
  playerAttackRight: 'player-attack-right',
  playerAttackLeft: 'player-attack-left',
  enemyTree: 'bioma1-arbol',
  enemyGhost: 'bioma1-fantasma',
  enemyBoss: 'bioma1-jefe',
  enemySlug2: 'bioma2-babosa', enemyGhost2: 'bioma2-fantasma', enemyBoss2: 'bioma2-jefe',
  enemySpecter3: 'bioma3-espectro', enemyGolem3: 'bioma3-golem', enemyBoss3: 'bioma3-jefe',
  enemyScorpion4: 'bioma4-escorpion', enemySpecter4: 'bioma4-espectro', enemyBoss4: 'bioma4-jefe',
  healthPickup: 'comodin-vida',
} as const

export const MUSIC = {
  start: 'music-inicio',
  biome1: 'music-bioma-1',
  biome2: 'music-bioma-2',
} as const

export const COLORS = {
  background: 0x070d14,
  arenaFloor: 0x0f1f18,
  arenaGrid: 0xa8d8be,
  arenaWall: 0x3a2a1d,
  arenaWallEdge: 0xd8c9a3,
} as const
