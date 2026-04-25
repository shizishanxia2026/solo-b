import * as THREE from 'three'
import * as CANNON from 'cannon-es'

export const DollTypes = {
  BEAR: 'bear',
  RABBIT: 'rabbit',
  CAT: 'cat',
  DOG: 'dog',
  PENGUIN: 'penguin'
}

export class Doll {
  constructor(engine, type, position, value = 100) {
    this.engine = engine
    this.type = type
    this.initialPosition = { ...position }
    this.position = { ...position }
    this.value = value
    this.radius = 0.4
    
    this.mesh = null
    this.body = null
    this.isActive = true
    this.isGrabbed = false
    this.isWon = false
    
    this.oscillationAngle = 0
    this.oscillationSpeed = 2 + Math.random() * 2
    this.oscillationAmplitude = 0.1 + Math.random() * 0.1
    
    this.onGrabbed = null
    this.onReleased = null
    
    this.init()
  }

  init() {
    this.createMesh()
    this.createPhysicsBody()
  }

  createMesh() {
    const group = new THREE.Group()
    
    const bodyMaterial = this.getBodyMaterial()
    const faceMaterial = this.getFaceMaterial()
    
    const bodyGeometry = new THREE.SphereGeometry(this.radius, 16, 16)
    const body = new THREE.Mesh(bodyGeometry, bodyMaterial)
    body.castShadow = true
    body.receiveShadow = true
    group.add(body)
    
    this.addFaceFeatures(group, faceMaterial)
    this.addTypeSpecificFeatures(group, bodyMaterial, faceMaterial)
    
    this.mesh = group
    this.mesh.position.set(this.position.x, this.position.y, this.position.z)
    this.engine.scene.add(this.mesh)
  }

  getBodyMaterial() {
    const colors = {
      [DollTypes.BEAR]: 0x8B4513,
      [DollTypes.RABBIT]: 0xFFB6C1,
      [DollTypes.CAT]: 0xFFA500,
      [DollTypes.DOG]: 0xD2691E,
      [DollTypes.PENGUIN]: 0x1a1a2e
    }
    
    return new THREE.MeshStandardMaterial({
      color: colors[this.type] || 0x888888,
      roughness: 0.7,
      metalness: 0.1
    })
  }

  getFaceMaterial() {
    return new THREE.MeshStandardMaterial({
      color: 0x000000,
      roughness: 0.5
    })
  }

  addFaceFeatures(group, faceMaterial) {
    const eyeGeometry = new THREE.SphereGeometry(0.05, 8, 8)
    const eyeOffsetX = 0.12
    const eyeOffsetY = 0.1
    const eyeOffsetZ = this.radius * 0.8
    
    const leftEye = new THREE.Mesh(eyeGeometry, faceMaterial)
    leftEye.position.set(-eyeOffsetX, eyeOffsetY, eyeOffsetZ)
    group.add(leftEye)
    
    const rightEye = new THREE.Mesh(eyeGeometry, faceMaterial)
    rightEye.position.set(eyeOffsetX, eyeOffsetY, eyeOffsetZ)
    group.add(rightEye)
    
    const noseGeometry = new THREE.SphereGeometry(0.04, 8, 8)
    const noseMaterial = new THREE.MeshStandardMaterial({ color: 0x333333 })
    const nose = new THREE.Mesh(noseGeometry, noseMaterial)
    nose.position.set(0, -0.02, this.radius * 0.85)
    group.add(nose)
  }

  addTypeSpecificFeatures(group, bodyMaterial, faceMaterial) {
    switch (this.type) {
      case DollTypes.BEAR:
        this.addEars(group, bodyMaterial, 0.2)
        break
      case DollTypes.RABBIT:
        this.addRabbitEars(group, bodyMaterial)
        break
      case DollTypes.CAT:
        this.addCatEars(group, bodyMaterial)
        break
      case DollTypes.DOG:
        this.addFloppyEars(group, bodyMaterial)
        break
      case DollTypes.PENGUIN:
        this.addPenguinFeatures(group)
        break
    }
  }

  addEars(group, material, size = 0.15) {
    const earGeometry = new THREE.SphereGeometry(size, 12, 12)
    
    const leftEar = new THREE.Mesh(earGeometry, material)
    leftEar.position.set(-this.radius * 0.7, this.radius * 0.7, 0)
    group.add(leftEar)
    
    const rightEar = new THREE.Mesh(earGeometry, material)
    rightEar.position.set(this.radius * 0.7, this.radius * 0.7, 0)
    group.add(rightEar)
  }

  addRabbitEars(group, material) {
    const earGeometry = new THREE.CapsuleGeometry(0.08, 0.4, 8, 16)
    
    const leftEar = new THREE.Mesh(earGeometry, material)
    leftEar.position.set(-0.15, 0.5, 0)
    leftEar.rotation.z = 0.2
    group.add(leftEar)
    
    const rightEar = new THREE.Mesh(earGeometry, material)
    rightEar.position.set(0.15, 0.5, 0)
    rightEar.rotation.z = -0.2
    group.add(rightEar)
  }

