import Phaser from 'phaser'
import { BIOME_BOSS } from '../config/enemiesData.ts'
import { ChaserEnemy, type ChaserEnemyOptions } from './ChaserEnemy.ts'
import type { EnemyBase } from './EnemyBase.ts'
import type { Player } from './Player.ts'

export class BiomeBossEnemy extends ChaserEnemy {
  readonly isBoss = true

  private readonly glowAura: Phaser.GameObjects.Graphics
  private readonly hpBg: Phaser.GameObjects.Rectangle
  private readonly hpFill: Phaser.GameObjects.Rectangle
  private readonly hpText: Phaser.GameObjects.Text
  private readonly barWidth = 110

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    player: Player,
    speedMultiplier = 1,
    customOptions?: ChaserEnemyOptions,
  ) {
    super(scene, x, y, player, speedMultiplier, customOptions ?? BIOME_BOSS)

    this.setDepth(6)
    this.tryEnableSpriteGlow()

    this.glowAura = scene.add.graphics({ x, y }).setDepth(4)
    this.glowAura.fillStyle(0xdc2626, 0.16)
    this.glowAura.fillCircle(0, 0, 96)
    this.glowAura.fillStyle(0xef4444, 0.24)
    this.glowAura.fillCircle(0, 0, 74)
    this.glowAura.lineStyle(3, 0xf87171, 0.85)
    this.glowAura.strokeCircle(0, 0, 76)

    scene.tweens.add({
      targets: this.glowAura,
      scaleX: 1.14,
      scaleY: 1.14,
      alpha: 0.72,
      duration: 550,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    })

    const barY = y - 88
    this.hpBg = scene
      .add.rectangle(x, barY, this.barWidth + 4, 12, 0x1c1917, 0.92)
      .setStrokeStyle(1.5, 0xfca5a5, 0.9)
      .setDepth(25)

    this.hpFill = scene
      .add.rectangle(x - this.barWidth / 2, barY, this.barWidth, 8, 0xdc2626)
      .setOrigin(0, 0.5)
      .setDepth(26)

    this.hpText = scene
      .add.text(x, barY - 12, 'JEFE DE BIOMA', {
        fontFamily: 'Georgia, serif',
        fontSize: '12px',
        color: '#fecaca',
        fontStyle: 'bold',
        stroke: '#450a0a',
        strokeThickness: 3,
      })
      .setOrigin(0.5)
      .setDepth(26)

    this.once(Phaser.GameObjects.Events.DESTROY, () => this.cleanupVisuals())
  }

  override takeDamage(
    damage: number,
    knockbackX: number,
    knockbackY: number,
    knockbackMs: number,
  ): void {
    super.takeDamage(damage, knockbackX * 0.45, knockbackY * 0.45, knockbackMs)
    const ratio = Phaser.Math.Clamp(this.hp / this.maxHp, 0, 1)
    this.hpFill.setScale(ratio, 1)
  }

  override updateAI(time: number, enemies: EnemyBase[]): void {
    super.updateAI(time, enemies)
    if (!this.active) {
      return
    }

    this.glowAura.setPosition(this.x, this.y)
    const barY = this.y - 88
    this.hpBg.setPosition(this.x, barY)
    this.hpFill.setPosition(this.x - this.barWidth / 2, barY)
    this.hpText.setPosition(this.x, barY - 12)
  }

  private tryEnableSpriteGlow(): void {
    const spriteWithFx = this as unknown as {
      preFX?: {
        addGlow?: (
          color?: number,
          outerStrength?: number,
          innerStrength?: number,
          knockout?: boolean,
          quality?: number,
          distance?: number,
        ) => unknown
      }
    }
    spriteWithFx.preFX?.addGlow?.(0xef4444, 5, 0, false, 0.15, 14)
  }

  private cleanupVisuals(): void {
    this.scene?.tweens.killTweensOf(this.glowAura)
    this.glowAura.destroy()
    this.hpBg.destroy()
    this.hpFill.destroy()
    this.hpText.destroy()
  }
}
