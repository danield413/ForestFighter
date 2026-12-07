import Phaser from 'phaser'
import { DIFFICULTIES, type DifficultyId } from '../config/difficultyData.ts'
import { BIOME_BOSS, BIOME_BOSS_TEXTURES, BIOME_ENEMY_SKINS, CHASER_ENEMY } from '../config/enemiesData.ts'
import { addRelic, chooseRelics, createRunUpgrades, RELICS, type RunUpgrades } from '../config/relics.ts'
import {
  ARENA_COLS,
  ARENA_HEIGHT,
  ARENA_ROWS,
  ARENA_WIDTH,
  ARENA_X,
  ARENA_Y,
  COLORS,
  GAME_HEIGHT,
  GAME_WIDTH,
  MUSIC,
  SCENE_KEYS,
  TEXTURES,
  UNIT,
} from '../config/gameConfig.ts'
import { HEALTH_PICKUP } from '../config/pickupsData.ts'
import { DASH, PLAYER_STATS } from '../config/playerStats.ts'
import { WAVES } from '../config/wavesData.ts'
import { BiomeBossEnemy } from '../entities/BiomeBossEnemy.ts'
import { ChaserEnemy } from '../entities/ChaserEnemy.ts'
import { EnemyBase } from '../entities/EnemyBase.ts'
import { Player } from '../entities/Player.ts'
import { CombatSystem } from '../systems/CombatSystem.ts'
import { DebugSpawner } from '../systems/DebugSpawner.ts'
import { InputController } from '../systems/InputController.ts'
import { WaveManager, type WaveConfig } from '../systems/WaveManager.ts'
import { HealthBar } from '../ui/HealthBar.ts'
import { PauseMenu } from '../ui/PauseMenu.ts'
import { RelicSelection } from '../ui/RelicSelection.ts'
import { unitsToPx } from '../utils/geometry.ts'
import { zzfx } from '../audio/zzfx.ts'
import { saveScore } from '../systems/Leaderboard.ts'

export type ArenaStartData = {
  playerName?: string
  difficulty?: DifficultyId
  biome?: number
  upgrades?: RunUpgrades
  playerHp?: number
  score?: number
  overwriteRanking?: boolean
  cycle?: number
}

export class ArenaScene extends Phaser.Scene {
  player!: Player
  enemies!: Phaser.Physics.Arcade.Group
  waves!: WaveManager
  healthPickup: Phaser.Physics.Arcade.Image | null = null
  score = 0
  isGameOver = false

  private playerName = 'Guerrero'
  private difficulty: DifficultyId = 'normal'
  private isPaused = false
  private inputController!: InputController
  private debugSpawner!: DebugSpawner
  private waveBanner!: Phaser.GameObjects.Text
  private bossBanner!: Phaser.GameObjects.Text
  private bossFilterOverlay!: Phaser.GameObjects.Rectangle
  private bossVignette!: Phaser.GameObjects.Graphics
  private healthBar!: HealthBar
  private pauseMenu!: PauseMenu
  private scoreText!: Phaser.GameObjects.Text
  private biome = 1
  private upgrades = createRunUpgrades()
  private playerHp?: number
  private relicSelection?: RelicSelection
  private readonly bossClearedEnemies = new Set<EnemyBase>()
  private lastKillAt = -Infinity
  private killStreak = 0
  private overwriteRanking = false
  private cycle = 1

  constructor() {
    super(SCENE_KEYS.arena)
  }

  init(data?: ArenaStartData): void {
    if (data?.playerName) {
      this.playerName = data.playerName
    }
    if (data?.difficulty) {
      this.difficulty = data.difficulty
    }
    this.biome = data?.biome ?? 1
    this.upgrades = data?.upgrades ?? createRunUpgrades()
    this.playerHp = data?.playerHp
    this.score = data?.score ?? 0
    this.overwriteRanking = data?.overwriteRanking ?? false
    this.cycle = data?.cycle ?? 1
  }

