import * as THREE from 'three'
import * as CANNON from 'cannon-es'

export const ClawState = {
  IDLE: 'idle',
  MOVING: 'moving',
  DESCENDING: 'descending',
  GRABBING: 'grabbing',
  CLOSING: 'closing',
  ASCENDING: 'ascending',
  RETURNING: 'returning',
  RELEASING: 'releasing'
}

export class Claw {
  constructor(engine, bounds) {
    this.engine = engine
    this.bounds = bounds
    
    this.state = ClawState.IDLE
    this.position = {
      x: (bounds.minX + bounds.maxX) / 2,
      y: bounds.maxY - 1,
      z: (bounds.minZ + bounds.maxZ) / 2
    }
    
    this.targetPosition = { ...this.position }
    this.speed = 5
    this.descentSpeed = 3
    this.ascentSpeed = 4
    
    this.clawOpenAngle = 0.5
    this.clawClosedAngle = 0
    this.currentClawAngle = this.clawOpenAngle
    this.clawAngleSpeed = 3
    
    this.cableLength = 1
    
    this.leftFinger = null
    this.rightFinger = null
    this.frontFinger = null
    this.backFinger = null
    this.gripper = null
    this.cable = null
    this.carriage = null
    
    this.grabbedObject = null
    this.isGrabbing = false
    
    this.moveDirection = { x: 0, z: 0 }
    
    this.init()
  }

  init() {
    this.createMaterials()
    this.createCarriage()
    this.createCable()
    this.createGripper()
    this.createFingers()
    
    this.updateVisualPosition()
  }

  createMaterials() {
    this.metalMaterial = new THREE.MeshStandardMaterial({
      color: 0x888888,
      roughness: 0.3,
      metalness: 0.8
    })
    
    this.knuckleMaterial = new THREE.MeshStandardMaterial({
      color: 0xcc4444,
      roughness: 0.4,
      metalness: 0.6
    })
  }

  createCarriage() {
    const carriageGeometry = new THREE.BoxGeometry(1.5, 0.5, 1.5)
    this.carriage = new THREE.Mesh(carriageGeometry, this.metalMaterial)
    this.carriage.position.set(
      this.position.x,
      this.bounds.maxY - 0.5,
      this.position.z
    )
    this.carriage.castShadow = true
    this.engine.scene.add(this.carriage)
  }

  createCable() {
    const cableGeometry = new THREE.CylinderGeometry(0.03, 0.03, this.cableLength, 8)
    const cableMaterial = new THREE.MeshStandardMaterial({
      color: 0x555555,
      roughness: 0.6
    })
    this.cable = new THREE.Mesh(cableGeometry, cableMaterial)
    this.cable.position.set(
      this.position.x,
      this.bounds.maxY - 0.5 - this.cableLength/2,
      this.position.z
    )
    this.engine.scene.add(this.cable)
  }

  createGripper() {
    const gripperGeometry = new THREE.CylinderGeometry(0.3, 0.3, 0.4, 16)
    this.gripper = new THREE.Mesh(gripperGeometry, this.knuckleMaterial)
    this.gripper.position.set(
      this.position.x,
      this.position.y,
      this.position.z
    )
    this.gripper.castShadow = true
    this.engine.scene.add(this.gripper)
  }

  createFingers() {
    const fingerLength = 1.2
    const fingerGeometry = new THREE.BoxGeometry(0.15, fingerLength, 0.15)
    
    const fingerPositions = [
      { name: 'left', x: -0.25, z: 0, rotY: 0 },
      { name: 'right', x: 0.25, z: 0, rotY: Math.PI },
      { name: 'front', x: 0, z: -0.25, rotY: Math.PI / 2 },
      { name: 'back', x: 0, z: 0.25, rotY: -Math.PI / 2 }
    ]
    
    this.fingers = []
    
    for (const config of fingerPositions) {
      const finger = new THREE.Mesh(fingerGeometry, this.metalMaterial)
      const pivot = new THREE.Group()
      
      pivot.position.set(
        this.position.x + config.x,
        this.position.y - 0.2,
        this.position.z + config.z
      )
      pivot.rotation.y = config.rotY
      
      finger.position.y = -fingerLength / 2
      finger.castShadow = true
      
      pivot.add(finger)
      this.engine.scene.add(pivot)
      
      this.fingers.push({ pivot, finger, config, currentAngle: 0 })
    }
  }

