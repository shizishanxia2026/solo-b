import * as THREE from 'three'
import * as CANNON from 'cannon-es'

export class ClawMachine {
  constructor(engine, position = { x: 0, y: 0, z: 0 }) {
    this.engine = engine
    this.position = position
    this.size = { width: 8, height: 10, depth: 8 }
    
    this.claw = null
    this.dolls = []
    this.glassMaterial = null
    
    this.body = null
    this.base = null
    this.top = null
    
    this.init()
  }

  init() {
    this.createMaterials()
    this.createBase()
    this.createWalls()
    this.createTop()
    this.createPrizeShoot()
  }

  createMaterials() {
    this.glassMaterial = new THREE.MeshPhysicalMaterial({
      color: 0x88ccff,
      transparent: true,
      opacity: 0.15,
      roughness: 0.1,
      metalness: 0.1,
      transmission: 0.9,
      thickness: 0.3,
      clearcoat: 1,
      clearcoatRoughness: 0
    })

    this.frameMaterial = new THREE.MeshStandardMaterial({
      color: 0x3333aa,
      roughness: 0.3,
      metalness: 0.7
    })

    this.baseMaterial = new THREE.MeshStandardMaterial({
      color: 0x222266,
      roughness: 0.4,
      metalness: 0.5
    })
  }

  createBase() {
    const baseGeometry = new THREE.BoxGeometry(
      this.size.width, 
      1.5, 
      this.size.depth
    )
    const base = new THREE.Mesh(baseGeometry, this.baseMaterial)
    base.position.set(
      this.position.x,
      this.position.y + 0.75,
      this.position.z
    )
    base.castShadow = true
    base.receiveShadow = true
    this.engine.scene.add(base)

    const baseBody = new CANNON.Body({
      mass: 0,
      shape: new CANNON.Box(new CANNON.Vec3(
        this.size.width / 2,
        0.75,
        this.size.depth / 2
      )),
      position: new CANNON.Vec3(
        this.position.x,
        this.position.y + 0.75,
        this.position.z
      )
    })
    this.engine.world.addBody(baseBody)

    this.base = { mesh: base, body: baseBody }
  }

  createWalls() {
    const wallHeight = this.size.height - 2.5
    const wallThickness = 0.2
    const frameThickness = 0.3

    const framePositions = [
      { x: -this.size.width/2 + frameThickness/2, z: -this.size.depth/2 + frameThickness/2 },
      { x: this.size.width/2 - frameThickness/2, z: -this.size.depth/2 + frameThickness/2 },
      { x: -this.size.width/2 + frameThickness/2, z: this.size.depth/2 - frameThickness/2 },
      { x: this.size.width/2 - frameThickness/2, z: this.size.depth/2 - frameThickness/2 }
    ]

    for (const pos of framePositions) {
      const frameGeometry = new THREE.BoxGeometry(
        frameThickness,
        wallHeight,
        frameThickness
      )
      const frame = new THREE.Mesh(frameGeometry, this.frameMaterial)
      frame.position.set(
        this.position.x + pos.x,
        this.position.y + 1.5 + wallHeight/2,
        this.position.z + pos.z
      )
      frame.castShadow = true
      this.engine.scene.add(frame)
    }

    const glassConfigs = [
      { w: this.size.width - frameThickness*2, d: wallThickness, x: 0, z: -this.size.depth/2 + wallThickness/2 },
      { w: this.size.width - frameThickness*2, d: wallThickness, x: 0, z: this.size.depth/2 - wallThickness/2 },
      { w: wallThickness, d: this.size.depth - frameThickness*2, x: -this.size.width/2 + wallThickness/2, z: 0 },
      { w: wallThickness, d: this.size.depth - frameThickness*2, x: this.size.width/2 - wallThickness/2, z: 0 }
    ]

    for (const config of glassConfigs) {
      const glassGeometry = new THREE.BoxGeometry(config.w, wallHeight, config.d)
      const glass = new THREE.Mesh(glassGeometry, this.glassMaterial)
      glass.position.set(
        this.position.x + config.x,
        this.position.y + 1.5 + wallHeight/2,
        this.position.z + config.z
      )
      this.engine.scene.add(glass)
    }

    this.createInnerWalls()
  }

