export type DifficultyId = 'facil' | 'normal' | 'dificil'

export type DifficultyOption = {
  id: DifficultyId
  label: string
  description: string
  enemySpeedMultiplier: number
  scoreMultiplier: number
  enemyHpMultiplier: number
  bossHpMultiplier: number
  attackCooldownMultiplier: number
}

export const DIFFICULTIES: Record<DifficultyId, DifficultyOption> = {
  facil: {
    id: 'facil',
    label: 'Fácil',
    description: 'Fácil: Dificultad seleccionada — enemigos más lentos.',
    enemySpeedMultiplier: 0.65,
    scoreMultiplier: 0.8,
    enemyHpMultiplier: 1, bossHpMultiplier: 1, attackCooldownMultiplier: 1,
  },
  normal: {
    id: 'normal',
    label: 'Normal',
    description: 'Normal: Dificultad seleccionada — velocidad estándar.',
    enemySpeedMultiplier: 1,
    scoreMultiplier: 1,
    enemyHpMultiplier: 1.25, bossHpMultiplier: 1.4, attackCooldownMultiplier: 1.18,
  },
  dificil: {
    id: 'dificil',
    label: 'Difícil',
    description: 'Difícil: Dificultad seleccionada — enemigos más rápidos.',
    enemySpeedMultiplier: 1.35,
    scoreMultiplier: 1.5,
    enemyHpMultiplier: 1.55, bossHpMultiplier: 2, attackCooldownMultiplier: 1.38,
  },
} as const

export const DIFFICULTY_ORDER: readonly DifficultyId[] = [
  'facil',
  'normal',
  'dificil',
] as const