  setMoveDirection(dx, dz) {
    this.moveDirection.x = dx
    this.moveDirection.z = dz
  }

  startGrab() {
    if (this.state !== ClawState.IDLE && this.state !== ClawState.MOVING) {
      return false
    }
    
    this.state = ClawState.DESCENDING
    this.targetPosition.y = this.bounds.minY + 1.5
    return true
  }

  update(delta) {
    switch (this.state) {
      case ClawState.IDLE:
        this.handleIdleMovement(delta)
        break
      case ClawState.MOVING:
        this.handleMovement(delta)
        break
      case ClawState.DESCENDING:
        this.handleDescent(delta)
        break
      case ClawState.GRABBING:
        this.handleGrabbing(delta)
        break
      case ClawState.CLOSING:
        this.handleClosing(delta)
        break
      case ClawState.ASCENDING:
        this.handleAscent(delta)
        break
      case ClawState.RETURNING:
        this.handleReturning(delta)
        break
      case ClawState.RELEASING:
        this.handleReleasing(delta)
        break
    }
    
    this.updateFingers(delta)
    this.updateVisualPosition()
  }

  handleIdleMovement(delta) {
    if (this.moveDirection.x !== 0 || this.moveDirection.z !== 0) {
      this.state = ClawState.MOVING
    }
  }

  handleMovement(delta) {
    const dx = this.moveDirection.x * this.speed * delta
    const dz = this.moveDirection.z * this.speed * delta
    
    this.position.x = THREE.MathUtils.clamp(
      this.position.x + dx,
      this.bounds.minX,
      this.bounds.maxX
    )
    this.position.z = THREE.MathUtils.clamp(
      this.position.z + dz,
      this.bounds.minZ,
      this.bounds.maxZ
    )
    
    if (this.moveDirection.x === 0 && this.moveDirection.z === 0) {
      this.state = ClawState.IDLE
    }
  }

  handleDescent(delta) {
    this.position.y -= this.descentSpeed * delta
    
    if (this.position.y <= this.targetPosition.y) {
      this.position.y = this.targetPosition.y
      this.state = ClawState.CLOSING
    }
  }

  handleClosing(delta) {
    this.currentClawAngle = THREE.MathUtils.lerp(
      this.currentClawAngle,
      this.clawClosedAngle,
      delta * this.clawAngleSpeed
    )
    
    if (Math.abs(this.currentClawAngle - this.clawClosedAngle) < 0.01) {
      this.currentClawAngle = this.clawClosedAngle
      this.state = ClawState.ASCENDING
      this.targetPosition.y = this.bounds.maxY - 1
    }
  }

  handleAscent(delta) {
    this.position.y += this.ascentSpeed * delta
    
    if (this.position.y >= this.targetPosition.y) {
      this.position.y = this.targetPosition.y
      this.state = ClawState.RETURNING
      this.targetPosition.x = (this.bounds.minX + this.bounds.maxX) / 2
      this.targetPosition.z = (this.bounds.minZ + this.bounds.maxZ) / 2
    }
  }

  handleReturning(delta) {
    const dx = this.targetPosition.x - this.position.x
    const dz = this.targetPosition.z - this.position.z
    const distance = Math.sqrt(dx * dx + dz * dz)
    
    if (distance < 0.1) {
      this.position.x = this.targetPosition.x
      this.position.z = this.targetPosition.z
      this.state = ClawState.RELEASING
    } else {
      const moveX = (dx / distance) * this.speed * delta
      const moveZ = (dz / distance) * this.speed * delta
      this.position.x += moveX
      this.position.z += moveZ
    }
  }

  handleReleasing(delta) {
    this.currentClawAngle = THREE.MathUtils.lerp(
      this.currentClawAngle,
      this.clawOpenAngle,
      delta * this.clawAngleSpeed
    )
    
    if (Math.abs(this.currentClawAngle - this.clawOpenAngle) < 0.01) {
      this.currentClawAngle = this.clawOpenAngle
      this.releaseGrabbedObject()
      this.state = ClawState.IDLE
      
      if (this.onGrabComplete) {
        this.onGrabComplete(this.grabbedObject)
        this.grabbedObject = null
      }
    }
  }

