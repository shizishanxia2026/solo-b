import * as THREE from 'three'
import { GameEngine } from './GameEngine'
import { ClawMachine } from './ClawMachine'
import { Claw, ClawState } from './Claw'
import { Doll, DollTypes } from './Doll'

export const GameState = {
  READY: 'ready',
  PLAYING: 'playing',
  GRABBING: 'grabbing',
  WIN: 'win',
  LOSE: 'lose',
  GAME_OVER: 'gameover'
}

export class GameManager {
  constructor(container) {
    this.container = container
    this.engine = null
    this.machine = null
    this.claw = null
    this.dolls = []
    
    this.state = GameState.READY
    this.score = 0
    this.coins = 10
    this.level = 1
    this.attempts = 0
    this.wins = 0
    
    this.onStateChange = null
    this.onScoreChange = null
    this.onCoinsChange = null
    this.onLevelChange = null
    this.onWin = null
    this.onLose = null
    
    this.inputHandler = null
  }

  init() {
    this.engine = new GameEngine(this.container)
    this.engine.init()
    
    this.machine = new ClawMachine(this.engine, { x: 0, y: 0, z: 0 })
    
    const bounds = this.machine.getPlayAreaBounds()
    this.claw = new Claw(this.engine, bounds)
    
    this.claw.onGrabComplete = (doll) => this.handleGrabComplete(doll)
    
    this.engine.addAnimationCallback((delta) => this.update(delta))
    
    this.spawnDolls()
    
    this.state = GameState.READY
    
    return this
  }

  spawnDolls() {
    for (const doll of this.dolls) {
      doll.dispose()
    }
    this.dolls = []
    
    const bounds = this.machine.getPlayAreaBounds()
    const groundY = this.machine.getGroundPosition()
    
    const dollCount = this.getDollCountForLevel()
    const types = Object.values(DollTypes)
    
    const gridPositions = this.generateGridPositions(bounds, dollCount)
    
    for (let i = 0; i < dollCount; i++) {
      const type = types[Math.floor(Math.random() * types.length)]
      const value = this.getDollValue(type)
      const pos = gridPositions[i]
      const dollRadius = 0.4
      
      const doll = new Doll(
        this.engine,
        type,
        {
          x: pos.x,
          y: groundY + dollRadius,
          z: pos.z
        },
        value
      )
      
      doll.onGrabbed = () => this.onDollGrabbed(doll)
      doll.onReleased = () => this.onDollReleased(doll)
      
      this.dolls.push(doll)
    }
  }

  generateGridPositions(bounds, count) {
    const positions = []
    const spacing = 0.9
    const centerX = (bounds.minX + bounds.maxX) / 2
    const centerZ = (bounds.minZ + bounds.maxZ) / 2
    
    const gridSize = Math.ceil(Math.sqrt(count))
    const halfGrid = (gridSize - 1) / 2
    
    for (let i = 0; i < gridSize && positions.length < count; i++) {
      for (let j = 0; j < gridSize && positions.length < count; j++) {
        const x = centerX + (i - halfGrid) * spacing + (Math.random() - 0.5) * 0.3
        const z = centerZ + (j - halfGrid) * spacing + (Math.random() - 0.5) * 0.3
        
        positions.push({ x, z })
      }
    }
    
    return positions
  }

  getDollCountForLevel() {
    return Math.min(6 + this.level * 2, 20)
  }

  getDollValue(type) {
    const values = {
      [DollTypes.BEAR]: 100,
      [DollTypes.RABBIT]: 120,
      [DollTypes.CAT]: 150,
      [DollTypes.DOG]: 130,
      [DollTypes.PENGUIN]: 200
    }
    return values[type] || 100
  }

  startGame() {
    if (this.coins <= 0) {
      this.setState(GameState.GAME_OVER)
      return false
    }
    
    if (this.state !== GameState.READY && this.state !== GameState.WIN && this.state !== GameState.LOSE) {
      return false
    }
    
    this.coins--
    this.attempts++
    this.setState(GameState.PLAYING)
    this.notifyCoinsChange()
    
    this.claw.reset()
    
    return true
  }

  moveClaw(dx, dz) {
    if (this.state !== GameState.PLAYING) return
    this.claw.setMoveDirection(dx, dz)
  }

  triggerGrab() {
    if (this.state !== GameState.PLAYING && this.state !== GameState.GRABBING) return
    if (this.claw.isBusy()) return
    
    const success = this.claw.startGrab()
    if (success) {
      this.setState(GameState.GRABBING)
    }
  }

