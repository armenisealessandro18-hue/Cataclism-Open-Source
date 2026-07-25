'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import {
  FIGHTERS,
  PLATFORMS,
  SPAWNS,
  WORLD,
  controls,
  createFighter,
  nearestEnemy,
  respawn,
  teamAlive,
  type Difficulty,
  type FighterConfig,
  type FighterId,
  type FighterState,
  type GameMode,
  type Team,
} from '@/lib/platform-fighter'

type Screen = 'home' | 'mode' | 'select' | 'controls' | 'battle' | 'result'

const DIFFICULTIES: { id: Difficulty; label: string; desc: string }[] = [
  { id: 'recluta', label: 'Recluta', desc: 'CPU prudente, ottima per imparare.' },
  { id: 'veterano', label: 'Veterano', desc: 'CPU aggressiva e reattiva.' },
  { id: 'leggenda', label: 'Leggenda', desc: 'CPU spietata: nessuna pietà.' },
]

const TEAM_COLORS = ['#f2d537', '#ef5b3f'] as const
const TEAM_NAMES = ['Squadra Oro', 'Squadra Fuoco'] as const

// Team CPU rosters (indexes into FIGHTERS) so the four members look distinct.
const CPU_ROSTER: FighterId[] = ['bront', 'mako', 'volt', 'bront']

function buildRoster(p1: FighterId, p2: FighterId, mode: GameMode): FighterState[] {
  const cfg = (id: FighterId) => FIGHTERS.find((f) => f.id === id)!
  const roster: FighterState[] = []
  // Team 0 (slots 0-3): leader is P1 human
  for (let i = 0; i < 4; i++) {
    const id = i === 0 ? p1 : CPU_ROSTER[i]
    const human = i === 0
    roster.push(createFighter(cfg(id), i, human))
  }
  // Team 1 (slots 4-7): leader is P2 human only in local mode
  for (let i = 0; i < 4; i++) {
    const id = i === 0 ? p2 : CPU_ROSTER[i]
    const human = i === 0 && mode === 'local'
    roster.push(createFighter(cfg(id), i + 4, human))
  }
  return roster
}

export function PlatformFighterGame() {
  const [screen, setScreen] = useState<Screen>('home')
  const [mode, setMode] = useState<GameMode>('cpu')
  const [difficulty, setDifficulty] = useState<Difficulty>('veterano')
  const [p1, setP1] = useState<FighterId>('volt')
  const [p2, setP2] = useState<FighterId>('mako')
  const [winner, setWinner] = useState<string | null>(null)

  const startBattle = useCallback(() => {
    setWinner(null)
    setScreen('battle')
  }, [])

  return (
    <main className="game-root">
      <div className="game-bg" aria-hidden="true">
        <div className="game-bg__glow" />
        <div className="game-bg__grid" />
      </div>

      {screen === 'home' && <HomeScreen onPlay={() => setScreen('mode')} onControls={() => setScreen('controls')} />}

      {screen === 'mode' && (
        <ModeScreen
          mode={mode}
          difficulty={difficulty}
          onMode={setMode}
          onDifficulty={setDifficulty}
          onBack={() => setScreen('home')}
          onNext={() => setScreen('select')}
        />
      )}

      {screen === 'select' && (
        <SelectScreen
          mode={mode}
          p1={p1}
          p2={p2}
          onP1={setP1}
          onP2={setP2}
          onBack={() => setScreen('mode')}
          onFight={() => setScreen('controls')}
        />
      )}

      {screen === 'controls' && (
        <ControlsScreen
          mode={mode}
          onBack={() => setScreen('select')}
          onStart={startBattle}
        />
      )}

      {screen === 'battle' && (
        <BattleScreen
          mode={mode}
          difficulty={difficulty}
          p1={FIGHTERS.find((f) => f.id === p1)!}
          p2={FIGHTERS.find((f) => f.id === p2)!}
          onExit={() => setScreen('home')}
          onFinish={(w) => {
            setWinner(w)
            setScreen('result')
          }}
        />
      )}

      {screen === 'result' && (
        <ResultScreen winner={winner ?? TEAM_NAMES[0]} onRematch={startBattle} onMenu={() => setScreen('home')} />
      )}

      <footer className="game-credit">𝕮𝖆𝖙𝖆𝖈𝖑𝖎𝖘𝖒 · platform fighter arcade originale · gioco fittizio non affiliato ad alcun marchio</footer>
    </main>
  )
}

