import Phaser from 'phaser'
import { TEXTURES } from '../config/gameConfig.ts'
import { createRunUpgrades, type RunUpgrades } from '../config/relics.ts'
import { DASH, HEAVY_ATTACK, LIGHT_ATTACK, PLAYER_STATS } from '../config/playerStats.ts'
import { spawnAttackArc } from '../effects/AttackArcEffect.ts'
import { unitsToPx } from '../utils/geometry.ts'
import { applyTintFill } from '../utils/tint.ts'
import type { InputController } from '../systems/InputController.ts'

export type AttackKind = 'light' | 'heavy'
type FacingSide = 'left' | 'right'

export type AttackEvent = {
  kind: AttackKind
  x: number
  y: number
  facing: number
  arcDegrees: number
  rangePx: number
  damage: number
  knockbackPx: number
  knockbackMs: number
  hitStopMs: number
}

export class Player extends Phaser.Physics.Arcade.Sprite {
  hp: number
  readonly maxHp: number
  readonly upgrades: RunUpgrades
  private readonly attackCooldownMultiplier: number

  private facing = 0
  private facingSide: FacingSide = 'right'
  private nextLightAt = 0
  private nextHeavyAt = 0
  private nextDashAt = 0
  private heavyReleaseAt = 0
  private heavyWindupFacing = 0
  private heavyWindupSide: FacingSide = 'right'
  private attackPoseUntil = 0
  private attackPoseSide: FacingSide = 'right'
  private currentPoseKey = ''
  private dashUntil = 0
  private dashIFrameUntil = 0
  private invulnerableUntil = 0
  private blinkUntil = 0
  private dead = false

  constructor(scene: Phaser.Scene, x: number, y: number, upgrades = createRunUpgrades(), initialHp?: number, attackCooldownMultiplier = 1) {
    super(scene, x, y, TEXTURES.playerIdleRight)

    this.upgrades = upgrades
    this.attackCooldownMultiplier = attackCooldownMultiplier
    this.maxHp = PLAYER_STATS.maxHp + upgrades.maxHpBonus
    this.hp = Phaser.Math.Clamp(initialHp ?? this.maxHp, 0, this.maxHp)

    scene.add.existing(this)
    scene.physics.add.existing(this)

    this.applyPoseTexture(TEXTURES.playerIdleRight, PLAYER_STATS.idleSpriteHeightPx)
    this.getArcadeBody().setCollideWorldBounds(true)

    this.setDepth(10)
  }

  tick(time: number, input: InputController): void {
    if (this.dead) {
      return
    }

    if (this.heavyReleaseAt > 0 && time >= this.heavyReleaseAt) {
      this.heavyReleaseAt = 0
      this.performAttack('heavy', this.heavyWindupFacing, this.heavyWindupSide)
    }

    if (input.justPressed('dash')) {
      this.tryDash(time, input)
    }
    if (input.justPressed('light')) {
      this.tryLightAttack(time)
    }
    if (input.justPressed('heavy')) {
      this.tryHeavyAttack(time)
    }

    this.applyMovement(input)
    this.updateVisualPose(time)
    this.updateInvulnerabilityVisual(time)
  }

  get isDashing(): boolean {
    return this.scene.time.now < this.dashUntil
  }

  get isDead(): boolean {
    return this.dead
  }

  get isHeavyWindingUp(): boolean {
    return this.heavyReleaseAt > 0 && this.scene.time.now < this.heavyReleaseAt
  }

  get isInvulnerable(): boolean {
    const now = this.scene.time.now
    return now < this.invulnerableUntil || now < this.dashIFrameUntil
  }

  get remainingDashCooldownMs(): number {
    return Math.max(0, this.nextDashAt - this.scene.time.now)
  }

  get remainingLightCooldownMs(): number {
    return Math.max(0, this.nextLightAt - this.scene.time.now)
  }

  get remainingHeavyCooldownMs(): number {
    return Math.max(0, this.nextHeavyAt - this.scene.time.now)
  }

  takeDamage(amount: number): boolean {
    if (this.dead || this.isInvulnerable) {
      return false
    }

    this.hp = Math.max(0, this.hp - amount)
    this.invulnerableUntil = this.scene.time.now + PLAYER_STATS.invulnerabilityMs
    this.blinkUntil = this.invulnerableUntil
    this.playDamageAnimation()

    if (this.hp <= 0) {
      this.die()
    }

    return true
  }

  private die(): void {
    if (this.dead) {
      return
    }

    this.dead = true
    this.blinkUntil = 0
    this.attackPoseUntil = 0
    this.updateVisualPose(this.scene.time.now)
    this.setTint(0x64748b)
    this.setAlpha(0.45)
    this.disableBody(false, false)
    this.emit('died')
  }

  private tryDash(time: number, input: InputController): void {
    if (time < this.nextDashAt || this.isDashing || this.isHeavyWindingUp) {
      return
    }

    const direction = new Phaser.Math.Vector2(input.movement.x, input.movement.y)
    if (direction.lengthSq() === 0) {
      direction.set(Math.cos(this.facing), Math.sin(this.facing))
    } else {
      direction.normalize()
    }

    this.nextDashAt = time + DASH.cooldownMs * this.upgrades.dashCooldownMultiplier
    this.dashUntil = time + DASH.durationMs
    this.dashIFrameUntil = time + DASH.iFrameMs
    this.facing = Math.atan2(direction.y, direction.x)
    this.updateFacingSide(direction.x)

    const speedPx = unitsToPx(DASH.speedUnitsPerSecond)
    this.getArcadeBody().setVelocity(direction.x * speedPx, direction.y * speedPx)
  }

