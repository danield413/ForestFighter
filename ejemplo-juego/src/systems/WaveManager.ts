import Phaser from 'phaser'
import { ARENA_HEIGHT, ARENA_WIDTH, ARENA_X, ARENA_Y } from '../config/gameConfig.ts'
import { unitsToPx } from '../utils/geometry.ts'

export type WaveConfig = {
  initialEnemies: number
  enemiesPerWave: number
  interWaveDelayMs: number
  spawnRadiusUnits: number
}

export type SpawnEnemy = (x: number, y: number) => void
export type WaveStartCallback = (wave: number, enemyCount: number) => void

export class WaveManager {
  private readonly scene: Phaser.Scene
  private readonly config: WaveConfig
  private readonly spawnEnemy: SpawnEnemy
  private readonly onWaveStart?: WaveStartCallback

  private waveNumber = 0
  private running = false
  private waiting = false
  private nextWaveAt = 0
  private timer?: Phaser.Time.TimerEvent

  constructor(
    scene: Phaser.Scene,
    config: WaveConfig,
    spawnEnemy: SpawnEnemy,
    onWaveStart?: WaveStartCallback,
  ) {
    this.scene = scene
    this.config = config
    this.spawnEnemy = spawnEnemy
    this.onWaveStart = onWaveStart
  }

  get currentWave(): number {
    return this.waveNumber
  }

  get isWaiting(): boolean {
    return this.waiting
  }

  get timeUntilNextWaveMs(): number {
    return this.waiting ? Math.max(0, this.nextWaveAt - this.scene.time.now) : 0
  }

  get isRunning(): boolean {
    return this.running
  }

  start(): void {
    if (this.running) {
      return
    }

    this.running = true
    this.spawnNextWave()
  }

  stop(): void {
    this.running = false
    this.waiting = false
    this.timer?.remove(false)
    this.timer = undefined
  }

  handleEnemyDeath(remainingEnemies: number): void {
    if (!this.running || this.waiting || remainingEnemies > 0) {
      return
    }

    this.waiting = true
    this.nextWaveAt = this.scene.time.now + this.config.interWaveDelayMs
    this.timer = this.scene.time.delayedCall(this.config.interWaveDelayMs, () => {
      this.timer = undefined
      this.waiting = false
      if (this.running) {
        this.spawnNextWave()
      }
    })
  }

  private spawnNextWave(): void {
    this.waveNumber += 1

    const enemyCount =
      this.config.initialEnemies + (this.waveNumber - 1) * this.config.enemiesPerWave
    const centerX = ARENA_X + ARENA_WIDTH / 2
    const centerY = ARENA_Y + ARENA_HEIGHT / 2
    const radiusPx = unitsToPx(this.config.spawnRadiusUnits)
    for (let i = 0; i < enemyCount; i++) {
      const angle = Phaser.Math.FloatBetween(0, Math.PI * 2)
      const spawnRadius = radiusPx * Phaser.Math.FloatBetween(0.72, 1.28)
      this.spawnEnemy(
        centerX + Math.cos(angle) * spawnRadius,
        centerY + Math.sin(angle) * spawnRadius,
      )
    }

    this.onWaveStart?.(this.waveNumber, enemyCount)
  }
}