function HomeScreen({ onPlay, onControls }: { onPlay: () => void; onControls: () => void }) {
  return (
    <section className="panel panel--hero">
      <p className="eyebrow">Platform Fighter Arcade · 4 vs 4</p>
      <h1 className="title-hero title-hero__accent">𝕮𝖆𝖙𝖆𝖈𝖑𝖎𝖘𝖒</h1>
      <p className="lede">
        Due squadre da quattro combattenti si scontrano nell&apos;arena sospesa. Sbalza gli avversari oltre i bordi,
        accumula danni e sopravvivi: vince l&apos;ultima squadra ancora in piedi.
      </p>
      <div className="row-actions">
        <Button className="btn-arcade" onClick={onPlay}>Gioca</Button>
        <Button variant="outline" className="btn-ghost" onClick={onControls}>Comandi</Button>
      </div>
      <div className="badges">
        <span className="pill">1P + 7 CPU</span>
        <span className="pill">2P + 6 CPU</span>
        <span className="pill pill--muted">Online in arrivo</span>
      </div>
    </section>
  )
}

function ModeScreen({
  mode, difficulty, onMode, onDifficulty, onBack, onNext,
}: {
  mode: GameMode; difficulty: Difficulty
  onMode: (m: GameMode) => void; onDifficulty: (d: Difficulty) => void
  onBack: () => void; onNext: () => void
}) {
  return (
    <section className="panel">
      <h2 className="title-section">Scegli la modalità 4 vs 4</h2>
      <div className="mode-grid">
        <button className={`mode-card ${mode === 'cpu' ? 'is-active' : ''}`} onClick={() => onMode('cpu')} type="button">
          <span className="mode-card__tag">Singolo</span>
          <span className="mode-card__title">1 Giocatore + 7 CPU</span>
          <span className="mode-card__desc">Guidi il leader della tua squadra; gli altri sette combattenti sono CPU.</span>
        </button>
        <button className={`mode-card ${mode === 'local' ? 'is-active' : ''}`} onClick={() => onMode('local')} type="button">
          <span className="mode-card__tag">Multiplayer</span>
          <span className="mode-card__title">2 Giocatori + 6 CPU</span>
          <span className="mode-card__desc">Un umano per squadra sulla stessa tastiera, con tre compagni CPU ciascuno.</span>
        </button>
      </div>

      <div className="diff-block">
        <p className="label">Difficoltà CPU</p>
        <div className="diff-grid">
          {DIFFICULTIES.map((d) => (
            <button
              key={d.id}
              type="button"
              className={`diff-card ${difficulty === d.id ? 'is-active' : ''}`}
              onClick={() => onDifficulty(d.id)}
            >
              <span className="diff-card__title">{d.label}</span>
              <span className="diff-card__desc">{d.desc}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="row-actions">
        <Button variant="outline" className="btn-ghost" onClick={onBack}>Indietro</Button>
        <Button className="btn-arcade" onClick={onNext}>Continua</Button>
      </div>
    </section>
  )
}

function FighterCard({
  fighter, selected, onSelect, tint,
}: { fighter: FighterConfig; selected: boolean; onSelect: () => void; tint: string }) {
  return (
    <button
      type="button"
      className={`fighter-card ${selected ? 'is-active' : ''}`}
      onClick={onSelect}
      style={selected ? ({ '--tint': tint } as React.CSSProperties) : undefined}
    >
      <span className="fighter-avatar" style={{ background: fighter.color }} aria-hidden="true">
        <span className="fighter-avatar__eye" />
        <span className="fighter-avatar__eye" />
      </span>
      <span className="fighter-card__name">{fighter.name}</span>
      <span className="fighter-card__title">{fighter.title}</span>
      <span className="fighter-stats">
        <Stat label="VEL" value={fighter.speed} />
        <Stat label="FOR" value={fighter.power} />
        <Stat label="PES" value={fighter.weight} />
      </span>
    </button>
  )
}

function Stat({ label, value }: { label: string; value: number }) {
  const filled = Math.round((value / 1.3) * 5)
  return (
    <span className="stat">
      <span className="stat__label">{label}</span>
      <span className="stat__bars">
        {Array.from({ length: 5 }).map((_, i) => (
          <span key={i} className={`stat__bar ${i < filled ? 'is-on' : ''}`} />
        ))}
      </span>
    </span>
  )
}

function SelectScreen({
  mode, p1, p2, onP1, onP2, onBack, onFight,
}: {
  mode: GameMode; p1: FighterId; p2: FighterId
  onP1: (id: FighterId) => void; onP2: (id: FighterId) => void
  onBack: () => void; onFight: () => void
}) {
  return (
    <section className="panel">
      <h2 className="title-section">Scegli i leader di squadra</h2>
      <p className="hint">Selezioni solo il leader umano di ogni squadra. I compagni CPU sono assegnati automaticamente.</p>
      <div className="select-columns">
        <div className="select-col">
          <p className="label label--p1">{TEAM_NAMES[0]} · Giocatore 1</p>
          <div className="fighter-grid">
            {FIGHTERS.map((f) => (
              <FighterCard key={f.id} fighter={f} selected={p1 === f.id} onSelect={() => onP1(f.id)} tint={TEAM_COLORS[0]} />
            ))}
          </div>
        </div>
        <div className="select-col">
          <p className="label label--p2">{TEAM_NAMES[1]} · {mode === 'cpu' ? 'CPU' : 'Giocatore 2'}</p>
          <div className="fighter-grid">
            {FIGHTERS.map((f) => (
              <FighterCard key={f.id} fighter={f} selected={p2 === f.id} onSelect={() => onP2(f.id)} tint={TEAM_COLORS[1]} />
            ))}
          </div>
        </div>
      </div>
      <div className="row-actions">
        <Button variant="outline" className="btn-ghost" onClick={onBack}>Indietro</Button>
        <Button className="btn-arcade" onClick={onFight}>Vai al match</Button>
      </div>
    </section>
  )
}

function ControlsScreen({ mode, onBack, onStart }: { mode: GameMode; onBack: () => void; onStart: () => void }) {
  return (
    <section className="panel">
      <h2 className="title-section">Comandi</h2>
      <div className="controls-grid">
        <div className="controls-col controls-col--p1">
          <p className="label label--p1">Giocatore 1 · {TEAM_NAMES[0]}</p>
          <ul className="key-list">
            <li><kbd>A</kbd> <kbd>D</kbd><span>Muovi</span></li>
            <li><kbd>W</kbd><span>Salta / doppio salto</span></li>
            <li><kbd>S</kbd><span>Schivata</span></li>
            <li><kbd>F</kbd><span>Colpo rapido</span></li>
            <li><kbd>G</kbd><span>Colpo pesante</span></li>
          </ul>
        </div>
        <div className="controls-col controls-col--p2">
          <p className="label label--p2">{mode === 'cpu' ? 'Giocatore 2 (non attivo)' : `Giocatore 2 · ${TEAM_NAMES[1]}`}</p>
          <ul className={`key-list ${mode === 'cpu' ? 'is-dim' : ''}`}>
            <li><kbd>&larr;</kbd> <kbd>&rarr;</kbd><span>Muovi</span></li>
            <li><kbd>&uarr;</kbd><span>Salta / doppio salto</span></li>
            <li><kbd>&darr;</kbd><span>Schivata</span></li>
            <li><kbd>K</kbd><span>Colpo rapido</span></li>
            <li><kbd>L</kbd><span>Colpo pesante</span></li>
          </ul>
        </div>
      </div>
      <p className="hint">Colpisci solo la squadra avversaria: niente fuoco amico. Ogni combattente ha vite proprie e viene eliminato definitivamente quando le esaurisce. Vince l&apos;ultima squadra con almeno un membro vivo.</p>
      <div className="row-actions">
        <Button variant="outline" className="btn-ghost" onClick={onBack}>Indietro</Button>
        <Button className="btn-arcade" onClick={onStart}>Combatti!</Button>
      </div>
    </section>
  )
}

function ResultScreen({ winner, onRematch, onMenu }: { winner: string; onRematch: () => void; onMenu: () => void }) {
  return (
    <section className="panel panel--hero">
      <p className="eyebrow">KO finale</p>
      <h2 className="title-hero title-hero--result">
        {winner}
        <span className="title-hero__accent"> vince!</span>
      </h2>
      <div className="row-actions">
        <Button className="btn-arcade" onClick={onRematch}>Rivincita</Button>
        <Button variant="outline" className="btn-ghost" onClick={onMenu}>Menu principale</Button>
      </div>
    </section>
  )
}

/* ------------------------------- BATTLE ------------------------------- */

type MemberHud = { color: string; damage: number; stocks: number; eliminated: boolean; human: boolean; name: string }

function BattleScreen({
  mode, difficulty, p1, p2, onExit, onFinish,
}: {
  mode: GameMode; difficulty: Difficulty
  p1: FighterConfig; p2: FighterConfig
  onExit: () => void; onFinish: (winner: string) => void
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const [paused, setPaused] = useState(false)
  const pausedRef = useRef(false)
  const [hud, setHud] = useState<[MemberHud[], MemberHud[]]>([[], []])

  const keys = useRef<Record<string, boolean>>({})
  const fightersRef = useRef<FighterState[]>(buildRoster(p1.id, p2.id, mode))
  const particlesRef = useRef<{ x: number; y: number; vx: number; vy: number; life: number; color: string }[]>([])
  const shakeRef = useRef(0)
  const finishedRef = useRef(false)

  useEffect(() => {
    pausedRef.current = paused
  }, [paused])

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault()
      if (e.code === 'Escape') setPaused((p) => !p)
      keys.current[e.code] = true
    }
    const up = (e: KeyboardEvent) => {
      keys.current[e.code] = false
    }
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
    }
  }, [])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')!
    let raf = 0
    let last = performance.now()

    const diffMul = difficulty === 'recluta' ? 0.6 : difficulty === 'veterano' ? 0.85 : 1.1

    const spawnHit = (x: number, y: number, color: string, n: number) => {
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2
        const sp = 80 + Math.random() * 260
        particlesRef.current.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 60, life: 0.5, color })
      }
    }

    const tryAttack = (f: FighterState, type: 0 | 1 | 2) => {
      if (f.attackTimer > 0 || f.hitstun > 0 || f.dodgeTimer > 0) return
      f.attackType = type
      f.attackTimer = type === 2 ? 0.42 : 0.22
    }

    const applyMovement = (f: FighterState, left: boolean, right: boolean, jumpEdge: boolean, dodge: boolean, dt: number) => {
      if (f.hitstun > 0) return
      const accel = 2600 * f.config.speed
      const maxSpeed = 250 * f.config.speed
      if (f.dodgeTimer <= 0) {
        if (left) { f.vx -= accel * dt; f.facing = -1 }
        if (right) { f.vx += accel * dt; f.facing = 1 }
        if (!left && !right) f.vx *= f.grounded ? 0.78 : 0.94
        f.vx = Math.max(-maxSpeed, Math.min(maxSpeed, f.vx))
        if (jumpEdge && f.jumps > 0) {
          f.vy = -640
          f.jumps -= 1
          f.grounded = false
        }
        if (dodge && f.dodgeTimer <= 0 && f.attackTimer <= 0) {
          f.dodgeTimer = 0.4
          f.invulnerable = Math.max(f.invulnerable, 0.32)
        }
      }
    }

    const physics = (f: FighterState, dt: number) => {
      f.vy += WORLD.gravity * dt
      if (f.vy > 1100) f.vy = 1100
      const prevY = f.y
      f.x += f.vx * dt
      f.y += f.vy * dt
      f.grounded = false

      for (const p of PLATFORMS) {
        const withinX = f.x + f.width > p.x && f.x < p.x + p.w
        const feet = f.y + f.height
        const prevFeet = prevY + f.height
        if (withinX && f.vy >= 0 && prevFeet <= p.y + 6 && feet >= p.y) {
          f.y = p.y - f.height
          f.vy = 0
          f.grounded = true
          f.jumps = 2
        }
      }
      if (f.attackTimer > 0) f.attackTimer -= dt
      if (f.hitstun > 0) f.hitstun -= dt
      if (f.invulnerable > 0) f.invulnerable -= dt
      if (f.dodgeTimer > 0) f.dodgeTimer -= dt
    }

    const hitCheck = (a: FighterState, b: FighterState) => {
      if (a.attackTimer <= 0 || a.team === b.team) return
      const active = a.attackType === 2 ? a.attackTimer < 0.3 : a.attackTimer < 0.16
      if (!active) return
      const reach = a.attackType === 2 ? 52 : 36
      const hb = {
        x: a.facing === 1 ? a.x + a.width : a.x - reach,
        y: a.y + 8,
        width: reach,
        height: a.height - 12,
      }
      const overlap =
        hb.x < b.x + b.width &&
        hb.x + hb.width > b.x &&
        hb.y < b.y + b.height &&
        hb.y + hb.height > b.y
      if (overlap && b.hitstun <= 0 && b.invulnerable <= 0) {
        const base = a.attackType === 2 ? 14 : 6
        b.damage += base * a.config.power
        const kb = (a.attackType === 2 ? 260 : 130) + b.damage * 5.2
        const dir = a.facing
        b.vx = dir * kb * (1 / b.config.weight)
        b.vy = -(a.attackType === 2 ? 420 : 240) * (1 / b.config.weight)
        b.hitstun = a.attackType === 2 ? 0.34 : 0.18
        b.invulnerable = 0.1
        a.attackTimer = Math.min(a.attackTimer, 0.05)
        shakeRef.current = a.attackType === 2 ? 14 : 7
        spawnHit(b.x + b.width / 2, b.y + b.height / 2, a.config.color, a.attackType === 2 ? 22 : 12)
      }
    }

    const cpuThink = (cpu: FighterState, all: FighterState[], dt: number) => {
      const target = nearestEnemy(cpu, all)
      if (!target) return
      const dx = target.x - cpu.x
      const dist = Math.hypot(dx, target.y - cpu.y)
      const wantRight = dx > 6
      const wantLeft = dx < -6
      let jumpEdge = false
      let light = false
      let heavy = false
      let dodge = false

      const offStage = cpu.y > WORLD.floorY - 20 && (cpu.x < 130 || cpu.x > 870)
      if (offStage && cpu.jumps > 0 && Math.random() < 0.09 * (60 * dt)) jumpEdge = true

      if (dist > 60) {
        if (target.y < cpu.y - 40 && cpu.grounded && Math.random() < 0.04 * (60 * dt)) jumpEdge = true
      } else {
        const roll = Math.random()
        if (roll < 0.05 * diffMul * (60 * dt)) heavy = true
        else if (roll < 0.28 * diffMul * (60 * dt)) light = true
        if (target.attackTimer > 0 && target.attackTimer < 0.2 && Math.random() < 0.4 * diffMul) dodge = true
      }

      applyMovement(cpu, wantLeft && dist > 44, wantRight && dist > 44, jumpEdge, dodge, dt)
      if (light) tryAttack(cpu, 1)
      if (heavy) tryAttack(cpu, 2)
    }

    const humanInput = (f: FighterState, slot: 0 | 1, prevKeys: Record<string, boolean>, dt: number) => {
      const c = controls[slot]
      const jumpEdge = !!keys.current[c.jump] && !prevKeys[c.jump]
      applyMovement(f, !!keys.current[c.left], !!keys.current[c.right], jumpEdge, !!keys.current[c.dodge], dt)
      if (keys.current[c.light] && !prevKeys[c.light]) tryAttack(f, 1)
      if (keys.current[c.heavy] && !prevKeys[c.heavy]) tryAttack(f, 2)
    }

    const prevKeys: Record<string, boolean> = {}

    const loop = (now: number) => {
      raf = requestAnimationFrame(loop)
      let dt = (now - last) / 1000
      last = now
      if (dt > 0.05) dt = 0.05
      if (pausedRef.current || finishedRef.current) {
        draw(ctx)
        return
      }

      const all = fightersRef.current
      const active = all.filter((f) => !f.eliminated)

      for (const f of active) {
        if (f.human) {
          const slot: 0 | 1 = f.team === 0 ? 0 : 1
          humanInput(f, slot, prevKeys, dt)
        } else {
          cpuThink(f, all, dt)
        }
      }

      Object.keys(keys.current).forEach((k) => (prevKeys[k] = keys.current[k]))

      for (const f of active) physics(f, dt)

      for (const a of active) {
        if (a.attackTimer <= 0) continue
        for (const b of active) {
          if (a === b) continue
          hitCheck(a, b)
        }
      }

      for (const f of active) {
        if (f.x < -140 || f.x > WORLD.width + 140 || f.y > WORLD.height + 160 || f.y < -320) {
          f.stocks -= 1
          shakeRef.current = 18
          spawnHit(Math.max(40, Math.min(WORLD.width - 40, f.x)), Math.max(40, Math.min(WORLD.height - 40, f.y)), f.config.color, 26)
          if (f.stocks > 0) {
            const slot = f.team === 0 ? Number(f.id.split('-')[1]) : Number(f.id.split('-')[1]) + 4
            respawn(f, slot)
          } else {
            f.eliminated = true
          }
        }
      }

      const parts = particlesRef.current
      for (let i = parts.length - 1; i >= 0; i--) {
        const p = parts[i]
        p.life -= dt
        p.vy += 900 * dt
        p.x += p.vx * dt
        p.y += p.vy * dt
        if (p.life <= 0) parts.splice(i, 1)
      }
      if (shakeRef.current > 0) shakeRef.current = Math.max(0, shakeRef.current - 60 * dt)

      setHud(buildHud(all))

      const t0Alive = teamAlive(0, all)
      const t1Alive = teamAlive(1, all)
      if (!finishedRef.current && (!t0Alive || !t1Alive)) {
        finishedRef.current = true
        const winnerName = t0Alive ? TEAM_NAMES[0] : TEAM_NAMES[1]
        setTimeout(() => onFinish(winnerName), 900)
      }

      draw(ctx)
    }

    const buildHud = (all: FighterState[]): [MemberHud[], MemberHud[]] => {
      const map = (team: Team) =>
        all
          .filter((f) => f.team === team)
          .map((f) => ({
            color: f.config.color,
            damage: Math.round(f.damage),
            stocks: f.stocks,
            eliminated: f.eliminated,
            human: f.human,
            name: f.config.name,
          }))
      return [map(0), map(1)]
    }

    const draw = (ctx: CanvasRenderingContext2D) => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      const cw = canvas.clientWidth
      const ch = canvas.clientHeight
      if (canvas.width !== cw * dpr || canvas.height !== ch * dpr) {
        canvas.width = cw * dpr
        canvas.height = ch * dpr
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      const scale = cw / WORLD.width
      ctx.save()
      const sh = shakeRef.current
      ctx.translate((Math.random() - 0.5) * sh, (Math.random() - 0.5) * sh)
      ctx.scale(scale, scale)

      ctx.fillStyle = '#0b0d13'
      ctx.fillRect(-60, -200, WORLD.width + 120, WORLD.height + 400)

      ctx.strokeStyle = 'rgba(72,198,182,0.10)'
      ctx.lineWidth = 3
      for (let r = 90; r < 520; r += 80) {
        ctx.beginPath()
        ctx.arc(WORLD.width / 2, 250, r, 0, Math.PI * 2)
        ctx.stroke()
      }

      for (const p of PLATFORMS) {
        ctx.fillStyle = '#1f2634'
        roundRect(ctx, p.x, p.y, p.w, p.h, 8)
        ctx.fill()
        ctx.fillStyle = 'rgba(242,213,55,0.85)'
        ctx.fillRect(p.x, p.y, p.w, 4)
      }

      for (const p of particlesRef.current) {
        ctx.globalAlpha = Math.max(0, p.life * 2)
        ctx.fillStyle = p.color
        ctx.fillRect(p.x, p.y, 5, 5)
      }
      ctx.globalAlpha = 1

      for (const f of fightersRef.current) {
        if (!f.eliminated) drawFighter(ctx, f)
      }

      ctx.restore()
    }

    const drawFighter = (ctx: CanvasRenderingContext2D, f: FighterState) => {
      ctx.save()
      if (f.invulnerable > 0 && Math.floor(f.invulnerable * 20) % 2 === 0) ctx.globalAlpha = 0.4

      // team ring under the fighter
      ctx.fillStyle = TEAM_COLORS[f.team]
      ctx.globalAlpha = (ctx.globalAlpha) * 0.35
      roundRect(ctx, f.x - 3, f.y + f.height - 4, f.width + 6, 6, 3)
      ctx.fill()
      ctx.globalAlpha = f.invulnerable > 0 && Math.floor(f.invulnerable * 20) % 2 === 0 ? 0.4 : 1

      ctx.fillStyle = f.config.color
      roundRect(ctx, f.x, f.y, f.width, f.height, 9)
      ctx.fill()

      // team border to tell teams apart
      ctx.strokeStyle = TEAM_COLORS[f.team]
      ctx.lineWidth = 2.5
      roundRect(ctx, f.x, f.y, f.width, f.height, 9)
      ctx.stroke()

      ctx.fillStyle = f.config.accent
      const eyeX = f.facing === 1 ? f.x + f.width - 16 : f.x + 5
      roundRect(ctx, eyeX, f.y + 12, 11, 8, 3)
      ctx.fill()

      if (f.attackTimer > 0) {
        const reach = f.attackType === 2 ? 52 : 36
        ctx.fillStyle = f.attackType === 2 ? 'rgba(239,91,63,0.6)' : 'rgba(242,213,55,0.55)'
        const ax = f.facing === 1 ? f.x + f.width : f.x - reach
        roundRect(ctx, ax, f.y + 8, reach, f.height - 16, 8)
        ctx.fill()
      }

      // human marker
      if (f.human) {
        ctx.fillStyle = '#eef1f6'
        ctx.beginPath()
        ctx.moveTo(f.x + f.width / 2, f.y - 14)
        ctx.lineTo(f.x + f.width / 2 - 6, f.y - 6)
        ctx.lineTo(f.x + f.width / 2 + 6, f.y - 6)
        ctx.closePath()
        ctx.fill()
      }
      ctx.restore()
    }

    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const restart = () => {
    fightersRef.current = buildRoster(p1.id, p2.id, mode)
    particlesRef.current = []
    finishedRef.current = false
    setHud([[], []])
    setPaused(false)
  }

  return (
    <section className="battle">
      <div className="hud hud--teams">
        <TeamHud name={TEAM_NAMES[0]} color={TEAM_COLORS[0]} members={hud[0]} align="left" />
        <button type="button" className="hud__pause" onClick={() => setPaused((p) => !p)} aria-label="Pausa">
          {paused ? '▶' : 'II'}
        </button>
        <TeamHud name={TEAM_NAMES[1]} color={TEAM_COLORS[1]} members={hud[1]} align="right" />
      </div>

      <div className="stage-wrap">
        <canvas ref={canvasRef} className="stage-canvas" aria-label="Arena di combattimento 4 contro 4" />
        {paused && (
          <div className="pause-overlay">
            <div className="pause-card">
              <h3 className="title-section">Pausa</h3>
              <p className="hint">P1: A/D muovi · W salta · S schiva · F rapido · G pesante</p>
              {mode === 'local' && <p className="hint">P2: ←/→ muovi · ↑ salta · ↓ schiva · K rapido · L pesante</p>}
              <div className="row-actions row-actions--center">
                <Button className="btn-arcade" onClick={() => setPaused(false)}>Riprendi</Button>
                <Button variant="outline" className="btn-ghost" onClick={restart}>Riavvia</Button>
                <Button variant="outline" className="btn-ghost" onClick={onExit}>Esci</Button>
              </div>
            </div>
          </div>
        )}
      </div>
      <p className="battle-tip">Premi <kbd>Esc</kbd> per mettere in pausa · Il triangolo bianco indica i combattenti umani</p>
    </section>
  )
}

