import { useState } from 'react'
import { useGameStore } from '../../state/gameStore'
import { audio } from '../../systems/AudioManager'

const controls = [
  ['W / S', 'Drive / reverse'], ['A / D', 'Strafe'], ['MOUSE', 'Aim & steer'],
  ['LMB', 'Energy cannon'], ['RMB', 'Plasma strike'], ['SHIFT', 'Phase boost'],
  ['SPACE / C', 'Lift / descend'], ['Q / E', 'Roll'], ['R', 'Vent heat'],
  ['V', 'Camera'], ['P / ESC', 'Pause'], ['M', 'Mute'],
]

function Toggle({ checked, onChange, label, detail }: { checked: boolean; onChange: (value: boolean) => void; label: string; detail: string }) {
  return (
    <button className="setting-toggle" onClick={() => onChange(!checked)} aria-pressed={checked}>
      <span><strong>{label}</strong><small>{detail}</small></span>
      <i className={checked ? 'on' : ''}><b /></i>
    </button>
  )
}

export function MainMenu() {
  const phase = useGameStore((state) => state.phase)
  const startGame = useGameStore((state) => state.startGame)
  const simplified = useGameStore((state) => state.simplified)
  const setSimplified = useGameStore((state) => state.setSimplified)
  const damageNumbers = useGameStore((state) => state.damageNumbers)
  const setDamageNumbers = useGameStore((state) => state.setDamageNumbers)
  const bestScore = useGameStore((state) => state.bestScore)
  const [settings, setSettings] = useState(false)
  if (phase !== 'menu') return null
  const launch = () => { audio.unlock(); startGame() }
  return (
    <div className="overlay menu-overlay">
      <div className="menu-grain" />
      <header className="brand-line"><span>VANTA SIGNAL LABS</span><span>COMBAT BUILD 01.6</span></header>
      <main className="menu-grid">
        <section className="title-block">
          <div className="eyebrow"><span /> ARCADE FLIGHT PROTOCOL</div>
          <h1>ORBITAL<br /><em>VEIL</em></h1>
          <p>Pilot the Lumen-class saucer through a collapsing defense grid. Break the signal. Outfly the swarm. Stay luminous.</p>
          <div className="menu-actions">
            <button className="launch-button" onClick={launch}><span>ENTER THE VEIL</span><b>→</b></button>
            <button className="text-button" onClick={() => setSettings(!settings)}>{settings ? 'CLOSE SETTINGS' : 'FLIGHT SETTINGS'}</button>
          </div>
          {bestScore > 0 && <div className="best-score">PERSONAL SIGNAL <strong>{bestScore.toLocaleString()}</strong></div>}
        </section>

        <aside className="briefing-card">
          <div className="card-index">// CONTROL MAP</div>
          {settings ? (
            <div className="settings-panel">
              <h2>Handling profile</h2>
              <p>Change how the saucer responds without lowering enemy pressure.</p>
              <Toggle checked={simplified} onChange={setSimplified} label="Assisted steering" detail="Softer aim and automatic bank limits" />
              <Toggle checked={damageNumbers} onChange={setDamageNumbers} label="Damage numbers" detail="Show impact values near targets" />
              <div className="settings-tip">AUDIO CAN BE MUTED ANY TIME WITH <kbd>M</kbd></div>
            </div>
          ) : (
            <>
              <h2>Flight controls</h2>
              <div className="control-grid">
                {controls.map(([key, action]) => <div key={key}><kbd>{key}</kbd><span>{action}</span></div>)}
              </div>
              <div className="pointer-brief"><i /> Mouse steering activates when you click the flight area.</div>
            </>
          )}
        </aside>
      </main>
      <footer className="menu-footer"><span>ORIGINAL PROCEDURAL VESSELS</span><span>DESKTOP · POINTER LOCK · WEB AUDIO</span></footer>
    </div>
  )
}

export function PauseMenu() {
  const phase = useGameStore((state) => state.phase)
  const setPhase = useGameStore((state) => state.setPhase)
  if (phase !== 'paused') return null
  return (
    <div className="overlay pause-overlay">
      <div className="pause-card">
        <span className="eyebrow">SIGNAL HELD</span>
        <h2>FLIGHT<br />PAUSED</h2>
        <button className="launch-button" onClick={() => setPhase('playing')}><span>RESUME VECTOR</span><b>→</b></button>
        <button className="text-button" onClick={() => setPhase('menu')}>ABANDON RUN</button>
      </div>
    </div>
  )
}

export function GameOver() {
  const { phase, score, bestScore, wave, kills, startGame, setPhase } = useGameStore()
  if (phase !== 'gameover') return null
  return (
    <div className="overlay gameover-overlay">
      <div className="gameover-card">
        <div className="eyebrow"><span /> SIGNAL LOST</div>
        <h2>THE VEIL<br />CLOSED.</h2>
        <div className="run-stats">
          <div><small>SCORE</small><strong>{score.toLocaleString()}</strong></div>
          <div><small>WAVE</small><strong>{String(wave).padStart(2, '0')}</strong></div>
          <div><small>TARGETS</small><strong>{kills}</strong></div>
        </div>
        {score >= bestScore && score > 0 && <div className="new-best">NEW PERSONAL SIGNAL</div>}
        <div className="menu-actions">
          <button className="launch-button" onClick={() => { audio.unlock(); startGame() }}><span>RE-ENTER</span><b>↻</b></button>
          <button className="text-button" onClick={() => setPhase('menu')}>RETURN TO TITLE</button>
        </div>
      </div>
    </div>
  )
}
