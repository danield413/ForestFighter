import Phaser from 'phaser'
import { GAME_HEIGHT, GAME_WIDTH } from '../config/gameConfig.ts'

export type PauseMenuCallbacks = {
  onResume: () => void
  onRestart: () => void
  onMainMenu: () => void
}

type PauseButtonSpec = {
  label: string
  fill: number
  hoverFill: number
  border: number
  onClick: () => void
}

export class PauseMenu {
  private readonly container: Phaser.GameObjects.Container
  private readonly subtitleText: Phaser.GameObjects.Text

  constructor(scene: Phaser.Scene, callbacks: PauseMenuCallbacks) {
    const cx = GAME_WIDTH / 2
    const cy = GAME_HEIGHT / 2

    const backdrop = scene.add
      .rectangle(cx, cy, GAME_WIDTH, GAME_HEIGHT, 0x020617, 0.74)
      .setInteractive()

    const panel = scene.add.graphics()
    const panelWidth = 370
    const panelHeight = 320
    const px = cx - panelWidth / 2
    const py = cy - panelHeight / 2
    const cut = 14

    panel.fillStyle(0x1f1917, 0.97)
    panel.lineStyle(3, 0x78716c, 1)
    panel.beginPath()
    panel.moveTo(px + cut, py)
    panel.lineTo(px + panelWidth - cut, py)
    panel.lineTo(px + panelWidth, py + cut)
    panel.lineTo(px + panelWidth, py + panelHeight - cut)
    panel.lineTo(px + panelWidth - cut, py + panelHeight)
    panel.lineTo(px + cut, py + panelHeight)
    panel.lineTo(px, py + panelHeight - cut)
    panel.lineTo(px, py + cut)
    panel.closePath()
    panel.fillPath()
    panel.strokePath()

    panel.lineStyle(1.5, 0x44403c, 0.9)
    panel.strokeRect(px + 10, py + 10, panelWidth - 20, panelHeight - 20)

    const title = scene.add
      .text(cx, py + 42, 'PAUSA', {
        fontFamily: 'Georgia, serif',
        fontSize: '36px',
        color: '#fef3c7',
        fontStyle: 'bold',
        stroke: '#0c0a09',
        strokeThickness: 6,
      })
      .setOrigin(0.5)

    this.subtitleText = scene.add
      .text(cx, py + 78, '', {
        fontFamily: 'monospace',
        fontSize: '13px',
        color: '#cbd5e1',
      })
      .setOrigin(0.5)

    const hint = scene.add
      .text(cx, py + panelHeight - 24, 'Pulsa ESC para continuar', {
        fontFamily: 'monospace',
        fontSize: '12px',
        color: '#94a3b8',
      })
      .setOrigin(0.5)

    const buttons: PauseButtonSpec[] = [
      {
        label: 'Reanudar',
        fill: 0x365314,
        hoverFill: 0x4d7c0f,
        border: 0x84cc16,
        onClick: callbacks.onResume,
      },
      {
        label: 'Reiniciar',
        fill: 0x3f332b,
        hoverFill: 0x57463b,
        border: 0xa8a29e,
        onClick: callbacks.onRestart,
      },
      {
        label: 'Menú principal',
        fill: 0x681713,
        hoverFill: 0x991b1b,
        border: 0xf87171,
        onClick: callbacks.onMainMenu,
      },
    ]

    const children: Phaser.GameObjects.GameObject[] = [
      backdrop,
      panel,
      title,
      this.subtitleText,
      hint,
    ]

    buttons.forEach((spec, index) => {
      const btnY = py + 128 + index * 54
      const btnBg = scene.add
        .rectangle(cx, btnY, 248, 42, spec.fill)
        .setStrokeStyle(2, spec.border, 0.9)
        .setInteractive({ useHandCursor: true })

      const btnLabel = scene.add
        .text(cx, btnY, spec.label, {
          fontFamily: 'Georgia, serif',
          fontSize: '19px',
          color: '#f8fafc',
          fontStyle: 'bold',
          stroke: '#0c0a09',
          strokeThickness: 3,
        })
        .setOrigin(0.5)

      btnBg.on('pointerover', () => btnBg.setFillStyle(spec.hoverFill))
      btnBg.on('pointerout', () => btnBg.setFillStyle(spec.fill))
      btnBg.on('pointerup', () => spec.onClick())

      children.push(btnBg, btnLabel)
    })

    this.container = scene.add.container(0, 0, children).setDepth(220).setVisible(false)
  }

  show(playerName: string, difficultyLabel: string, wave: number): void {
    this.subtitleText.setText(`${playerName} · ${difficultyLabel} · Oleada ${wave}`)
    this.container.setVisible(true)
  }

  hide(): void {
    this.container.setVisible(false)
  }
}
