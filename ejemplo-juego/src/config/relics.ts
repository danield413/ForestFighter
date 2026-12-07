export type RelicId = 'root-fang' | 'swamp-boots' | 'frost-heart' | 'dune-amulet'

export type Relic = {
  id: RelicId
  name: string
  description: string
  icon: string
  damageMultiplier?: number
  movementSpeedMultiplier?: number
  mudSpeedPenalty?: number
  dashCooldownMultiplier?: number
  maxHpBonus?: number
  healOnPick?: number
}

export const RELICS: readonly Relic[] = [
  {
    id: 'root-fang',
    name: 'Colmillo de Raíz',
    description: '+15% daño para J y K.',
    icon: '✦',
    damageMultiplier: 1.15,
  },
  {
    id: 'swamp-boots',
    name: 'Botas de Ciénaga',
    description: '+12% velocidad. El fango reduce solo 17.5%.',
    icon: '♞',
    movementSpeedMultiplier: 1.12,
    mudSpeedPenalty: 0.175,
  },
  {
    id: 'frost-heart',
    name: 'Corazón de Escarcha',
    description: '-15% enfriamiento del dash.',
    icon: '❄',
    dashCooldownMultiplier: 0.85,
  },
  {
    id: 'dune-amulet',
    name: 'Amuleto de Duna',
    description: '+20 HP máximo y cura 20 HP al instante.',
    icon: '♥',
    maxHpBonus: 20,
    healOnPick: 20,
  },
] as const

export type RunUpgrades = {
  relics: RelicId[]
  damageMultiplier: number
  movementSpeedMultiplier: number
  mudSpeedPenalty: number
  dashCooldownMultiplier: number
  maxHpBonus: number
}

export const createRunUpgrades = (): RunUpgrades => ({
  relics: [],
  damageMultiplier: 1,
  movementSpeedMultiplier: 1,
  mudSpeedPenalty: 0.35,
  dashCooldownMultiplier: 1,
  maxHpBonus: 0,
})

export const addRelic = (upgrades: RunUpgrades, relic: Relic): RunUpgrades => ({
  relics: [...upgrades.relics, relic.id],
  damageMultiplier: upgrades.damageMultiplier * (relic.damageMultiplier ?? 1),
  movementSpeedMultiplier: upgrades.movementSpeedMultiplier * (relic.movementSpeedMultiplier ?? 1),
  mudSpeedPenalty: relic.mudSpeedPenalty ?? upgrades.mudSpeedPenalty,
  dashCooldownMultiplier: upgrades.dashCooldownMultiplier * (relic.dashCooldownMultiplier ?? 1),
  maxHpBonus: upgrades.maxHpBonus + (relic.maxHpBonus ?? 0),
})

export const chooseRelics = (count: number, owned: readonly RelicId[] = []): Relic[] => {
  const pool = RELICS.filter((relic) => !owned.includes(relic.id))
  for (let index = pool.length - 1; index > 0; index--) {
    const chosen = Math.floor(Math.random() * (index + 1))
    ;[pool[index], pool[chosen]] = [pool[chosen], pool[index]]
  }
  return pool.slice(0, count)
}
