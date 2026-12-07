import Phaser from 'phaser'

export type InputAction =
  | 'light'
  | 'heavy'
  | 'dash'
  | 'debugSpawn'
  | 'restart'
  | 'pause'

type MoveKeys = {
  up: Phaser.Input.Keyboard.Key
  down: Phaser.Input.Keyboard.Key
  left: Phaser.Input.Keyboard.Key
  right: Phaser.Input.Keyboard.Key
  upAlt: Phaser.Input.Keyboard.Key
  downAlt: Phaser.Input.Keyboard.Key
  leftAlt: Phaser.Input.Keyboard.Key
  rightAlt: Phaser.Input.Keyboard.Key
  light: Phaser.Input.Keyboard.Key
  heavy: Phaser.Input.Keyboard.Key
  dash: Phaser.Input.Keyboard.Key
  debugSpawn: Phaser.Input.Keyboard.Key
  restart: Phaser.Input.Keyboard.Key
  pause: Phaser.Input.Keyboard.Key
}

export class InputController {
  readonly movement = new Phaser.Math.Vector2()

  private readonly keys: MoveKeys
  private readonly pressed = new Set<InputAction>()

  constructor(scene: Phaser.Scene) {
    const keyboard = scene.input.keyboard
    if (!keyboard) {
      throw new Error('Keyboard input is not available')
    }

    const codes = Phaser.Input.Keyboard.KeyCodes
    this.keys = {
      up: keyboard.addKey(codes.W),
      down: keyboard.addKey(codes.S),
      left: keyboard.addKey(codes.A),
      right: keyboard.addKey(codes.D),
      upAlt: keyboard.addKey(codes.UP),
      downAlt: keyboard.addKey(codes.DOWN),
      leftAlt: keyboard.addKey(codes.LEFT),
      rightAlt: keyboard.addKey(codes.RIGHT),
      light: keyboard.addKey(codes.J),
      heavy: keyboard.addKey(codes.K),
      dash: keyboard.addKey(codes.SPACE),
      debugSpawn: keyboard.addKey(codes.T),
      restart: keyboard.addKey(codes.R),
      pause: keyboard.addKey(codes.ESC),
    }

    this.keys.light.on('down', () => this.pressed.add('light'))
    this.keys.heavy.on('down', () => this.pressed.add('heavy'))
    this.keys.dash.on('down', () => this.pressed.add('dash'))
    this.keys.debugSpawn.on('down', () => this.pressed.add('debugSpawn'))
    this.keys.restart.on('down', () => this.pressed.add('restart'))
    this.keys.pause.on('down', () => this.pressed.add('pause'))
  }

  update(): void {
    const x =
      Number(this.keys.right.isDown || this.keys.rightAlt.isDown) -
      Number(this.keys.left.isDown || this.keys.leftAlt.isDown)
    const y =
      Number(this.keys.down.isDown || this.keys.downAlt.isDown) -
      Number(this.keys.up.isDown || this.keys.upAlt.isDown)

    this.movement.set(x, y)
    if (this.movement.lengthSq() > 0) {
      this.movement.normalize()
    }
  }

  justPressed(action: InputAction): boolean {
    if (!this.pressed.has(action)) {
      return false
    }
    this.pressed.delete(action)
    return true
  }

  clearBuffered(): void {
    this.pressed.clear()
    this.movement.set(0, 0)
  }
}
