import Phaser from 'phaser'
import backgroundImage from '../images/bioma1.png'
import biome2BackgroundImage from '../images/bioma2.png'
import biome3BackgroundImage from '../images/bioma3.png'
import biome4BackgroundImage from '../images/bioma4.png'
import slug2Image from '../images/bioma2_babosa_derecha.png'
import ghost2Image from '../images/bioma2_fantasma_derecha.png'
import boss2Image from '../images/bioma2_jefe_derecha.png'
import specter3Image from '../images/bioma3_espectro_derecha.png'
import golem3Image from '../images/bioma3_golem_derecha.png'
import boss3Image from '../images/bioma3_jefe_derecha.png'
import scorpion4Image from '../images/bioma4_escorpion_derecha.png'
import specter4Image from '../images/bioma4_espectro_derecha.png'
import boss4Image from '../images/bioma4_jefe_derecha.png'
import enemyTreeImage from '../images/bioma1_arbol_derecha.png'
import enemyGhostImage from '../images/bioma1_fantasma_izquierda.png'
import enemyBossImage from '../images/bioma1_jefe_derecha.png'
import healthPickupImage from '../images/comodin_vida.png'
import startBackgroundImage from '../images/fondo_pantalla_inicio.png'
import playerAttackLeftImage from '../images/principal_golpe_izquierda.png'
import playerAttackRightImage from '../images/principal_golpe_derecha.png'
import playerIdleLeftImage from '../images/principal_quieto_izquierda.png'
import playerIdleRightImage from '../images/principal_quieto_derecha.png'
import startMusic from '../music/music_inicio.mp3'
import biome1Music from '../music/music_bioma1.mp3'
import biome2Music from '../music/music_bioma2.mp3'
import { MUSIC, SCENE_KEYS, TEXTURES } from '../config/gameConfig.ts'

export class BootScene extends Phaser.Scene {
  constructor() {
    super(SCENE_KEYS.boot)
  }

  preload(): void {
    this.load.image(TEXTURES.startBackground, startBackgroundImage)
    this.load.image(TEXTURES.backgroundBiome1, backgroundImage)
    this.load.image(TEXTURES.backgroundBiome2, biome2BackgroundImage)
    this.load.image(TEXTURES.backgroundBiome3, biome3BackgroundImage); this.load.image(TEXTURES.backgroundBiome4, biome4BackgroundImage)
    this.load.image(TEXTURES.enemySlug2, slug2Image); this.load.image(TEXTURES.enemyGhost2, ghost2Image); this.load.image(TEXTURES.enemyBoss2, boss2Image)
    this.load.image(TEXTURES.enemySpecter3, specter3Image); this.load.image(TEXTURES.enemyGolem3, golem3Image); this.load.image(TEXTURES.enemyBoss3, boss3Image)
    this.load.image(TEXTURES.enemyScorpion4, scorpion4Image); this.load.image(TEXTURES.enemySpecter4, specter4Image); this.load.image(TEXTURES.enemyBoss4, boss4Image)
    this.load.image(TEXTURES.playerIdleRight, playerIdleRightImage)
    this.load.image(TEXTURES.playerIdleLeft, playerIdleLeftImage)
    this.load.image(TEXTURES.playerAttackRight, playerAttackRightImage)
    this.load.image(TEXTURES.playerAttackLeft, playerAttackLeftImage)
    this.load.image(TEXTURES.enemyTree, enemyTreeImage)
    this.load.image(TEXTURES.enemyGhost, enemyGhostImage)
    this.load.image(TEXTURES.enemyBoss, enemyBossImage)
    this.load.image(TEXTURES.healthPickup, healthPickupImage)
    this.load.audio(MUSIC.start, startMusic)
    this.load.audio(MUSIC.biome1, biome1Music)
    this.load.audio(MUSIC.biome2, biome2Music)
  }

  create(): void {
    this.scene.start(SCENE_KEYS.start)
  }
}