  createInnerWalls() {
    const wallHeight = 2
    const wallThickness = 0.3
    const innerWidth = this.size.width - 1
    const innerDepth = this.size.depth - 1

    const wallConfigs = [
      { w: innerWidth, d: wallThickness, x: 0, z: -innerDepth/2 + wallThickness/2 },
      { w: innerWidth, d: wallThickness, x: 0, z: innerDepth/2 - wallThickness/2 },
      { w: wallThickness, d: innerDepth, x: -innerWidth/2 + wallThickness/2, z: 0 },
      { w: wallThickness, d: innerDepth, x: innerWidth/2 - wallThickness/2, z: 0 }
    ]

    for (const config of wallConfigs) {
      const wallGeometry = new THREE.BoxGeometry(config.w, wallHeight, config.d)
      const wallMaterial = new THREE.MeshStandardMaterial({
        color: 0x4444aa,
        roughness: 0.5
      })
      const wall = new THREE.Mesh(wallGeometry, wallMaterial)
      wall.position.set(
        this.position.x + config.x,
        this.position.y + 1.5 + wallHeight/2,
        this.position.z + config.z
      )
      wall.receiveShadow = true
      this.engine.scene.add(wall)

      const wallBody = new CANNON.Body({
        mass: 0,
        shape: new CANNON.Box(new CANNON.Vec3(
          config.w / 2,
          wallHeight / 2,
          config.d / 2
        )),
        position: new CANNON.Vec3(
          this.position.x + config.x,
          this.position.y + 1.5 + wallHeight/2,
          this.position.z + config.z
        )
      })
      this.engine.world.addBody(wallBody)
    }
  }

  createTop() {
    const topGeometry = new THREE.BoxGeometry(
      this.size.width,
      0.5,
      this.size.depth
    )
    const top = new THREE.Mesh(topGeometry, this.frameMaterial)
    top.position.set(
      this.position.x,
      this.position.y + this.size.height - 0.25,
      this.position.z
    )
    top.castShadow = true
    this.engine.scene.add(top)

    const signGeometry = new THREE.BoxGeometry(6, 1.5, 0.3)
    const signMaterial = new THREE.MeshStandardMaterial({
      color: 0xff6600,
      emissive: 0xff3300,
      emissiveIntensity: 0.3
    })
    const sign = new THREE.Mesh(signGeometry, signMaterial)
    sign.position.set(
      this.position.x,
      this.position.y + this.size.height + 0.5,
      this.position.z - this.size.depth/2 - 0.15
    )
    this.engine.scene.add(sign)
  }

  createPrizeShoot() {
    const shootWidth = 2
    const shootHeight = 1.5
    const shootDepth = 2.5

    const shootGeometry = new THREE.BoxGeometry(shootWidth, shootHeight, shootDepth)
    const shootMaterial = new THREE.MeshStandardMaterial({
      color: 0x111144,
      roughness: 0.6
    })
    const shoot = new THREE.Mesh(shootGeometry, shootMaterial)
    shoot.position.set(
      this.position.x - this.size.width/2 + shootWidth/2 + 0.5,
      this.position.y + 0.75,
      this.position.z + this.size.depth/2 - shootDepth/2
    )
    this.engine.scene.add(shoot)

    const shootOpeningGeometry = new THREE.BoxGeometry(shootWidth - 0.3, shootHeight - 0.3, 0.1)
    const shootOpening = new THREE.Mesh(shootOpeningGeometry, this.glassMaterial)
    shootOpening.position.set(
      shoot.position.x,
      shoot.position.y,
      shoot.position.z + shootDepth/2 + 0.05
    )
    this.engine.scene.add(shootOpening)

    this.prizeShootPosition = {
      x: shoot.position.x,
      y: shoot.position.y,
      z: shoot.position.z
    }
  }

  getPlayAreaBounds() {
    return {
      minX: this.position.x - this.size.width/2 + 0.8,
      maxX: this.position.x + this.size.width/2 - 0.8,
      minY: this.position.y + 1.5,
      maxY: this.position.y + this.size.height - 1.5,
      minZ: this.position.z - this.size.depth/2 + 0.8,
      maxZ: this.position.z + this.size.depth/2 - 0.8
    }
  }

  getGroundPosition() {
    return this.position.y + 1.5
  }
}
