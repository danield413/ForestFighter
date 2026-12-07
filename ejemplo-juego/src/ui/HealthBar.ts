import Phaser from 'phaser'

export class HealthBar {
  private readonly hpBars: Phaser.GameObjects.Rectangle[]
  private readonly dashBars: Phaser.GameObjects.Rectangle[]
  private readonly valueText: Phaser.GameObjects.Text
  private readonly waveText: Phaser.GameObjects.Text

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    barWidth = 220,
    hpHeight = 14,
  ) {
    const medallionX = x + 26
    const centerY = y + 25
    const frameLeft = medallionX + 16
    const frameRight = frameLeft + barWidth
    const tipX = frameRight + 22
    const dashHeight = 8
    const slotWidth = barWidth - 10

    const hpX = frameLeft + 5
    const hpY = centerY - 14
    const dashX = frameLeft + 5
    const dashY = centerY + 5

    this.drawBarFrame(scene, frameLeft, frameRight, tipX, centerY, hpX, hpY, slotWidth, hpHeight, dashX, dashY, dashHeight)
    this.drawSkullMedallion(scene, medallionX, centerY)

    this.hpBars = [
      scene
        .add.rectangle(hpX, hpY, slotWidth, hpHeight, 0x991b1b)
        .setOrigin(0, 0)
        .setDepth(101),
      scene
        .add.rectangle(hpX, hpY, slotWidth, hpHeight - 3, 0xdc2626)
        .setOrigin(0, 0)
        .setDepth(101),
      scene
        .add.rectangle(hpX, hpY + 1, slotWidth, 3, 0xf87171, 0.85)
        .setOrigin(0, 0)
        .setDepth(101),
    ]

    this.dashBars = [
      scene
        .add.rectangle(dashX, dashY, slotWidth, dashHeight, 0x0e7490)
        .setOrigin(0, 0)
        .setDepth(101),
      scene
        .add.rectangle(dashX, dashY + 1, slotWidth, 3, 0x22d3ee)
        .setOrigin(0, 0)
        .setDepth(101),
    ]

    this.valueText = scene
      .add.text(hpX + slotWidth - 6, hpY + hpHeight / 2, '', {
        fontFamily: 'monospace',
        fontSize: '11px',
        color: '#fef2f2',
        fontStyle: 'bold',
        stroke: '#1c1917',
        strokeThickness: 3,
      })
      .setOrigin(1, 0.5)
      .setDepth(102)

    const plaqueX = tipX + 12
    const plaqueY = centerY - 22
    const plaqueWidth = 144
    const plaqueHeight = 44
    this.drawWavePlaque(scene, plaqueX, plaqueY, plaqueWidth, plaqueHeight)

    this.waveText = scene
      .add.text(
        plaqueX + plaqueWidth / 2,
        plaqueY + plaqueHeight / 2,
        'OLEADA: 1\nENEMIGOS: 0',
        {
          fontFamily: 'Georgia, serif',
          fontSize: '13px',
          color: '#f5ebd6',
          fontStyle: 'bold',
          align: 'center',
          stroke: '#0c0a09',
          strokeThickness: 3,
          lineSpacing: 2,
        },
      )
      .setOrigin(0.5)
      .setDepth(102)
  }

  setValue(current: number, max: number, dashRatio = 1): void {
    const hpRatio = Phaser.Math.Clamp(current / max, 0, 1)
    const clampedDash = Phaser.Math.Clamp(dashRatio, 0, 1)

    for (const bar of this.hpBars) {
      bar.setScale(hpRatio, 1)
    }
    for (const bar of this.dashBars) {
      bar.setScale(clampedDash, 1)
    }

    this.valueText.setText(`${Math.max(0, Math.ceil(current))} / ${max}`)
  }

  setWaveInfo(wave: number, enemies: number): void {
    this.waveText.setText(`OLEADA: ${wave}\nENEMIGOS: ${enemies}`)
  }

  private drawBarFrame(
    scene: Phaser.Scene,
    left: number,
    right: number,
    tipX: number,
    centerY: number,
    hpX: number,
    hpY: number,
    slotWidth: number,
    hpHeight: number,
    dashX: number,
    dashY: number,
    dashHeight: number,
  ): void {
    const g = scene.add.graphics().setDepth(100)

    g.fillStyle(0x3f3a38, 1)
    g.lineStyle(2, 0x141212, 1)
    g.beginPath()
    g.moveTo(left, centerY - 21)
    g.lineTo(right, centerY - 21)
    g.lineTo(tipX, centerY)
    g.lineTo(right, centerY + 21)
    g.lineTo(left, centerY + 21)
    g.closePath()
    g.fillPath()
    g.strokePath()

    g.lineStyle(2, 0x78716c, 0.85)
    g.beginPath()
    g.moveTo(left + 2, centerY - 19)
    g.lineTo(right - 1, centerY - 19)
    g.lineTo(tipX - 3, centerY)
    g.strokePath()

    g.fillStyle(0x141111, 1)
    g.fillRect(hpX - 1, hpY - 1, slotWidth + 2, hpHeight + 2)
    g.fillRect(dashX - 1, dashY - 1, slotWidth + 2, dashHeight + 2)

    g.lineStyle(1, 0x57534e, 0.9)
    g.strokeRect(hpX - 1, hpY - 1, slotWidth + 2, hpHeight + 2)
    g.strokeRect(dashX - 1, dashY - 1, slotWidth + 2, dashHeight + 2)

    const gemX = right + 5
    g.fillStyle(0x1c1917, 1)
    g.fillCircle(gemX, centerY, 7)
    g.fillStyle(0xdc2626, 1)
    g.fillCircle(gemX, centerY, 5)
    g.fillStyle(0xfca5a5, 0.9)
    g.fillCircle(gemX - 1.5, centerY - 1.5, 1.8)
  }

  private drawSkullMedallion(
    scene: Phaser.Scene,
    cx: number,
    cy: number,
  ): void {
    const g = scene.add.graphics().setDepth(103)

    g.fillStyle(0x44403c, 1)
    g.lineStyle(2, 0x141212, 1)
    for (let i = 0; i < 8; i++) {
      const angle = (Math.PI * 2 * i) / 8
      const sx = cx + Math.cos(angle) * 24
      const sy = cy + Math.sin(angle) * 24
      g.fillCircle(sx, sy, 4.5)
      g.strokeCircle(sx, sy, 4.5)
    }

    g.fillStyle(0x57534e, 1)
    g.fillCircle(cx, cy, 23)
    g.strokeCircle(cx, cy, 23)

    g.fillStyle(0x5c2327, 1)
    g.fillCircle(cx, cy, 18)
    g.lineStyle(2, 0x291516, 1)
    g.strokeCircle(cx, cy, 18)

    g.fillStyle(0xd6d3d1, 1)
    g.fillEllipse(cx, cy - 2, 23, 21)
    g.fillRoundedRect(cx - 8, cy + 3, 16, 10, 3)

    g.fillStyle(0xf5f5f4, 0.9)
    g.fillEllipse(cx - 2, cy - 5, 15, 11)

    g.lineStyle(1.5, 0x1c1917, 1)
    g.strokeEllipse(cx, cy - 2, 23, 21)

    g.fillStyle(0x0c0a09, 1)
    g.fillEllipse(cx - 4.8, cy - 1, 5.5, 6.2)
    g.fillEllipse(cx + 4.8, cy - 1, 5.5, 6.2)

    g.beginPath()
    g.moveTo(cx, cy + 2)
    g.lineTo(cx - 2.3, cy + 6)
    g.lineTo(cx + 2.3, cy + 6)
    g.closePath()
    g.fillPath()

    g.lineStyle(1.2, 0x57534e, 0.9)
    g.lineBetween(cx + 3, cy - 10, cx + 1, cy - 5)

    g.lineStyle(1.4, 0x1c1917, 1)
    g.lineBetween(cx - 4, cy + 8.5, cx - 4, cy + 12.5)
    g.lineBetween(cx, cy + 8.5, cx, cy + 12.5)
    g.lineBetween(cx + 4, cy + 8.5, cx + 4, cy + 12.5)
  }

  private drawWavePlaque(
    scene: Phaser.Scene,
    x: number,
    y: number,
    width: number,
    height: number,
  ): void {
    const g = scene.add.graphics().setDepth(100)
    const cut = 8

    g.fillStyle(0x2d2320, 0.96)
    g.lineStyle(2, 0x141212, 1)
    g.beginPath()
    g.moveTo(x + cut, y)
    g.lineTo(x + width - cut, y)
    g.lineTo(x + width, y + cut)
    g.lineTo(x + width, y + height - cut)
    g.lineTo(x + width - cut, y + height)
    g.lineTo(x + cut, y + height)
    g.lineTo(x, y + height - cut)
    g.lineTo(x, y + cut)
    g.closePath()
    g.fillPath()
    g.strokePath()

    g.lineStyle(1.5, 0x78716c, 0.85)
    g.beginPath()
    g.moveTo(x + cut + 1, y + 3)
    g.lineTo(x + width - cut - 1, y + 3)
    g.lineTo(x + width - 3, y + cut + 1)
    g.lineTo(x + width - 3, y + height - cut - 1)
    g.lineTo(x + width - cut - 1, y + height - 3)
    g.lineTo(x + cut + 1, y + height - 3)
    g.lineTo(x + 3, y + height - cut - 1)
    g.lineTo(x + 3, y + cut + 1)
    g.closePath()
    g.strokePath()
  }
}