  handleGrabbing(delta) {
  }

  updateFingers(delta) {
    for (const fingerData of this.fingers) {
      const targetAngle = this.currentClawAngle
      fingerData.currentAngle = THREE.MathUtils.lerp(
        fingerData.currentAngle,
        targetAngle,
        delta * this.clawAngleSpeed
      )
      fingerData.pivot.rotation.x = fingerData.currentAngle
    }
  }

  updateVisualPosition() {
    const carriageY = this.bounds.maxY - 0.5
    
    this.carriage.position.x = this.position.x
    this.carriage.position.z = this.position.z
    this.carriage.position.y = carriageY
    
    this.cableLength = carriageY - this.position.y
    const cableScale = this.cableLength > 0 ? this.cableLength : 0.01
    
    this.cable.position.x = this.position.x
    this.cable.position.z = this.position.z
    this.cable.position.y = carriageY - this.cableLength / 2
    this.cable.scale.y = this.cableLength
    
    this.gripper.position.x = this.position.x
    this.gripper.position.z = this.position.z
    this.gripper.position.y = this.position.y
    
    for (const fingerData of this.fingers) {
      const config = fingerData.config
      fingerData.pivot.position.x = this.position.x + config.x
      fingerData.pivot.position.z = this.position.z + config.z
      fingerData.pivot.position.y = this.position.y - 0.2
    }
    
    if (this.grabbedObject && this.grabbedObject.mesh) {
      this.grabbedObject.mesh.position.set(
        this.position.x,
        this.position.y - 1,
        this.position.z
      )
      if (this.grabbedObject.body) {
        this.grabbedObject.body.position = new CANNON.Vec3(
          this.position.x,
          this.position.y - 1,
          this.position.z
        )
      }
    }
  }

  checkCollisionWithDolls(dolls) {
    const clawRadius = 0.8
    const clawY = this.position.y - 0.8
    
    for (const doll of dolls) {
      if (!doll.isActive) continue
      
      const dx = doll.position.x - this.position.x
      const dz = doll.position.z - this.position.z
      const dy = doll.position.y - clawY
      const distance = Math.sqrt(dx * dx + dz * dz + dy * dy)
      
      if (distance < clawRadius + (doll.radius || 0.3)) {
        return doll
      }
    }
    
    return null
  }

  tryGrab(dolls) {
    const doll = this.checkCollisionWithDolls(dolls)
    if (doll) {
      this.grabObject(doll)
      return true
    }
    return false
  }

  grabObject(doll) {
    this.grabbedObject = doll
    doll.isGrabbed = true
    doll.onGrabbed?.()
  }

  releaseGrabbedObject() {
    if (this.grabbedObject) {
      this.grabbedObject.isGrabbed = false
      this.grabbedObject.onReleased?.()
      this.grabbedObject = null
    }
  }

  reset() {
    this.state = ClawState.IDLE
    this.position = {
      x: (this.bounds.minX + this.bounds.maxX) / 2,
      y: this.bounds.maxY - 1,
      z: (this.bounds.minZ + this.bounds.maxZ) / 2
    }
    this.targetPosition = { ...this.position }
    this.currentClawAngle = this.clawOpenAngle
    this.moveDirection = { x: 0, z: 0 }
    this.releaseGrabbedObject()
    
    for (const fingerData of this.fingers) {
      fingerData.currentAngle = 0
    }
    
    this.updateVisualPosition()
  }

  isBusy() {
    return this.state !== ClawState.IDLE && this.state !== ClawState.MOVING
  }

  dispose() {
    if (this.carriage) {
      this.engine.scene.remove(this.carriage)
      this.carriage.geometry?.dispose()
    }
    if (this.cable) {
      this.engine.scene.remove(this.cable)
      this.cable.geometry?.dispose()
    }
    if (this.gripper) {
      this.engine.scene.remove(this.gripper)
      this.gripper.geometry?.dispose()
    }
    if (this.fingers) {
      for (const fingerData of this.fingers) {
        this.engine.scene.remove(fingerData.pivot)
        fingerData.finger.geometry?.dispose()
      }
    }
  }
}
