import Phaser from 'phaser'

type Phaser4TintSprite = Phaser.GameObjects.Sprite & {
  setTintMode?: (mode: number) => Phaser.GameObjects.Sprite
}

export function applyTintFill(
  sprite: Phaser.GameObjects.Sprite,
  color: number,
): void {
  const phaser4Sprite = sprite as Phaser4TintSprite
  const tintModes = (Phaser as unknown as { TintModes?: { FILL: number } }).TintModes

  if (typeof phaser4Sprite.setTintMode === 'function' && tintModes) {
    sprite.setTint(color)
    phaser4Sprite.setTintMode(tintModes.FILL)
    return
  }

  sprite.setTintFill(color)
}
