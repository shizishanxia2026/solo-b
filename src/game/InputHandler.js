export class InputHandler {
  constructor() {
    this.keys = {}
    this.touchControls = {}
    
    this.onMove = null
    this.onGrab = null
    this.onStart = null
    
    this.init()
  }

  init() {
    document.addEventListener('keydown', (e) => this.handleKeyDown(e))
    document.addEventListener('keyup', (e) => this.handleKeyUp(e))
  }

  handleKeyDown(e) {
    if (this.keys[e.code]) return
    this.keys[e.code] = true
    
    switch (e.code) {
      case 'ArrowLeft':
      case 'KeyA':
        this.updateMoveDirection()
        break
      case 'ArrowRight':
      case 'KeyD':
        this.updateMoveDirection()
        break
      case 'ArrowUp':
      case 'KeyW':
        this.updateMoveDirection()
        break
      case 'ArrowDown':
      case 'KeyS':
        this.updateMoveDirection()
        break
      case 'Space':
        e.preventDefault()
        if (this.onGrab) this.onGrab()
        break
      case 'Enter':
        if (this.onStart) this.onStart()
        break
    }
  }

  handleKeyUp(e) {
    this.keys[e.code] = false
    
    switch (e.code) {
      case 'ArrowLeft':
      case 'KeyA':
      case 'ArrowRight':
      case 'KeyD':
      case 'ArrowUp':
      case 'KeyW':
      case 'ArrowDown':
      case 'KeyS':
        this.updateMoveDirection()
        break
    }
  }

  updateMoveDirection() {
    if (!this.onMove) return
    
    let dx = 0
    let dz = 0
    
    if (this.keys['ArrowLeft'] || this.keys['KeyA']) dx -= 1
    if (this.keys['ArrowRight'] || this.keys['KeyD']) dx += 1
    if (this.keys['ArrowUp'] || this.keys['KeyW']) dz -= 1
    if (this.keys['ArrowDown'] || this.keys['KeyS']) dz += 1
    
    const length = Math.sqrt(dx * dx + dz * dz)
    if (length > 0) {
      dx /= length
      dz /= length
    }
    
    this.onMove(dx, dz)
  }

  setupTouchControls(leftElement, rightElement, upElement, downElement, grabElement, startElement) {
    const setupButton = (element, onStart, onEnd) => {
      if (!element) return
      
      element.addEventListener('touchstart', (e) => {
        e.preventDefault()
        if (onStart) onStart()
      })
      
      element.addEventListener('touchend', (e) => {
        e.preventDefault()
        if (onEnd) onEnd()
      })
      
      element.addEventListener('mousedown', (e) => {
        if (onStart) onStart()
      })
      
      element.addEventListener('mouseup', (e) => {
        if (onEnd) onEnd()
      })
      
      element.addEventListener('mouseleave', (e) => {
        if (onEnd) onEnd()
      })
    }
    
    if (leftElement) {
      setupButton(
        leftElement,
        () => { this.touchControls.left = true; this.updateTouchMove() },
        () => { this.touchControls.left = false; this.updateTouchMove() }
      )
    }
    
    if (rightElement) {
      setupButton(
        rightElement,
        () => { this.touchControls.right = true; this.updateTouchMove() },
        () => { this.touchControls.right = false; this.updateTouchMove() }
      )
    }
    
    if (upElement) {
      setupButton(
        upElement,
        () => { this.touchControls.up = true; this.updateTouchMove() },
        () => { this.touchControls.up = false; this.updateTouchMove() }
      )
    }
    
    if (downElement) {
      setupButton(
        downElement,
        () => { this.touchControls.down = true; this.updateTouchMove() },
        () => { this.touchControls.down = false; this.updateTouchMove() }
      )
    }
    
    if (grabElement) {
      setupButton(
        grabElement,
        () => { if (this.onGrab) this.onGrab() },
        null
      )
    }
    
    if (startElement) {
      setupButton(
        startElement,
        () => { if (this.onStart) this.onStart() },
        null
      )
    }
  }

  updateTouchMove() {
    if (!this.onMove) return
    
    let dx = 0
    let dz = 0
    
    if (this.touchControls.left) dx -= 1
    if (this.touchControls.right) dx += 1
    if (this.touchControls.up) dz -= 1
    if (this.touchControls.down) dz += 1
    
    const length = Math.sqrt(dx * dx + dz * dz)
    if (length > 0) {
      dx /= length
      dz /= length
    }
    
    this.onMove(dx, dz)
  }

  setJoystickMove(dx, dz) {
    if (this.onMove) {
      this.onMove(dx, dz)
    }
  }

  dispose() {
    document.removeEventListener('keydown', this.handleKeyDown)
    document.removeEventListener('keyup', this.handleKeyUp)
  }
}
