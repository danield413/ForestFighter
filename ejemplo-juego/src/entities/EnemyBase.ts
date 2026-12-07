import Phaser from 'phaser'
import type { FacingDirection } from '../config/enemiesData.ts'
import {
  spawnEnemyDeathEffect,
  spawnEnemyHitEffect,
} from '../effects/EnemyHitEffect.ts'
import { applyTintFill } from '../utils/tint.ts'

export type EnemyConfig = {
  maxHp: number
  contactDamage: number
  bodyRadiusPx: number
  hitFlashMs: number
  displayHeightPx: number
  defaultFacing: FacingDirection
}

export class EnemyBase extends Phaser.Physics.Arcade.Sprite {
  readonly maxHp: number
  readonly contactDamage: number

  hp: number

  protected knockbackUntil = 0
  private dying = false
  private readonly hitFlashMs: number
  private readonly baseScale: number
  private readonly defaultFacing: FacingDirection
  private facingSide: FacingDirection
  private hitVisualToken = 0

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    texture: string,
    config: EnemyConfig,
  ) {
    super(scene, x, y, texture)

    scene.add.existing(this)
    scene.physics.add.existing(this)

    this.maxHp = config.maxHp
    this.hp = config.maxHp
    this.contactDamage = config.contactDamage
    this.hitFlashMs = config.hitFlashMs
    this.defaultFacing = config.defaultFacing
    this.facingSide = config.defaultFacing

    this.baseScale = config.displayHeightPx / this.height
    this.setScale(this.baseScale)

    const body = this.getArcadeBody()
    const unscaledRadius = config.bodyRadiusPx / this.baseScale
    const offsetX = this.width / 2 - unscaledRadius
    const offsetY = this.height / 2 - unscaledRadius
    body.setCircle(unscaledRadius, offsetX, offsetY)
    body.setCollideWorldBounds(true)
    body.setDrag(900, 900)
    body.updateFromGameObject()

    this.setDepth(5)
  }

  get isKnockedBack(): boolean {
    return this.scene.time.now < this.knockbackUntil
  }

  forceKill(): void {
    if (this.dying || !this.active) {
      return
    }

    this.hp = 0
    this.die()
  }

  takeDamage(
    damage: number,
    knockbackX: number,
    knockbackY: number,
    knockbackMs: number,
  ): void {
    if (this.dying || !this.active) {
      return
    }

    this.hp -= damage
    spawnEnemyHitEffect(
      this.scene,
      this.x,
      this.y,
      damage,
      knockbackX,
      knockbackY,
    )

    if (this.hp <= 0) {
      this.die()
      return
    }

    this.playHitAnimation()
    this.knockbackUntil = this.scene.time.now + knockbackMs
    this.getArcadeBody().setVelocity(knockbackX, knockbackY)
  }

  protected updateHorizontalFacing(deltaX: number): void {
    if (deltaX < -2) {
      this.facingSide = 'left'
    } else if (deltaX > 2) {
      this.facingSide = 'right'
    }

    this.setFlipX(this.facingSide !== this.defaultFacing)
  }

  private playHitAnimation(): void {
    const token = ++this.hitVisualToken

    applyTintFill(this, 0xffffff)
    this.scene.time.delayedCall(this.hitFlashMs, () => {
      if (!this.active || token !== this.hitVisualToken) {
        return
      }
      this.clearTint()
      this.setTint(0xf87171)
      this.scene.time.delayedCall(this.hitFlashMs, () => {
        if (this.active && token === this.hitVisualToken) {
          this.clearTint()
        }
      })
    })

    this.scene.tweens.killTweensOf(this)
    this.setScale(this.baseScale)
    this.setAngle(0)

    this.scene.tweens.add({
      targets: this,
      scaleX: this.baseScale * 1.25,
      scaleY: this.baseScale * 0.78,
      angle: Phaser.Math.Between(-14, 14),
      duration: 65,
      yoyo: true,
      ease: 'Quad.easeOut',
      onComplete: () => {
        if (this.active) {
          this.setScale(this.baseScale)
          this.setAngle(0)
        }
      },
    })
  }

  private die(): void {
    if (this.dying) {
      return
    }

    this.dying = true
    this.scene.tweens.killTweensOf(this)
    spawnEnemyDeathEffect(
      this.scene,
      this.x,
      this.y,
      this.texture.key,
      this.scaleX,
      this.scaleY,
      this.flipX,
    )
    this.getArcadeBody().setVelocity(0, 0)
    this.disableBody(true, true)
    this.emit('died', this)
  }

  protected getArcadeBody(): Phaser.Physics.Arcade.Body {
    return this.body as Phaser.Physics.Arcade.Body
  }
}