  addCatEars(group, material) {
    const earShape = new THREE.Shape()
    earShape.moveTo(0, 0)
    earShape.lineTo(0.1, 0)
    earShape.lineTo(0.05, 0.2)
    earShape.lineTo(0, 0)
    
    const extrudeSettings = { depth: 0.1, bevelEnabled: false }
    const earGeometry = new THREE.ExtrudeGeometry(earShape, extrudeSettings)
    
    const leftEar = new THREE.Mesh(earGeometry, material)
    leftEar.position.set(-0.15, 0.25, -0.05)
    leftEar.rotation.y = Math.PI / 4
    group.add(leftEar)
    
    const rightEar = new THREE.Mesh(earGeometry, material)
    rightEar.position.set(0.05, 0.25, -0.05)
    rightEar.rotation.y = -Math.PI / 4
    group.add(rightEar)
  }

  addFloppyEars(group, material) {
    const earGeometry = new THREE.SphereGeometry(0.12, 12, 12)
    earGeometry.scale(1, 1.5, 0.8)
    
    const leftEar = new THREE.Mesh(earGeometry, material)
    leftEar.position.set(-this.radius * 0.8, 0.1, 0.1)
    leftEar.rotation.z = 0.5
    group.add(leftEar)
    
    const rightEar = new THREE.Mesh(earGeometry, material)
    rightEar.position.set(this.radius * 0.8, 0.1, 0.1)
    rightEar.rotation.z = -0.5
    group.add(rightEar)
  }

  addPenguinFeatures(group) {
    const bellyGeometry = new THREE.SphereGeometry(this.radius * 0.7, 16, 16)
    const bellyMaterial = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.7
    })
    const belly = new THREE.Mesh(bellyGeometry, bellyMaterial)
    belly.position.z = 0.1
    group.add(belly)
    
    const beakGeometry = new THREE.ConeGeometry(0.06, 0.15, 8)
    const beakMaterial = new THREE.MeshStandardMaterial({
      color: 0xffa500,
      roughness: 0.5
    })
    const beak = new THREE.Mesh(beakGeometry, beakMaterial)
    beak.position.set(0, -0.05, this.radius * 0.8)
    beak.rotation.x = -Math.PI / 2
    group.add(beak)
  }

  createPhysicsBody() {
    this.body = new CANNON.Body({
      mass: 1,
      shape: new CANNON.Sphere(this.radius * 0.8),
      position: new CANNON.Vec3(
        this.position.x,
        this.position.y,
        this.position.z
      ),
      linearDamping: 0.3,
      angularDamping: 0.3
    })
    
    this.engine.world.addBody(this.body)
    this.engine.physicsObjects.push({ mesh: this.mesh, body: this.body })
  }

  update(delta) {
    if (!this.isActive) return
    
    if (!this.isGrabbed && this.body) {
      this.position.x = this.body.position.x
      this.position.y = this.body.position.y
      this.position.z = this.body.position.z
    }
    
    if (!this.isGrabbed && this.body && this.body.velocity.length() < 0.1) {
      this.oscillationAngle += delta * this.oscillationSpeed
      const wobble = Math.sin(this.oscillationAngle) * this.oscillationAmplitude
      
      if (this.mesh) {
        this.mesh.rotation.z = wobble
        this.mesh.rotation.x = wobble * 0.5
      }
    }
  }

  setWon() {
    this.isWon = true
    this.isActive = false
    
    if (this.body) {
      this.body.mass = 0
      this.body.updateMassProperties()
    }
  }

  reset() {
    this.position = { ...this.initialPosition }
    this.isActive = true
    this.isGrabbed = false
    this.isWon = false
    
    if (this.body) {
      this.body.position = new CANNON.Vec3(
        this.initialPosition.x,
        this.initialPosition.y,
        this.initialPosition.z
      )
      this.body.velocity.setZero()
      this.body.angularVelocity.setZero()
      this.body.mass = 1
      this.body.updateMassProperties()
    }
    
    if (this.mesh) {
      this.mesh.position.set(
        this.initialPosition.x,
        this.initialPosition.y,
        this.initialPosition.z
      )
      this.mesh.rotation.set(0, 0, 0)
      this.mesh.visible = true
    }
  }

  dispose() {
    this.isActive = false
    
    if (this.mesh) {
      this.engine.scene.remove(this.mesh)
      this.mesh.traverse((child) => {
        if (child.geometry) child.geometry.dispose()
        if (child.material) {
          if (Array.isArray(child.material)) {
            child.material.forEach(m => m.dispose())
          } else {
            child.material.dispose()
          }
        }
      })
    }
    
    if (this.body) {
      this.engine.world.removeBody(this.body)
      const index = this.engine.physicsObjects.findIndex(
        obj => obj.mesh === this.mesh && obj.body === this.body
      )
      if (index > -1) {
        this.engine.physicsObjects.splice(index, 1)
      }
    }
  }
}
