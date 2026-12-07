import Phaser from 'phaser'
import type { Relic } from '../config/relics.ts'

export class RelicSelection {
  private readonly objects: Phaser.GameObjects.GameObject[] = []
  private readonly keys: Phaser.Input.Keyboard.Key[] = []
  private readonly expiresAt: number
  private readonly scene: Phaser.Scene
  private readonly choices: readonly Relic[]
  private readonly onSelect: (relic: Relic) => void
  private selected = false

  constructor(
    scene: Phaser.Scene,
    choices: readonly Relic[],
    onSelect: (relic: Relic) => void,
  ) {
    this.scene = scene
    this.choices = choices
    this.onSelect = onSelect
    this.expiresAt = scene.time.now + 10_000
    this.create()

    const keyboard = scene.input.keyboard
    if (keyboard) {
      const codes = Phaser.Input.Keyboard.KeyCodes
      this.keys.push(keyboard.addKey(codes.ONE), keyboard.addKey(codes.TWO), keyboard.addKey(codes.THREE))
      this.keys.forEach((key, index) => key.once('down', () => this.select(this.choices[index])))
    }
  }

  update(): void {
    const remaining = Math.max(0, this.expiresAt - this.scene.time.now)
    const countdown = Math.ceil(remaining / 1000)
    this.countdownText.setText(`Elige una reliquia · ${countdown}s\nClic o teclas 1, 2, 3`)
    if (remaining === 0) {
      this.select(Phaser.Utils.Array.GetRandom([...this.choices]))
    }
  }

  destroy(): void {
    this.keys.forEach((key) => key.destroy())
    this.objects.forEach((object) => object.destroy())
  }

  private countdownText!: Phaser.GameObjects.Text

  private create(): void {
    this.objects.push(
      this.scene.add.rectangle(640, 360, 1280, 720, 0x020617, 0.86).setDepth(300),
      this.scene.add.text(640, 118, 'GUARDIÁN ANCESTRAL DERROTADO', {
        fontFamily: 'Georgia, serif', fontSize: '34px', color: '#fde68a', fontStyle: 'bold',
        stroke: '#451a03', strokeThickness: 6,
      }).setOrigin(0.5).setDepth(301),
    )
    this.countdownText = this.scene.add.text(640, 172, '', {
      fontFamily: 'monospace', fontSize: '18px', color: '#e2e8f0', align: 'center',
    }).setOrigin(0.5).setDepth(301)
    this.objects.push(this.countdownText)

    const positions = [300, 640, 980]
    this.choices.forEach((relic, index) => {
      const card = this.scene.add.rectangle(positions[index], 410, 290, 285, 0x172554, 0.98)
        .setStrokeStyle(3, 0xfbbf24, 0.9).setDepth(301).setInteractive({ useHandCursor: true })
      const label = this.scene.add.text(positions[index], 340, `${index + 1}. ${relic.name}`, {
        fontFamily: 'Georgia, serif', fontSize: '22px', color: '#fef3c7', fontStyle: 'bold', align: 'center',
        wordWrap: { width: 250 },
      }).setOrigin(0.5).setDepth(302)
      const description = this.scene.add.text(positions[index], 425, `${relic.icon}\n${relic.description}`, {
        fontFamily: 'monospace', fontSize: '17px', color: '#dbeafe', align: 'center', wordWrap: { width: 240 },
        lineSpacing: 7,
      }).setOrigin(0.5).setDepth(302)
      card.on('pointerover', () => card.setFillStyle(0x1e3a8a, 1))
      card.on('pointerout', () => card.setFillStyle(0x172554, 0.98))
      card.on('pointerdown', () => this.select(relic))
      this.objects.push(card, label, description)
    })
  }

  private select(relic: Relic | undefined): void {
    if (this.selected || !relic) return
    this.selected = true
    this.onSelect(relic)
  }
}
