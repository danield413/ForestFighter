import Phaser from 'phaser'
import {
  DIFFICULTIES,
  DIFFICULTY_ORDER,
  type DifficultyId,
} from '../config/difficultyData.ts'
import { GAME_HEIGHT, GAME_WIDTH, MUSIC, SCENE_KEYS, TEXTURES } from '../config/gameConfig.ts'
import { getRanking, hasEntry } from '../systems/Leaderboard.ts'

export class StartScene extends Phaser.Scene {
  private selectedDifficulty: DifficultyId = 'normal'
  private formDom?: Phaser.GameObjects.DOMElement

  constructor() {
    super(SCENE_KEYS.start)
  }

  create(): void {
    // El formulario HTML debe recibir todas las letras, incluso las usadas en combate.
    this.input.keyboard?.clearCaptures()
    this.input.keyboard?.disableGlobalCapture()
    this.playStartMusic()
    this.add
      .image(0, 0, TEXTURES.startBackground)
      .setOrigin(0)
      .setDisplaySize(GAME_WIDTH, GAME_HEIGHT)
      .setDepth(0)

    const wrapper = document.createElement('div')
    wrapper.className = 'start-form-wrapper'
    const form = this.buildStartForm()
    wrapper.appendChild(form)

    this.formDom = this.add
      .dom(GAME_WIDTH / 2, 468, wrapper)
      .setOrigin(0.5)
      .setDepth(10)

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.formDom?.destroy()
      this.formDom = undefined
    })
  }

  private playStartMusic(): void {
    this.sound.stopByKey(MUSIC.biome1)
    this.sound.stopByKey(MUSIC.biome2)
    if (!this.sound.get(MUSIC.start)?.isPlaying) {
      this.sound.play(MUSIC.start, { loop: true, volume: 0.45 })
    }
  }

  private buildStartForm(): HTMLFormElement {
    const form = document.createElement('form')
    form.className = 'start-form'
    form.noValidate = true

    const nameShell = document.createElement('div')
    nameShell.className = 'gothic-frame name-frame'

    const nameInput = document.createElement('input')
    nameInput.type = 'text'
    nameInput.className = 'start-name-input'
    nameInput.placeholder = 'Ingresa tu nombre...'
    nameInput.maxLength = 24
    nameInput.autocomplete = 'off'
    nameShell.appendChild(nameInput)

    const difficultyGroup = document.createElement('div')
    difficultyGroup.className = 'difficulty-group'

    const statusMessage = document.createElement('p')
    statusMessage.className = 'difficulty-status'

    const errorMessage = document.createElement('p')
    errorMessage.className = 'start-error'

    const buttons = new Map<DifficultyId, HTMLButtonElement>()

    const updateDifficultyUI = (difficulty: DifficultyId): void => {
      this.selectedDifficulty = difficulty
      for (const [id, button] of buttons) {
        button.classList.toggle('is-selected', id === difficulty)
        button.setAttribute('aria-pressed', String(id === difficulty))
      }
      statusMessage.textContent = DIFFICULTIES[difficulty].description
    }

    for (const id of DIFFICULTY_ORDER) {
      const option = DIFFICULTIES[id]
      const wrapper = document.createElement('div')
      wrapper.className = 'gothic-frame difficulty-frame'

      const button = document.createElement('button')
      button.type = 'button'
      button.className = 'difficulty-btn'
      button.textContent = option.label
      button.addEventListener('click', () => {
        updateDifficultyUI(id)
      })

      wrapper.appendChild(button)
      difficultyGroup.appendChild(wrapper)
      buttons.set(id, button)
    }

    updateDifficultyUI(this.selectedDifficulty)

    const playShell = document.createElement('div')
    playShell.className = 'gothic-frame play-frame'

    const playButton = document.createElement('button')
    playButton.type = 'submit'
    playButton.className = 'play-btn'
    playButton.textContent = 'Jugar'
    playShell.appendChild(playButton)

    nameInput.addEventListener('input', () => {
      const cursor = nameInput.selectionStart
      nameInput.value = nameInput.value.toLocaleUpperCase()
      nameInput.setSelectionRange(cursor, cursor)
      if (errorMessage.textContent) {
        errorMessage.textContent = ''
      }
    })

    form.addEventListener('submit', (event) => {
      event.preventDefault()
      const playerName = nameInput.value.trim().toLocaleUpperCase()
      if (!playerName) {
        errorMessage.textContent = 'Por favor ingresa tu nombre para comenzar.'
        nameInput.focus()
        return
      }

      const replacing = hasEntry(playerName, this.selectedDifficulty)
      if (replacing && !window.confirm(`${playerName} ya tiene un resultado en ${DIFFICULTIES[this.selectedDifficulty].label}. ¿Quieres reemplazarlo al terminar esta partida?`)) {
        nameInput.focus()
        return
      }

      this.scene.start(SCENE_KEYS.arena, {
        playerName,
        difficulty: this.selectedDifficulty,
        overwriteRanking: replacing,
      })
    })

    const rankingButton = document.createElement('button')
    rankingButton.type = 'button'
    rankingButton.className = 'ranking-btn'
    rankingButton.textContent = 'Ver ranking'
    rankingButton.addEventListener('click', () => this.showRanking())

    form.append(nameShell, difficultyGroup, statusMessage, errorMessage, playShell, rankingButton)
    return form
  }

  private showRanking(): void {
    const modal = document.createElement('div')
    modal.className = 'ranking-modal'
    const panel = document.createElement('div')
    panel.className = 'ranking-panel'
    const title = document.createElement('h2')
    title.textContent = 'Ranking de jugadores'
    const tabs = document.createElement('div')
    tabs.className = 'ranking-tabs'
    const list = document.createElement('ol')
    list.className = 'ranking-list'
    const close = document.createElement('button')
    close.type = 'button'
    close.className = 'ranking-btn'
    close.textContent = 'Cerrar'
    close.addEventListener('click', () => modal.remove())

    const render = (difficulty: DifficultyId): void => {
      list.replaceChildren()
      for (const button of tabs.querySelectorAll('button')) button.classList.toggle('is-selected', button.dataset.difficulty === difficulty)
      const entries = getRanking(difficulty)
      if (entries.length === 0) {
        const empty = document.createElement('li')
        empty.textContent = 'Aún no hay partidas guardadas.'
        list.appendChild(empty)
        return
      }
      entries.forEach((entry) => {
        const item = document.createElement('li')
        item.textContent = `${entry.name} — ${entry.score.toLocaleString('es-CO')} pts`
        list.appendChild(item)
      })
    }

    DIFFICULTY_ORDER.forEach((difficulty) => {
      const button = document.createElement('button')
      button.type = 'button'
      button.dataset.difficulty = difficulty
      button.textContent = DIFFICULTIES[difficulty].label
      button.addEventListener('click', () => render(difficulty))
      tabs.appendChild(button)
    })
    panel.append(title, tabs, list, close)
    modal.appendChild(panel)
    document.body.appendChild(modal)
    render(this.selectedDifficulty)
  }
}
