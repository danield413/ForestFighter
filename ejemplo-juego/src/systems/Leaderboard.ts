import type { DifficultyId } from '../config/difficultyData.ts'

export type LeaderboardEntry = {
  name: string
  score: number
  updatedAt: number
}

type LeaderboardData = Record<DifficultyId, LeaderboardEntry[]>

const STORAGE_KEY = 'forest-fighter.leaderboard.v1'
const EMPTY_DATA = (): LeaderboardData => ({ facil: [], normal: [], dificil: [] })

function read(): LeaderboardData {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '') as Partial<LeaderboardData>
    return {
      facil: Array.isArray(parsed.facil) ? parsed.facil : [],
      normal: Array.isArray(parsed.normal) ? parsed.normal : [],
      dificil: Array.isArray(parsed.dificil) ? parsed.dificil : [],
    }
  } catch {
    return EMPTY_DATA()
  }
}

function write(data: LeaderboardData): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
}

export function hasEntry(name: string, difficulty: DifficultyId): boolean {
  return read()[difficulty].some((entry) => entry.name === name)
}

export function saveScore(name: string, difficulty: DifficultyId, score: number): void {
  const data = read()
  const entries = data[difficulty].filter((entry) => entry.name !== name)
  entries.push({ name, score, updatedAt: Date.now() })
  data[difficulty] = entries.sort((a, b) => b.score - a.score || a.name.localeCompare(b.name)).slice(0, 20)
  write(data)
}

export function getRanking(difficulty: DifficultyId): LeaderboardEntry[] {
  return read()[difficulty].sort((a, b) => b.score - a.score || a.name.localeCompare(b.name))
}
