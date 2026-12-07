import { UNIT } from '../config/gameConfig.ts'

export function unitsToPx(units: number): number {
  return units * UNIT
}

export function degToRad(degrees: number): number {
  return (degrees * Math.PI) / 180
}

export function wrapAngle(angle: number): number {
  return Math.atan2(Math.sin(angle), Math.cos(angle))
}

export function isTargetInArc(
  originX: number,
  originY: number,
  facing: number,
  rangePx: number,
  halfArcRadians: number,
  targetX: number,
  targetY: number,
  targetRadiusPx = 0,
): boolean {
  const dx = targetX - originX
  const dy = targetY - originY
  const distanceSq = dx * dx + dy * dy
  const effectiveRange = rangePx + targetRadiusPx

  if (distanceSq > effectiveRange * effectiveRange) {
    return false
  }

  if (distanceSq === 0) {
    return true
  }

  const targetAngle = Math.atan2(dy, dx)
  return Math.abs(wrapAngle(targetAngle - facing)) <= halfArcRadians
}
