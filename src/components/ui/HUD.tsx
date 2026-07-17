import { useGameStore } from '../../state/gameStore'
import { GAME } from '../../config/gameConfig'

function Meter({ label, value, tone, warning }: { label: string; value: number; tone: string; warning?: boolean }) {
  return (
    <div className={`meter ${warning ? 'is-warning' : ''}`}>
      <div className="meter-copy"><span>{label}</span><strong>{Math.round(value)}</strong></div>
      <div className="meter-track"><i style={{ width: `${Math.max(0, Math.min(100, value))}%`, background: tone }} /></div>
    </div>
  )
}

export function HUD() {
  const { phase, score, wave, hull, shield, boost, heat, secondaryCooldown, cameraMode, waveBanner, enemies } = useGameStore()
  if (phase === 'menu') return null
  const boss = enemies.find((enemy) => enemy.type === 'boss')
  const cooldown = Math.max(0, 100 - (secondaryCooldown / GAME.secondary.cooldown) * 100)
  return (
    <div className={`hud ${hull < 30 ? 'critical' : ''}`} aria-hidden={phase !== 'playing'}>
      <div className="hud-topline">
        <div className="mission-mark"><span>OV//</span> LIVE VECTOR</div>
        <div className="wave-readout"><small>WAVE</small><strong>{String(wave).padStart(2, '0')}</strong></div>
        <div className="score-readout"><small>SCORE</small><strong>{score.toLocaleString('en-US').padStart(7, '0')}</strong></div>
      </div>

      {boss && (
        <div className="boss-bar">
          <div><span>OMEGA CARRIER</span><small>WEAK POINTS EXPOSED</small></div>
          <div className="boss-track"><i style={{ width: `${(boss.health / boss.maxHealth) * 100}%` }} /></div>
        </div>
      )}

      {waveBanner && <div className="wave-banner"><span>INCOMING</span>{waveBanner}</div>}

      <div className="reticle">
        <i className="reticle-ring" />
        <i className="reticle-dot" />
        <b className="tick t1" /><b className="tick t2" /><b className="tick t3" /><b className="tick t4" />
      </div>

      <div className="hud-left">
        <div className="panel-label">VESSEL INTEGRITY</div>
        <Meter label="SHIELD" value={shield} tone="#8cecff" />
        <Meter label="HULL" value={hull} tone="#ff5d6c" warning={hull < 30} />
        <Meter label="THRUST" value={boost} tone="#4d6bff" />
      </div>

      <div className="hud-right">
        <div className="panel-label">WEAPON ARRAY</div>
        <Meter label={heat >= 99 ? 'VENT / R' : 'CANNON HEAT'} value={heat} tone={heat > 80 ? '#ff5d6c' : '#ffc857'} warning={heat > 88} />
        <Meter label="PLASMA READY" value={cooldown} tone="#ffc857" />
        <div className="weapon-note">LMB <span>RAPID</span> · RMB <span>PLASMA</span></div>
      </div>

      <div className="velocity-readout">
        <span>CAM {cameraMode === 'chase' ? 'CHASE' : 'COCKPIT'}</span>
        <span>HOSTILES {enemies.length}</span>
      </div>
      <div className="pointer-note">CLICK FLIGHT AREA TO CAPTURE AIM · ESC TO RELEASE</div>
    </div>
  )
}
