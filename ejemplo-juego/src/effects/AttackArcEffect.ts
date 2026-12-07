import Phaser from 'phaser'

export type ArcVisualOptions = {
  color: number
  alpha: number
  durationMs: number
}

export function spawnAttackArc(
  scene: Phaser.Scene,
  originX: number,
  originY: number,
  facing: number,
  rangePx: number,
  arcDegrees: number,
  options: ArcVisualOptions,
): void {
  const halfArc = Phaser.Math.DegToRad(arcDegrees) / 2
  const graphics = scene.add.graphics({ x: originX, y: originY })

  graphics.setDepth(20)
  graphics.fillStyle(options.color, options.alpha)
  graphics.beginPath()
  graphics.moveTo(0, 0)
  graphics.arc(0, 0, rangePx, -halfArc, halfArc, false)
  graphics.closePath()
  graphics.fillPath()

  graphics.lineStyle(2, options.color, Math.min(1, options.alpha + 0.35))
  graphics.beginPath()
  graphics.arc(0, 0, rangePx, -halfArc, halfArc, false)
  graphics.strokePath()
  graphics.setRotation(facing)

  scene.tweens.add({
    targets: graphics,
    alpha: 0,
    duration: options.durationMs,
    ease: 'Quad.easeOut',
    onComplete: () => graphics.destroy(),
  })
}
