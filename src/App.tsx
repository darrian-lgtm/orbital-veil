import { useEffect } from 'react'
import { GameScene } from './components/game/GameScene'
import { HUD } from './components/ui/HUD'
import { GameOver, MainMenu, PauseMenu } from './components/ui/Overlays'
import { useGameStore } from './state/gameStore'
import { audio } from './systems/AudioManager'
import { input } from './systems/InputManager'

export function App() {
  const muted = useGameStore((state) => state.muted)
  useEffect(() => input.install(
    () => {
      const state = useGameStore.getState()
      if (state.phase === 'playing' || state.phase === 'paused') state.togglePause()
      input.resetButtons()
    },
    () => useGameStore.getState().toggleMute(),
    () => useGameStore.getState().toggleCamera(),
  ), [])
  useEffect(() => audio.setMuted(muted), [muted])

  return (
    <div className="app-shell">
      <GameScene />
      <HUD />
      <MainMenu />
      <PauseMenu />
      <GameOver />
      <div className={`mute-badge ${muted ? 'visible' : ''}`}>AUDIO MUTED · M</div>
    </div>
  )
}
