export type FighterId = 'volt' | 'mako' | 'bront'
export type GameMode = 'cpu' | 'local'
export type Difficulty = 'recluta' | 'veterano' | 'leggenda'
export type Team = 0 | 1

export type FighterConfig = {
  id: FighterId; name: string; title: string; color: string; accent: string
  speed: number; power: number; weight: number; tagline: string
}

export type FighterState = {
  id: string; team: Team; human: boolean; eliminated: boolean
  x: number; y: number; vx: number; vy: number
  width: number; height: number; damage: number; stocks: number
  grounded: boolean; jumps: number; facing: 1 | -1
  attackTimer: number; attackType: 0 | 1 | 2
  hitstun: number; invulnerable: number; dodgeTimer: number
  config: FighterConfig
}

export const FIGHTERS: FighterConfig[] = [
  { id: 'volt', name: 'VOLT', title: 'Scintilla ribelle', color: '#f2d537', accent: '#111318', speed: 1.12, power: .9, weight: .9, tagline: 'Veloce. Elettrico. Inarrestabile.' },
  { id: 'mako', name: 'MAKO', title: 'Predatore orbitale', color: '#ef5b3f', accent: '#fff7e1', speed: 1, power: 1.08, weight: 1, tagline: 'Precisione prima della pietà.' },
  { id: 'bront', name: 'BRONT', title: 'Titano di ferro', color: '#48c6b6', accent: '#111318', speed: .82, power: 1.28, weight: 1.25, tagline: 'Un colpo. Una crepa nel cielo.' },
]

export const WORLD = { width: 1000, height: 560, floorY: 430, gravity: 1800 }
export const PLATFORMS = [
  { x: 120, y: 420, w: 760, h: 28 },
  { x: 180, y: 310, w: 210, h: 16 },
  { x: 610, y: 310, w: 210, h: 16 },
  { x: 420, y: 220, w: 160, h: 16 },
]

export const SPAWNS = [
  { x: 210, y: 345 }, { x: 290, y: 240 }, { x: 390, y: 140 }, { x: 300, y: 345 },
  { x: 744, y: 345 }, { x: 664, y: 240 }, { x: 564, y: 140 }, { x: 654, y: 345 },
]

export function createFighter(config: FighterConfig, slot: number, human = false): FighterState {
  const team: Team = slot < 4 ? 0 : 1
  const spawn = SPAWNS[slot]
  return {
    id: `${team}-${slot % 4}`, team, human, eliminated: false,
    x: spawn.x, y: spawn.y, vx: 0, vy: 0, width: 36, height: 54,
    damage: 0, stocks: 3, grounded: false, jumps: 2, facing: team === 0 ? 1 : -1,
    attackTimer: 0, attackType: 0, hitstun: 0, invulnerable: 1.2, dodgeTimer: 0, config,
  }
}

export function respawn(f: FighterState, slot: number) {
  const spawn = SPAWNS[slot]
  f.x = spawn.x; f.y = 80; f.vx = 0; f.vy = 0; f.damage = 0
  f.invulnerable = 1.8; f.hitstun = 0; f.jumps = 2
}

export function nearestEnemy(fighter: FighterState, all: FighterState[]) {
  return all.filter((f) => f.team !== fighter.team && !f.eliminated).sort((a, b) =>
    Math.hypot(a.x - fighter.x, a.y - fighter.y) - Math.hypot(b.x - fighter.x, b.y - fighter.y)
  )[0]
}

export function teamAlive(team: Team, all: FighterState[]) {
  return all.some((f) => f.team === team && !f.eliminated)
}

export const controls = [
  { left: 'KeyA', right: 'KeyD', jump: 'KeyW', light: 'KeyF', heavy: 'KeyG', dodge: 'KeyS' },
  { left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', light: 'KeyK', heavy: 'KeyL', dodge: 'ArrowDown' },
] as const