  update(delta) {
    this.claw.update(delta)
    
    for (const doll of this.dolls) {
      doll.update(delta)
    }
    
    if (this.state === GameState.GRABBING) {
      if (this.claw.state === ClawState.CLOSING) {
        this.tryGrabDoll()
      }
    }
  }

  tryGrabDoll() {
    const grabChance = this.getGrabChance()
    
    const potentialDoll = this.claw.checkCollisionWithDolls(this.dolls)
    
    if (potentialDoll && Math.random() < grabChance) {
      this.claw.grabObject(potentialDoll)
    }
  }

  getGrabChance() {
    const baseChance = 0.7
    const levelReduction = (this.level - 1) * 0.05
    return Math.max(baseChance - levelReduction, 0.3)
  }

  handleGrabComplete(doll) {
    if (doll) {
      this.score += doll.value
      this.wins++
      doll.setWon()
      
      this.setState(GameState.WIN)
      this.notifyScoreChange()
      
      if (this.onWin) {
        this.onWin(doll)
      }
      
      this.checkLevelUp()
    } else {
      this.setState(GameState.LOSE)
      
      if (this.onLose) {
        this.onLose()
      }
    }
    
    setTimeout(() => {
      this.setState(GameState.READY)
    }, 2000)
  }

  onDollGrabbed(doll) {
    if (doll.body) {
      doll.body.mass = 0
      doll.body.updateMassProperties()
      doll.body.velocity.setZero()
      doll.body.angularVelocity.setZero()
    }
  }

  onDollReleased(doll) {
    if (doll.body && doll.isActive) {
      doll.body.mass = 1
      doll.body.updateMassProperties()
    }
  }

  checkLevelUp() {
    const winsNeeded = this.level * 2
    if (this.wins >= winsNeeded) {
      this.level++
      this.coins += 3
      this.notifyLevelChange()
      this.notifyCoinsChange()
      
      this.respawnDolls()
    }
  }

  respawnDolls() {
    const wonDolls = this.dolls.filter(d => d.isWon)
    const activeDolls = this.dolls.filter(d => !d.isWon)
    
    for (const doll of wonDolls) {
      doll.dispose()
    }
    
    this.dolls = activeDolls
    
    const bounds = this.machine.getPlayAreaBounds()
    const groundY = this.machine.getGroundPosition()
    const types = Object.values(DollTypes)
    const needed = this.getDollCountForLevel() - this.dolls.length
    
    for (let i = 0; i < needed; i++) {
      const type = types[Math.floor(Math.random() * types.length)]
      const value = this.getDollValue(type)
      
      const x = bounds.minX + Math.random() * (bounds.maxX - bounds.minX)
      const z = bounds.minZ + Math.random() * (bounds.maxZ - bounds.minZ)
      
      const doll = new Doll(
        this.engine,
        type,
        {
          x,
          y: groundY + 1,
          z
        },
        value
      )
      
      doll.onGrabbed = () => this.onDollGrabbed(doll)
      doll.onReleased = () => this.onDollReleased(doll)
      
      this.dolls.push(doll)
    }
  }

  setState(newState) {
    if (this.state === newState) return
    
    this.state = newState
    
    if (this.onStateChange) {
      this.onStateChange(newState)
    }
  }

  notifyScoreChange() {
    if (this.onScoreChange) {
      this.onScoreChange(this.score)
    }
  }

  notifyCoinsChange() {
    if (this.onCoinsChange) {
      this.onCoinsChange(this.coins)
    }
  }

  notifyLevelChange() {
    if (this.onLevelChange) {
      this.onLevelChange(this.level)
    }
  }

  resetGame() {
    this.score = 0
    this.coins = 10
    this.level = 1
    this.attempts = 0
    this.wins = 0
    
    this.claw.reset()
    this.spawnDolls()
    this.setState(GameState.READY)
    
    this.notifyScoreChange()
    this.notifyCoinsChange()
    this.notifyLevelChange()
  }

  addCoins(count = 5) {
    this.coins += count
    this.notifyCoinsChange()
    
    if (this.state === GameState.GAME_OVER) {
      this.setState(GameState.READY)
    }
  }

  getStats() {
    return {
      score: this.score,
      coins: this.coins,
      level: this.level,
      attempts: this.attempts,
      wins: this.wins,
      state: this.state
    }
  }

  dispose() {
    if (this.engine) {
      this.engine.dispose()
    }
    
    for (const doll of this.dolls) {
      doll.dispose()
    }
    
    if (this.claw) {
      this.claw.dispose()
    }
  }
}