function TeamHud({ name, color, members, align }: { name: string; color: string; members: MemberHud[]; align: 'left' | 'right' }) {
  return (
    <div className={`team-hud team-hud--${align}`}>
      <div className="team-hud__top">
        <span className="team-hud__chip" style={{ background: color }} aria-hidden="true" />
        <span className="team-hud__name">{name}</span>
      </div>
      <div className="team-hud__members">
        {members.map((m, i) => {
          const heat = Math.min(1, m.damage / 180)
          return (
            <div key={i} className={`member ${m.eliminated ? 'is-out' : ''}`}>
              <div className="member__head">
                {m.human && <span className="member__tag">TU</span>}
                <span className="member__name">{m.name}</span>
              </div>
              <div className="member__damage" style={{ color: m.eliminated ? 'var(--rift-muted)' : `hsl(${48 - heat * 48}, 95%, ${62 - heat * 6}%)` }}>
                {m.eliminated ? 'KO' : `${m.damage}%`}
              </div>
              <div className="member__stocks">
                {Array.from({ length: 3 }).map((_, s) => (
                  <span key={s} className="member__stock" style={s < m.stocks ? { background: color } : undefined} />
                ))}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const rr = Math.min(r, w / 2, h / 2)
  ctx.beginPath()
  ctx.moveTo(x + rr, y)
  ctx.arcTo(x + w, y, x + w, y + h, rr)
  ctx.arcTo(x + w, y + h, x, y + h, rr)
  ctx.arcTo(x, y + h, x, y, rr)
  ctx.arcTo(x, y, x + w, y, rr)
  ctx.closePath()
}
