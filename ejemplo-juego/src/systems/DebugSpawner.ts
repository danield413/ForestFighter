import {
  ARENA_HEIGHT,
  ARENA_WIDTH,
  ARENA_X,
  ARENA_Y,
} from '../config/gameConfig.ts'

export type SpawnEnemy = (x: number, y: number) => void

export class DebugSpawner {
  private readonly spawnEnemy: SpawnEnemy

  constructor(spawnEnemy: SpawnEnemy) {
    this.spawnEnemy = spawnEnemy
  }

  spawnTen(): void {
    const centerX = ARENA_X + ARENA_WIDTH / 2
    const centerY = ARENA_Y + ARENA_HEIGHT / 2
    const radius = Math.min(ARENA_WIDTH, ARENA_HEIGHT) * 0.33

    for (let i = 0; i < 10; i++) {
      const angle = (Math.PI * 2 * i) / 10
      this.spawnEnemy(
        centerX + Math.cos(angle) * radius,
        centerY + Math.sin(angle) * radius,
      )
    }
  }
}
