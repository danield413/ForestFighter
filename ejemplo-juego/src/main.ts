import Phaser from 'phaser'
import './style.css'
import { COLORS, GAME_HEIGHT, GAME_WIDTH, PHYSICS_DEBUG } from './config/gameConfig.ts'
import { ArenaScene } from './scenes/ArenaScene.ts'
import { BootScene } from './scenes/BootScene.ts'
import { StartScene } from './scenes/StartScene.ts'

const config: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  parent: 'app',
  width: GAME_WIDTH,
  height: GAME_HEIGHT,
  backgroundColor: COLORS.background,
  dom: {
    createContainer: true,
  },
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  physics: {
    default: 'arcade',
    arcade: {
      gravity: { x: 0, y: 0 },
      debug: PHYSICS_DEBUG,
    },
  },
  scene: [BootScene, StartScene, ArenaScene],
}

const game = new Phaser.Game(config)
Object.assign(window, { game })