  create(): void {
    this.input.keyboard?.enableGlobalCapture()
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.input.keyboard?.clearCaptures()
      this.input.keyboard?.disableGlobalCapture()
    })
    this.playBiomeMusic()
    this.isGameOver = false
    this.isPaused = false
    this.time.paused = false
    this.physics.world.resume()
    this.healthPickup = null
    this.bossClearedEnemies.clear()
    this.relicSelection?.destroy()
    this.relicSelection = undefined
    this.cameras.main.setBackgroundColor(COLORS.background)
    this.createBackground()
    this.drawArena()
    this.createBossFilter()

    this.physics.world.setBounds(ARENA_X, ARENA_Y, ARENA_WIDTH, ARENA_HEIGHT)
    this.cameras.main.setBounds(0, 0, GAME_WIDTH, GAME_HEIGHT)

    this.player = new Player(
      this,
      ARENA_X + ARENA_WIDTH / 2,
      ARENA_Y + ARENA_HEIGHT / 2,
      this.upgrades,
      this.playerHp,
      DIFFICULTIES[this.difficulty].attackCooldownMultiplier,
    )
    this.player.once('died', () => this.handlePlayerDeath())
    this.enemies = this.physics.add.group()
    this.inputController = new InputController(this)
    this.debugSpawner = new DebugSpawner((x, y) => this.spawnChaser(x, y))

    new CombatSystem(this, this.player, this.enemies)

    this.createWaveBanner()
    this.createBossBanner()
    this.healthBar = new HealthBar(this, 16, 74)
    this.healthBar.setValue(this.player.hp, this.player.maxHp, 1)
    this.createScoreText()
    this.createBiomeText()
    this.createPlayerNameText()
    this.createRelicHud()
    this.player.on('attack', (attack: { kind: string }) => zzfx(attack.kind === 'heavy' ? 100 : 180, 0.07, 0.05))
    this.events.on('attack-hit', (hits: number) => this.showCombatAlert(hits >= 2 ? '¡GOLPE MÚLTIPLE!' : '¡BUEN GOLPE!', '#a7f3d0'))
    this.pauseMenu = new PauseMenu(this, {
      onResume: () => this.resumeGame(),
      onRestart: () => {
        this.resumeGame()
        this.scene.restart({
          playerName: this.playerName,
          difficulty: this.difficulty,
          biome: this.biome,
          upgrades: this.upgrades,
          score: this.score,
          overwriteRanking: this.overwriteRanking,
          cycle: this.cycle,
        })
      },
      onMainMenu: () => {
        this.resumeGame()
        this.scene.start(SCENE_KEYS.start)
      },
    })
    this.waves = new WaveManager(
      this,
      this.getWaveConfig(),
      (x, y) => this.spawnChaser(x, y),
      (wave, count) => this.handleWaveStarted(wave, count),
    )
    this.waves.start()
    this.healthBar.setWaveInfo(
      this.waves.currentWave,
      this.enemies.countActive(true),
    )
  }

  private playBiomeMusic(): void {
    this.sound.stopByKey(MUSIC.start)
    const track = this.biome % 2 === 1 ? MUSIC.biome1 : MUSIC.biome2
    this.sound.stopByKey(track === MUSIC.biome1 ? MUSIC.biome2 : MUSIC.biome1)
    if (!this.sound.get(track)?.isPlaying) {
      this.sound.play(track, { loop: true, volume: 0.45 })
    }
  }

  update(time: number): void {
    if (this.relicSelection) {
      this.relicSelection.update()
      return
    }
    this.inputController.update()
    const pausePressed = this.inputController.justPressed('pause')
    const restartPressed = this.inputController.justPressed('restart')

    if (this.isGameOver) {
      if (restartPressed) {
        this.scene.restart({
          playerName: this.playerName,
          difficulty: this.difficulty,
          biome: this.biome,
          upgrades: this.upgrades,
          score: this.score,
          overwriteRanking: this.overwriteRanking,
          cycle: this.cycle,
        })
      }
      return
    }

    if (pausePressed) {
      if (this.isPaused) {
        this.resumeGame()
      } else {
        this.pauseGame()
      }
      return
    }

    if (this.isPaused) {
      return
    }

    if (this.inputController.justPressed('debugSpawn')) {
      this.debugSpawner.spawnTen()
    }

    this.player.tick(time, this.inputController)

    const enemies = this.enemies.getChildren() as ChaserEnemy[]
    for (const enemy of enemies) {
      if (enemy.active) {
        enemy.updateAI(time, enemies)
        if (enemy.tryAttack(time)) {
          this.showDamageNumber(enemy.contactDamage)
          zzfx(85, 0.1, 0.07, 'square')
        }
      }
    }

    const dashRatio =
      1 - Phaser.Math.Clamp(
        this.player.remainingDashCooldownMs / (DASH.cooldownMs * this.upgrades.dashCooldownMultiplier),
        0,
        1,
      )
    this.healthBar.setValue(this.player.hp, this.player.maxHp, dashRatio)
    this.healthBar.setWaveInfo(
      this.waves.currentWave,
      this.enemies.countActive(true),
    )
  }

  private spawnChaser(x: number, y: number): ChaserEnemy {
    const difficulty = DIFFICULTIES[this.difficulty]
    const cycleScale = this.getCycleScale()
    const skins = BIOME_ENEMY_SKINS[Math.min(this.biome, 4)]
    const skin = skins[Phaser.Math.Between(0, skins.length - 1)]
    const speedVariation = Phaser.Math.FloatBetween(0.84, 1.18) * (this.difficulty === 'dificil' ? 1.12 : this.difficulty === 'normal' ? 1.05 : 1)
    const enemy = new ChaserEnemy(this, x, y, this.player, difficulty.enemySpeedMultiplier * speedVariation * cycleScale.speed, {
      ...CHASER_ENEMY,
      ...skin,
      maxHp: Math.round(CHASER_ENEMY.maxHp * difficulty.enemyHpMultiplier * cycleScale.hp),
      contactDamage: Math.round(CHASER_ENEMY.contactDamage * cycleScale.damage),
      attackRangeUnits: Phaser.Math.FloatBetween(0.8, 1.35) * (this.difficulty === 'dificil' ? 1.35 : this.difficulty === 'normal' ? 1.15 : 1) * cycleScale.range,
    })
    this.registerEnemy(enemy)
    return enemy
  }

  private spawnBiomeBoss(): BiomeBossEnemy {
    const centerX = ARENA_X + ARENA_WIDTH / 2
    const centerY = ARENA_Y + ARENA_HEIGHT / 2
    const awayAngle = Math.atan2(centerY - this.player.y, centerX - this.player.x)
    const spawnDistance = unitsToPx(5.5)
    const spawnX = Phaser.Math.Clamp(
      centerX + Math.cos(awayAngle) * spawnDistance,
      ARENA_X + 90,
      ARENA_X + ARENA_WIDTH - 90,
    )
    const spawnY = Phaser.Math.Clamp(
      centerY + Math.sin(awayAngle) * spawnDistance,
      ARENA_Y + 90,
      ARENA_Y + ARENA_HEIGHT - 90,
    )

    const difficulty = DIFFICULTIES[this.difficulty]
    const cycleScale = this.getCycleScale()
    const boss = new BiomeBossEnemy(
      this,
      spawnX,
      spawnY,
      this.player,
      difficulty.enemySpeedMultiplier * cycleScale.speed,
      { ...BIOME_BOSS, texture: BIOME_BOSS_TEXTURES[Math.min(this.biome, 4)], maxHp: Math.round(BIOME_BOSS.maxHp * difficulty.bossHpMultiplier * cycleScale.bossHp), contactDamage: Math.round(BIOME_BOSS.contactDamage * cycleScale.damage), attackRangeUnits: 1.5 * cycleScale.range },
    )
    this.registerEnemy(boss, () => {
      this.setBossFilterActive(false)
      this.killRemainingEnemies()
      this.advanceAfterBoss()
    })
    return boss
  }

  private advanceAfterBoss(): void {
    if (this.biome === 4) {
      this.restartAtNextCycle()
      return
    }
    const choices = chooseRelics(3, this.upgrades.relics)
    if (choices.length === 0) {
      this.restartBiome(this.biome + 1, this.upgrades, this.cycle)
      return
    }
    this.openRelicSelection(choices)
  }

  private openRelicSelection(choices: ReturnType<typeof chooseRelics>): void {
    if (this.relicSelection || this.isGameOver) {
      return
    }

    this.waves.stop()
    this.inputController.clearBuffered()
    this.physics.world.pause()
    this.relicSelection = new RelicSelection(this, choices, (relic) => {
      const upgrades = addRelic(this.upgrades, relic)

      this.relicSelection?.destroy()
      this.relicSelection = undefined
      this.restartBiome(this.biome + 1, upgrades, this.cycle)
    })
  }

  private restartAtNextCycle(): void {
    this.showCombatAlert(`¡VUELTA ${this.cycle + 1}!`, '#fef08a')
    this.restartBiome(1, this.upgrades, this.cycle + 1)
  }

  private restartBiome(biome: number, upgrades: RunUpgrades, cycle: number): void {
    const maxHp = PLAYER_STATS.maxHp + upgrades.maxHpBonus
    this.waves.stop()
    this.scene.restart({ playerName: this.playerName, difficulty: this.difficulty, biome, cycle, upgrades, playerHp: maxHp, score: this.score, overwriteRanking: this.overwriteRanking })
  }

  private registerEnemy(enemy: EnemyBase, onBeforeCheckRemaining?: () => void): void {
    this.enemies.add(enemy)
    enemy.once('died', () => {
      const clearedByBoss = this.bossClearedEnemies.delete(enemy)
      if (!clearedByBoss) {
        this.addDefeatPoints(enemy)
      }
      this.enemies.remove(enemy, true, true)
      onBeforeCheckRemaining?.()
      const remaining = this.enemies.countActive(true)
      if (remaining === 0) {
        this.expireHealthPickup()
      }
      this.waves.handleEnemyDeath(remaining)
    })
  }

  private addDefeatPoints(enemy: EnemyBase): void {
    const basePoints = enemy instanceof BiomeBossEnemy
      ? 1500
      : enemy.texture.key.includes('fantasma') || enemy.texture.key.includes('espectro')
        ? 250
        : 100
    const points = Math.round(basePoints * DIFFICULTIES[this.difficulty].scoreMultiplier)
    this.addScorePoints(points)
    zzfx(enemy instanceof BiomeBossEnemy ? 70 : 120, 0.12, 0.08, 'sawtooth')
    this.registerKillAlert()
    this.showFloatingText(`+${points} PTS`, '#fbbf24', enemy.x, enemy.y - 24)
  }

  private addScorePoints(points: number): void {
    this.score += points
    this.scoreText.setText(`PUNTOS ${this.score}`)
  }

  private getWaveConfig(): WaveConfig {
    const multiplier = this.difficulty === 'facil' ? 1 : this.difficulty === 'normal' ? 1.65 : 2.35
    const cycleMultiplier = 1 + (this.cycle - 1) * 0.32
    return { ...WAVES, initialEnemies: Math.round(WAVES.initialEnemies * multiplier * cycleMultiplier), enemiesPerWave: Math.max(1, Math.round(WAVES.enemiesPerWave * multiplier * cycleMultiplier)) }
  }

  private getCycleScale(): { speed: number; hp: number; bossHp: number; damage: number; range: number } {
    const round = this.cycle - 1
    return { speed: 1 + round * 0.1, hp: 1 + round * 0.18, bossHp: 1 + round * 0.28, damage: 1 + round * 0.16, range: 1 + round * 0.06 }
  }

  private registerKillAlert(): void {
    const now = this.time.now
    this.killStreak = now - this.lastKillAt < 800 ? this.killStreak + 1 : 1
    this.lastKillAt = now
    if (this.killStreak >= 2) this.showCombatAlert(this.killStreak === 2 ? '¡DOBLE BAJA!' : `¡${this.killStreak} BAJAS!`, '#fbbf24')
  }

  private showCombatAlert(label: string, color: string): void {
    const text = this.add.text(GAME_WIDTH / 2, 135, label, { fontFamily: 'Georgia, serif', fontSize: '27px', color, fontStyle: 'bold', stroke: '#0f172a', strokeThickness: 5 }).setOrigin(0.5).setDepth(170)
    this.tweens.add({ targets: text, y: 105, alpha: 0, duration: 700, ease: 'Quad.easeOut', onComplete: () => text.destroy() })
  }

  private killRemainingEnemies(): void {
    for (const child of [...this.enemies.getChildren()]) {
      if (child instanceof EnemyBase && child.active) {
        this.bossClearedEnemies.add(child)
        child.forceKill()
      }
    }
  }

  private handleWaveStarted(wave: number, enemyCount: number): void {
    if (wave === BIOME_BOSS.wave) {
      this.spawnBiomeBoss()
      this.setBossFilterActive(true)
      this.showBossBanner()
    } else {
      this.showWaveBanner(wave, enemyCount)
    }

    if (wave % HEALTH_PICKUP.waveInterval === 0) {
      this.spawnHealthPickup()
    }
  }

  private spawnHealthPickup(): void {
    this.expireHealthPickup()

    const centerX = ARENA_X + ARENA_WIDTH / 2
    const centerY = ARENA_Y + ARENA_HEIGHT / 2
    let x = centerX
    let y = centerY

    for (let attempt = 0; attempt < 8; attempt++) {
      const angle = Phaser.Math.FloatBetween(0, Math.PI * 2)
      const distance = unitsToPx(Phaser.Math.FloatBetween(3, 6))
      x = centerX + Math.cos(angle) * distance
      y = centerY + Math.sin(angle) * distance

      const playerDistance = Phaser.Math.Distance.Between(x, y, this.player.x, this.player.y)
      if (playerDistance >= unitsToPx(2)) {
        break
      }
    }

    const pickup = this.physics.add.image(x, y, TEXTURES.healthPickup)
    const baseScale = HEALTH_PICKUP.displayHeightPx / pickup.height
    pickup.setScale(baseScale)
    pickup.setDepth(8)
    pickup.setImmovable(true)
    const body = pickup.body as Phaser.Physics.Arcade.Body
    const unscaledRadius = HEALTH_PICKUP.bodyRadiusPx / baseScale
    const offsetX = pickup.width / 2 - unscaledRadius
    const offsetY = pickup.height / 2 - unscaledRadius
    body.setCircle(unscaledRadius, offsetX, offsetY)
    body.updateFromGameObject()

    this.tweens.add({
      targets: pickup,
      scaleX: baseScale * 1.14,
      scaleY: baseScale * 1.14,
      duration: 450,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    })

    this.healthPickup = pickup
    this.physics.add.overlap(this.player, pickup, () => this.collectHealthPickup())
  }

  private collectHealthPickup(): void {
    if (!this.healthPickup || this.isGameOver) {
      return
    }

    const maxHp = this.player.maxHp
    const missingHp = maxHp - this.player.hp

    if (missingHp > 0) {
      const heal = Math.min(
        missingHp,
        Math.ceil(maxHp * HEALTH_PICKUP.healPercent),
      )
      this.player.hp += heal
      this.healthBar.setValue(this.player.hp, maxHp)
      this.showFloatingText(`+${heal} HP`, '#4ade80')
    } else {
      this.addScorePoints(HEALTH_PICKUP.fullHealthPoints)
      this.showFloatingText(
        `+${HEALTH_PICKUP.fullHealthPoints} PTS`,
        '#fbbf24',
      )
    }

    this.expireHealthPickup()
  }

  private expireHealthPickup(): void {
    if (!this.healthPickup) {
      return
    }

    this.tweens.killTweensOf(this.healthPickup)
    this.healthPickup.destroy()
    this.healthPickup = null
  }

  private showDamageNumber(amount: number): void {
    this.showFloatingText(`-${amount}`, '#f87171')
  }

  private showFloatingText(label: string, color: string, x = this.player.x, y = this.player.y - 30): void {
    const text = this.add
      .text(x, y, label, {
        fontFamily: 'monospace',
        fontSize: '22px',
        color,
        fontStyle: 'bold',
        stroke: '#0f172a',
        strokeThickness: 4,
      })
      .setOrigin(0.5)
      .setDepth(150)

    this.tweens.add({
      targets: text,
      y: text.y - 32,
      alpha: 0,
      duration: 650,
      ease: 'Quad.easeOut',
      onComplete: () => text.destroy(),
    })
  }

  private handlePlayerDeath(): void {
    if (this.isGameOver) {
      return
    }

    this.isGameOver = true
    saveScore(this.playerName, this.difficulty, this.score)
    this.isPaused = false
    this.pauseMenu.hide()
    this.setBossFilterActive(false)
    this.waves.stop()
    this.expireHealthPickup()
    this.healthBar.setValue(0, this.player.maxHp, 0)
    this.tweens.killTweensOf(this.waveBanner)
    this.waveBanner.setAlpha(0)
    this.tweens.killTweensOf(this.bossBanner)
    this.bossBanner.setAlpha(0)

    for (const enemy of this.enemies.getChildren() as ChaserEnemy[]) {
      if (!enemy.active) {
        continue
      }
      const body = enemy.body as Phaser.Physics.Arcade.Body
      body.setVelocity(0, 0)
      body.enable = false
    }

    this.cameras.main.shake(180, 0.006)
    this.showGameOverOverlay()
  }

  private showGameOverOverlay(): void {
    this.add
      .rectangle(
        GAME_WIDTH / 2,
        GAME_HEIGHT / 2,
        GAME_WIDTH,
        GAME_HEIGHT,
        0x020617,
        0.72,
      )
      .setDepth(200)

    this.add
      .text(GAME_WIDTH / 2, GAME_HEIGHT / 2 - 60, 'HAS CAÍDO', {
        fontFamily: 'monospace',
        fontSize: '54px',
        color: '#f87171',
        fontStyle: 'bold',
        stroke: '#450a0a',
        strokeThickness: 8,
      })
      .setOrigin(0.5)
      .setDepth(201)

    this.add
      .text(
        GAME_WIDTH / 2,
        GAME_HEIGHT / 2 + 20,
        `Oleada alcanzada: ${this.waves.currentWave}   Puntos: ${this.score}`,
        {
          fontFamily: 'monospace',
          fontSize: '20px',
          color: '#e2e8f0',
        },
      )
      .setOrigin(0.5)
      .setDepth(201)

    const restartText = this.add
      .text(GAME_WIDTH / 2, GAME_HEIGHT / 2 + 74, 'PULSA R PARA REINICIAR', {
        fontFamily: 'monospace',
        fontSize: '18px',
        color: '#fbbf24',
        fontStyle: 'bold',
      })
      .setOrigin(0.5)
      .setDepth(201)

    this.tweens.add({
      targets: restartText,
      alpha: 0.45,
      duration: 700,
      yoyo: true,
      repeat: -1,
    })
  }

  private pauseGame(): void {
    if (this.isPaused || this.isGameOver) {
      return
    }

    this.isPaused = true
    this.inputController.clearBuffered()
    this.physics.world.pause()
    this.tweens.pauseAll()
    this.time.paused = true
    this.pauseMenu.show(
      this.playerName,
      DIFFICULTIES[this.difficulty].label,
      this.waves.currentWave,
    )
  }

  private resumeGame(): void {
    if (!this.isPaused) {
      return
    }

    this.isPaused = false
    this.inputController.clearBuffered()
    this.pauseMenu.hide()
    this.time.paused = false
    this.tweens.resumeAll()
    this.physics.world.resume()
  }

  private createBossFilter(): void {
    this.bossFilterOverlay = this.add
      .rectangle(
        GAME_WIDTH / 2,
        GAME_HEIGHT / 2,
        GAME_WIDTH,
        GAME_HEIGHT,
        0xdc2626,
        1,
      )
      .setDepth(85)
      .setAlpha(0)

    this.bossVignette = this.add.graphics().setDepth(86).setAlpha(0)
    this.bossVignette.lineStyle(18, 0x991b1b, 0.55)
    this.bossVignette.strokeRect(9, 9, GAME_WIDTH - 18, GAME_HEIGHT - 18)
    this.bossVignette.lineStyle(6, 0xef4444, 0.7)
    this.bossVignette.strokeRect(3, 3, GAME_WIDTH - 6, GAME_HEIGHT - 6)
  }

  private setBossFilterActive(active: boolean): void {
    this.tweens.killTweensOf(this.bossFilterOverlay)
    this.tweens.killTweensOf(this.bossVignette)

    if (active) {
      this.bossFilterOverlay.setAlpha(0)
      this.bossVignette.setAlpha(0)
      this.tweens.add({
        targets: this.bossFilterOverlay,
        alpha: 0.2,
        duration: 380,
        ease: 'Quad.easeOut',
        onComplete: () => {
          this.tweens.add({
            targets: this.bossFilterOverlay,
            alpha: 0.14,
            duration: 900,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut',
          })
        },
      })
      this.tweens.add({
        targets: this.bossVignette,
        alpha: 0.9,
        duration: 380,
        ease: 'Quad.easeOut',
      })
      return
    }

    this.tweens.add({
      targets: [this.bossFilterOverlay, this.bossVignette],
      alpha: 0,
      duration: 350,
      ease: 'Quad.easeOut',
    })
  }

  private createBossBanner(): void {
    this.bossBanner = this.add
      .text(GAME_WIDTH / 2, ARENA_Y + 58, '', {
        fontFamily: 'Georgia, serif',
        fontSize: '42px',
        color: '#fecaca',
        fontStyle: 'bold',
        align: 'center',
        stroke: '#450a0a',
        strokeThickness: 8,
        lineSpacing: 6,
      })
      .setOrigin(0.5, 0)
      .setDepth(115)
      .setAlpha(0)
  }

  private showBossBanner(): void {
    this.tweens.killTweensOf(this.bossBanner)
    this.bossBanner
      .setText('OLEADA 5\nGuardián Ancestral')
      .setAlpha(1)
      .setScale(0.8)

    this.cameras.main.shake(220, 0.005)

    this.tweens.add({
      targets: this.bossBanner,
      scaleX: 1.05,
      scaleY: 1.05,
      duration: 240,
      ease: 'Back.easeOut',
    })
    this.tweens.add({
      targets: this.bossBanner,
      alpha: 0,
      delay: 1800,
      duration: 500,
      ease: 'Quad.easeIn',
    })
  }

  private createBackground(): void {
    const texture = this.biome === 1 ? TEXTURES.backgroundBiome1 : this.biome === 2 ? TEXTURES.backgroundBiome2 : this.biome === 3 ? TEXTURES.backgroundBiome3 : TEXTURES.backgroundBiome4
    this.add
      .image(0, 0, texture)
      .setOrigin(0)
      .setDisplaySize(GAME_WIDTH, GAME_HEIGHT)
      .setDepth(-20)
  }

  private drawArena(): void {
    const graphics = this.add.graphics()
    graphics.setDepth(-10)

    graphics.lineStyle(1, COLORS.arenaGrid, 0.14)
    for (let col = 1; col < ARENA_COLS; col++) {
      const x = ARENA_X + col * UNIT
      graphics.lineBetween(x, ARENA_Y, x, ARENA_Y + ARENA_HEIGHT)
    }
    for (let row = 1; row < ARENA_ROWS; row++) {
      const y = ARENA_Y + row * UNIT
      graphics.lineBetween(ARENA_X, y, ARENA_X + ARENA_WIDTH, y)
    }

    graphics.lineStyle(2, COLORS.arenaWallEdge, 0.5)
    graphics.strokeRect(ARENA_X, ARENA_Y, ARENA_WIDTH, ARENA_HEIGHT)
  }

  private createScoreText(): void {
    this.scoreText = this.add
      .text(GAME_WIDTH - 16, 10, `PUNTOS ${this.score}`, {
        fontFamily: 'monospace',
        fontSize: '18px',
        color: '#fbbf24',
        fontStyle: 'bold',
      })
      .setOrigin(1, 0)
      .setDepth(100)
  }

  private createBiomeText(): void {
    const name = ['Bosque Encantado', 'Pantano Tóxico', 'Bosque Congelado', 'Desierto de Arena'][Math.min(this.biome, 4) - 1]
    this.add
      .text(GAME_WIDTH / 2, 18, `VUELTA ${this.cycle} · BIOMA ${this.biome} · ${name}`, {
        fontFamily: 'Georgia, serif',
        fontSize: '22px',
        color: '#fde68a',
        fontStyle: 'bold',
        stroke: '#1c1917',
        strokeThickness: 4,
      })
      .setOrigin(0.5, 0)
      .setDepth(100)
  }

  private createPlayerNameText(): void {
    this.add
      .text(16, GAME_HEIGHT - 16, this.playerName, {
        fontFamily: 'Georgia, serif',
        fontSize: '22px',
        color: '#f8fafc',
        fontStyle: 'bold',
        stroke: '#0f172a',
        strokeThickness: 4,
      })
      .setOrigin(0, 1)
      .setDepth(100)
  }

  private createRelicHud(): void {
    RELICS.forEach((relic, index) => {
      const active = this.upgrades.relics.includes(relic.id)
      const x = GAME_WIDTH - 34 - index * 54
      this.add.rectangle(x, 58, 42, 42, active ? 0x39ff88 : 0x1e293b, active ? 0.95 : 0.72)
        .setStrokeStyle(active ? 3 : 1, active ? 0x9affd0 : 0x64748b, 1).setDepth(101)
      this.add.text(x, 58, relic.icon, { fontFamily: 'serif', fontSize: '24px', color: active ? '#051b10' : '#cbd5e1', fontStyle: 'bold' }).setOrigin(0.5).setDepth(102)
    })
  }

  private createWaveBanner(): void {
    this.waveBanner = this.add
      .text(GAME_WIDTH / 2, ARENA_Y + 64, '', {
        fontFamily: 'monospace',
        fontSize: '38px',
        color: '#f8fafc',
        align: 'center',
        stroke: '#0f172a',
        strokeThickness: 6,
        lineSpacing: 8,
      })
      .setOrigin(0.5, 0)
      .setDepth(110)
      .setAlpha(0)
  }

  private showWaveBanner(wave: number, enemyCount: number): void {
    this.tweens.killTweensOf(this.waveBanner)
    this.waveBanner
      .setText(`OLEADA ${wave}\n${enemyCount} enemigos`)
      .setAlpha(1)
      .setScale(0.85)

    this.tweens.add({
      targets: this.waveBanner,
      scaleX: 1,
      scaleY: 1,
      duration: 180,
      ease: 'Back.easeOut',
    })
    this.tweens.add({
      targets: this.waveBanner,
      alpha: 0,
      delay: WAVES.bannerHoldMs,
      duration: WAVES.bannerFadeMs,
      ease: 'Quad.easeIn',
    })
  }

}
