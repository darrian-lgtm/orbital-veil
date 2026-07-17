class InputManager {
  keys = new Set<string>()
  primary = false
  secondary = false
  mouseX = 0
  mouseY = 0
  private cleanup?: () => void

  install(onPause: () => void, onMute: () => void, onCamera: () => void) {
    if (this.cleanup) return this.cleanup
    const keydown = (event: KeyboardEvent) => {
      this.keys.add(event.code)
      if (event.code === 'Escape' || event.code === 'KeyP') onPause()
      if (event.code === 'KeyM') onMute()
      if (event.code === 'KeyV') onCamera()
      if (['Space', 'ArrowUp', 'ArrowDown'].includes(event.code)) event.preventDefault()
    }
    const keyup = (event: KeyboardEvent) => this.keys.delete(event.code)
    const mousemove = (event: MouseEvent) => {
      if (document.pointerLockElement) {
        this.mouseX += event.movementX
        this.mouseY += event.movementY
      }
    }
    const mousedown = (event: MouseEvent) => {
      if (event.button === 0) this.primary = true
      if (event.button === 2) this.secondary = true
    }
    const mouseup = (event: MouseEvent) => {
      if (event.button === 0) this.primary = false
      if (event.button === 2) this.secondary = false
    }
    const contextmenu = (event: MouseEvent) => event.preventDefault()
    window.addEventListener('keydown', keydown)
    window.addEventListener('keyup', keyup)
    window.addEventListener('mousemove', mousemove)
    window.addEventListener('mousedown', mousedown)
    window.addEventListener('mouseup', mouseup)
    window.addEventListener('contextmenu', contextmenu)
    this.cleanup = () => {
      window.removeEventListener('keydown', keydown)
      window.removeEventListener('keyup', keyup)
      window.removeEventListener('mousemove', mousemove)
      window.removeEventListener('mousedown', mousedown)
      window.removeEventListener('mouseup', mouseup)
      window.removeEventListener('contextmenu', contextmenu)
      this.cleanup = undefined
    }
    return this.cleanup
  }

  consumeMouse() {
    const movement = { x: this.mouseX, y: this.mouseY }
    this.mouseX = 0
    this.mouseY = 0
    return movement
  }

  down(...codes: string[]) {
    return codes.some((code) => this.keys.has(code))
  }

  resetButtons() {
    this.primary = false
    this.secondary = false
  }
}

export const input = new InputManager()
