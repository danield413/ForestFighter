import Phaser from 'phaser'
import { applyTintFill } from '../utils/tint.ts'

export function spawnEnemyHitEffect(
  scene: Phaser.Scene,
  x: number,
  y: number,
  damage: number,
  knockbackX: number,
  knockbackY: number,
): void {
  const baseAngle =
    knockbackX !== 0 || knockbackY !== 0
      ? Math.atan2(knockbackY, knockbackX)
      : Phaser.Math.FloatBetween(0, Math.PI * 2)

  const sparkColors = [0xffffff, 0xfbbf24, 0xf87171]
  for (let i = 0; i < 6; i++) {
    const angle = baseAngle + Phaser.Math.FloatBetween(-0.85, 0.85)
    const distance = Phaser.Math.FloatBetween(18, 42)
    const radius = Phaser.Math.FloatBetween(2.5, 4.5)
    const color = sparkColors[i % sparkColors.length]

    const spark = scene.add.circle(x, y, radius, color, 1).setDepth(35)
    scene.tweens.add({
      targets: spark,
      x: x + Math.cos(angle) * distance,
      y: y + Math.sin(angle) * distance,
      scaleX: 0.2,
      scaleY: 0.2,
      alpha: 0,
      duration: Phaser.Math.Between(140, 220),
      ease: 'Quad.easeOut',
      onComplete: () => spark.destroy(),
    })
  }

  const label = scene.add
    .text(x + Phaser.Math.Between(-8, 8), y - 20, `-${damage}`, {
      fontFamily: 'monospace',
      fontSize: '18px',
      color: damage >= 50 ? '#fbbf24' : '#f8fafc',
      fontStyle: 'bold',
      stroke: '#0f172a',
      strokeThickness: 4,
    })
    .setOrigin(0.5)
    .setDepth(140)
    .setScale(1.15)

  scene.tweens.add({
    targets: label,
    y: label.y - 26,
    scaleX: 0.9,
    scaleY: 0.9,
    alpha: 0,
    duration: 420,
    ease: 'Quad.easeOut',
    onComplete: () => label.destroy(),
  })
}

export function spawnEnemyDeathEffect(
  scene: Phaser.Scene,
  x: number,
  y: number,
  textureKey: string,
  scaleX = 1,
  scaleY = 1,
  flipX = false,
): void {
  const ghost = scene.add
    .sprite(x, y, textureKey)
    .setDepth(30)
    .setScale(scaleX, scaleY)
    .setFlipX(flipX)
  applyTintFill(ghost, 0xf87171)

  scene.tweens.add({
    targets: ghost,
    scaleX: scaleX * 0.15,
    scaleY: scaleY * 0.15,
    angle: Phaser.Math.Between(-90, 90),
    alpha: 0,
    duration: 210,
    ease: 'Back.easeIn',
    onComplete: () => ghost.destroy(),
  })

  const ring = scene.add.circle(x, y, 14, 0xf87171, 0).setDepth(29)
  ring.setStrokeStyle(3, 0xfca5a5, 0.9)

  scene.tweens.add({
    targets: ring,
    scaleX: 2.3,
    scaleY: 2.3,
    alpha: 0,
    duration: 220,
    ease: 'Quad.easeOut',
    onComplete: () => ring.destroy(),
  })

  const burstColors = [0xf87171, 0xfb923c, 0xfef08a]
  for (let i = 0; i < 10; i++) {
    const angle = (Math.PI * 2 * i) / 10 + Phaser.Math.FloatBetween(-0.2, 0.2)
    const distance = Phaser.Math.FloatBetween(26, 56)
    const particle = scene.add
      .circle(
        x,
        y,
        Phaser.Math.FloatBetween(3, 5.5),
        burstColors[i % burstColors.length],
        1,
      )
      .setDepth(34)

    scene.tweens.add({
      targets: particle,
      x: x + Math.cos(angle) * distance,
      y: y + Math.sin(angle) * distance,
      scaleX: 0.1,
      scaleY: 0.1,
      alpha: 0,
      duration: Phaser.Math.Between(180, 290),
      ease: 'Cubic.easeOut',
      onComplete: () => particle.destroy(),
    })
  }
}
