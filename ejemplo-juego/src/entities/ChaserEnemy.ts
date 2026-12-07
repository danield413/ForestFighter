import Phaser from 'phaser'
import {
  CHASER_ENEMY,
  ENEMY_SKINS,
  type FacingDirection,
} from '../config/enemiesData.ts'
import { unitsToPx } from '../utils/geometry.ts'
import { EnemyBase } from './EnemyBase.ts'
import type { Player } from './Player.ts'

export type ChaserEnemyOptions = {
  texture: string
  defaultFacing: FacingDirection
  displayHeightPx: number
  maxHp: number
  speedUnitsPerSecond: number
  contactDamage: number
  bodyRadiusUnits: number
  separationRadiusUnits: number
  separationWeight: number
  hitFlashMs: number
  attackRangeUnits?: number
}

export class ChaserEnemy extends EnemyBase {
  protected readonly player: Player
  private readonly speedPx: number
  private readonly separationRadiusPx: number
  private readonly separationWeight: number
  private readonly attackRangePx: number
  private nextAttackAt = 0
  private readonly seek = new Phaser.Math.Vector2()
  private readonly separation = new Phaser.Math.Vector2()

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    player: Player,
    speedMultiplier = 1,
    customOptions?: ChaserEnemyOptions,
  ) {
    const skin = ENEMY_SKINS[Phaser.Math.Between(0, ENEMY_SKINS.length - 1)]
    const options: ChaserEnemyOptions = customOptions ?? {
      ...CHASER_ENEMY,
      texture: skin.texture,
      defaultFacing: skin.defaultFacing,
      displayHeightPx: skin.displayHeightPx,
    }

    super(scene, x, y, options.texture, {
      maxHp: options.maxHp,
      contactDamage: options.contactDamage,
      bodyRadiusPx: unitsToPx(options.bodyRadiusUnits),
      hitFlashMs: options.hitFlashMs,
      displayHeightPx: options.displayHeightPx,
      defaultFacing: options.defaultFacing,
    })

    this.player = player
    this.speedPx = unitsToPx(options.speedUnitsPerSecond * speedMultiplier)
    this.separationRadiusPx = unitsToPx(options.separationRadiusUnits)
    this.separationWeight = options.separationWeight
    this.attackRangePx = unitsToPx(options.attackRangeUnits ?? 0.7)
    this.updateHorizontalFacing(this.player.x - this.x)
  }

  updateAI(_time: number, enemies: EnemyBase[]): void {
    if (!this.active || this.isKnockedBack) {
      return
    }

    const dxToPlayer = this.player.x - this.x
    this.updateHorizontalFacing(dxToPlayer)

    const seek = this.seek.set(dxToPlayer, this.player.y - this.y)
    if (seek.lengthSq() > 0) {
      seek.normalize()
    }

    const separationRadiusSq = this.separationRadiusPx * this.separationRadiusPx
    const separation = this.separation.set(0, 0)
    let neighbors = 0

    for (const other of enemies) {
      if (other === this || !other.active) {
        continue
      }

      const dx = this.x - other.x
      const dy = this.y - other.y
      const distanceSq = dx * dx + dy * dy

      if (distanceSq <= 0 || distanceSq >= separationRadiusSq) {
        continue
      }

      const distance = Math.sqrt(distanceSq)
      const strength = 1 - distance / this.separationRadiusPx
      separation.x += (dx / distance) * strength
      separation.y += (dy / distance) * strength
      neighbors++
    }

    if (neighbors > 0) {
      separation.normalize().scale(this.separationWeight)
      seek.add(separation)
      if (seek.lengthSq() > 0) {
        seek.normalize()
      }
    }

    this.getArcadeBody().setVelocity(seek.x * this.speedPx, seek.y * this.speedPx)
  }

  tryAttack(time: number): boolean {
    if (!this.active || time < this.nextAttackAt) return false
    if (Phaser.Math.Distance.Between(this.x, this.y, this.player.x, this.player.y) > this.attackRangePx) return false
    this.nextAttackAt = time + 760
    return this.player.takeDamage(this.contactDamage)
  }
}