  private tryLightAttack(time: number): void {
    if (time < this.nextLightAt || this.isDashing || this.isHeavyWindingUp) {
      return
    }

    this.nextLightAt = time + LIGHT_ATTACK.cooldownMs * this.attackCooldownMultiplier
    this.performAttack('light', this.facing, this.facingSide)
  }

  private tryHeavyAttack(time: number): void {
    if (time < this.nextHeavyAt || this.isDashing || this.isHeavyWindingUp) {
      return
    }

    this.nextHeavyAt = time + HEAVY_ATTACK.cooldownMs * this.attackCooldownMultiplier
    this.heavyReleaseAt = time + HEAVY_ATTACK.windupMs
    this.heavyWindupFacing = this.facing
    this.heavyWindupSide = this.facingSide
  }

  private performAttack(
    kind: AttackKind,
    facing: number,
    side: FacingSide,
  ): void {
    const config = kind === 'light' ? LIGHT_ATTACK : HEAVY_ATTACK
    const rangePx = unitsToPx(config.rangeUnits)

    this.attackPoseUntil = this.scene.time.now + config.poseMs
    this.attackPoseSide = side

    const attack: AttackEvent = {
      kind,
      x: this.x,
      y: this.y,
      facing,
      arcDegrees: config.arcDegrees,
      rangePx,
      damage: Math.round(config.damage * this.upgrades.damageMultiplier),
      knockbackPx: unitsToPx(config.knockbackUnitsPerSecond),
      knockbackMs: config.knockbackMs,
      hitStopMs: config.hitStopMs,
    }

    spawnAttackArc(this.scene, this.x, this.y, facing, rangePx, config.arcDegrees, {
      color: config.visualColor,
      alpha: config.visualAlpha,
      durationMs: config.visualMs,
    })
    this.emit('attack', attack)
  }

  private applyMovement(input: InputController): void {
    if (this.isDashing) {
      return
    }

    const speedPx = unitsToPx(PLAYER_STATS.speedUnitsPerSecond * this.upgrades.movementSpeedMultiplier)
    const body = this.getArcadeBody()
    const direction = input.movement

    body.setVelocity(direction.x * speedPx, direction.y * speedPx)

    if (direction.lengthSq() > 0 && !this.isHeavyWindingUp) {
      this.facing = Math.atan2(direction.y, direction.x)
      this.updateFacingSide(direction.x)
    }
  }

  private updateFacingSide(moveX: number): void {
    if (moveX < 0) {
      this.facingSide = 'left'
    } else if (moveX > 0) {
      this.facingSide = 'right'
    }
  }

  private updateVisualPose(time: number): void {
    const isAttacking = time < this.attackPoseUntil
    const side = isAttacking ? this.attackPoseSide : this.facingSide
    const textureKey = isAttacking
      ? side === 'left'
        ? TEXTURES.playerAttackLeft
        : TEXTURES.playerAttackRight
      : side === 'left'
        ? TEXTURES.playerIdleLeft
        : TEXTURES.playerIdleRight
    const targetHeightPx = isAttacking
      ? PLAYER_STATS.attackSpriteHeightPx
      : PLAYER_STATS.idleSpriteHeightPx

    this.applyPoseTexture(textureKey, targetHeightPx)
  }

  private applyPoseTexture(textureKey: string, targetHeightPx: number): void {
    if (this.currentPoseKey === textureKey) {
      return
    }

    this.currentPoseKey = textureKey
    this.setTexture(textureKey)

    const scale = targetHeightPx / this.height
    this.setScale(scale)

    const body = this.getArcadeBody()
    const radiusPx = unitsToPx(PLAYER_STATS.bodyRadiusUnits)
    const unscaledRadius = radiusPx / scale
    const offsetX = this.width / 2 - unscaledRadius
    const offsetY = this.height / 2 - unscaledRadius
    body.setCircle(unscaledRadius, offsetX, offsetY)
    body.updateFromGameObject()
  }

  private updateInvulnerabilityVisual(time: number): void {
    if (time >= this.blinkUntil) {
      this.clearTint()
      return
    }

    const pulse = Math.floor((this.blinkUntil - time) / PLAYER_STATS.blinkIntervalMs) % 2
    if (pulse === 0) {
      applyTintFill(this, 0xef4444)
    } else {
      this.clearTint()
    }
  }

  private playDamageAnimation(): void {
    const scaleX = this.scaleX
    const scaleY = this.scaleY
    this.scene.tweens.killTweensOf(this)
    this.setTint(0xef4444)
    this.scene.cameras.main.shake(100, 0.004)
    this.scene.tweens.add({
      targets: this,
      scaleX: scaleX * 1.22,
      scaleY: scaleY * 0.78,
      angle: Phaser.Math.Between(-8, 8),
      duration: 70,
      yoyo: true,
      ease: 'Quad.easeOut',
      onComplete: () => { if (!this.dead) { this.setScale(scaleX, scaleY); this.setAngle(0) } },
    })
  }

  private getArcadeBody(): Phaser.Physics.Arcade.Body {
    return this.body as Phaser.Physics.Arcade.Body
  }
}
