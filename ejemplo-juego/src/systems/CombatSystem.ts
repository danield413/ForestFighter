import Phaser from 'phaser'
import { EnemyBase } from '../entities/EnemyBase.ts'
import type { AttackEvent, Player } from '../entities/Player.ts'
import { degToRad, isTargetInArc } from '../utils/geometry.ts'

export class CombatSystem {
  private readonly scene: Phaser.Scene
  private readonly player: Player
  private readonly enemies: Phaser.Physics.Arcade.Group
  private readonly handleAttack: (attack: AttackEvent) => void
  private hitStopToken = 0

  constructor(
    scene: Phaser.Scene,
    player: Player,
    enemies: Phaser.Physics.Arcade.Group,
  ) {
    this.scene = scene
    this.player = player
    this.enemies = enemies
    this.handleAttack = (attack) => this.resolveAttack(attack)

    this.player.on('attack', this.handleAttack)
    this.scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.player.off('attack', this.handleAttack)
    })
  }

  private resolveAttack(attack: AttackEvent): void {
    const halfArc = degToRad(attack.arcDegrees) / 2
    let hits = 0

    for (const child of [...this.enemies.getChildren()]) {
      if (!(child instanceof EnemyBase) || !child.active) {
        continue
      }

      const targetRadiusPx =
        (child.body as Phaser.Physics.Arcade.Body | null)?.halfWidth ?? 0

      if (
        !isTargetInArc(
          attack.x,
          attack.y,
          attack.facing,
          attack.rangePx,
          halfArc,
          child.x,
          child.y,
          targetRadiusPx,
        )
      ) {
        continue
      }

      const dx = child.x - attack.x
      const dy = child.y - attack.y
      const distance = Math.hypot(dx, dy)
      const directionX = distance > 0 ? dx / distance : Math.cos(attack.facing)
      const directionY = distance > 0 ? dy / distance : Math.sin(attack.facing)

      child.takeDamage(
        attack.damage,
        directionX * attack.knockbackPx,
        directionY * attack.knockbackPx,
        attack.knockbackMs,
      )
      hits++
    }

    if (hits > 0 && attack.hitStopMs > 0) {
      this.applyHitStop(attack.hitStopMs)
    }
    if (hits > 0) this.scene.events.emit('attack-hit', hits)
  }

  private applyHitStop(durationMs: number): void {
    const token = ++this.hitStopToken
    this.scene.physics.world.pause()

    this.scene.time.delayedCall(durationMs, () => {
      if (token !== this.hitStopToken) {
        return
      }
      this.scene.physics.world.resume()
    })
  }
}
