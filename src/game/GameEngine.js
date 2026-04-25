import * as THREE from 'three'
import * as CANNON from 'cannon-es'

export class GameEngine {
  constructor(container) {
    this.container = container
    this.clock = new THREE.Clock()
    this.scene = null
    this.camera = null
    this.renderer = null
    this.world = null
    this.physicsObjects = []
    this.animationCallbacks = []
    this.isRunning = false
  }

  init() {
    this.initThree()
    this.initCannon()
    this.setupLights()
    this.setupEnvironment()
    this.start()
  }

  initThree() {
    this.scene = new THREE.Scene()
    this.scene.background = new THREE.Color(0x1a1a2e)

    const aspect = this.container.clientWidth / this.container.clientHeight
    this.camera = new THREE.PerspectiveCamera(50, aspect, 0.1, 1000)
    this.camera.position.set(0, 8, 15)
    this.camera.lookAt(0, 2, 0)

    this.renderer = new THREE.WebGLRenderer({ antialias: true })
    this.renderer.setSize(this.container.clientWidth, this.container.clientHeight)
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    this.renderer.shadowMap.enabled = true
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap
    this.container.appendChild(this.renderer.domElement)

    window.addEventListener('resize', () => this.onWindowResize())
  }

  initCannon() {
    this.world = new CANNON.World()
    this.world.gravity.set(0, -9.82, 0)
    this.world.broadphase = new CANNON.NaiveBroadphase()
    this.world.solver.iterations = 10
    this.world.defaultContactMaterial.contactEquationStiffness = 1e6
    this.world.defaultContactMaterial.contactEquationRelaxation = 3
  }

  setupLights() {
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.6)
    this.scene.add(ambientLight)

    const mainLight = new THREE.DirectionalLight(0xffffff, 0.8)
    mainLight.position.set(5, 10, 5)
    mainLight.castShadow = true
    mainLight.shadow.mapSize.width = 2048
    mainLight.shadow.mapSize.height = 2048
    mainLight.shadow.camera.near = 0.5
    mainLight.shadow.camera.far = 50
    mainLight.shadow.camera.left = -10
    mainLight.shadow.camera.right = 10
    mainLight.shadow.camera.top = 10
    mainLight.shadow.camera.bottom = -10
    this.scene.add(mainLight)

    const fillLight = new THREE.DirectionalLight(0x8888ff, 0.3)
    fillLight.position.set(-5, 5, -5)
    this.scene.add(fillLight)

    const machineLight = new THREE.PointLight(0xffcc88, 0.5, 15)
    machineLight.position.set(0, 8, 0)
    this.scene.add(machineLight)
  }

  setupEnvironment() {
    const floorGeometry = new THREE.PlaneGeometry(30, 30)
    const floorMaterial = new THREE.MeshStandardMaterial({ 
      color: 0x2a2a3a,
      roughness: 0.8,
      metalness: 0.2
    })
    const floor = new THREE.Mesh(floorGeometry, floorMaterial)
    floor.rotation.x = -Math.PI / 2
    floor.position.y = -0.5
    floor.receiveShadow = true
    this.scene.add(floor)

    const floorBody = new CANNON.Body({
      mass: 0,
      shape: new CANNON.Plane(),
      position: new CANNON.Vec3(0, -0.5, 0)
    })
    floorBody.quaternion.setFromEulerAngles(-Math.PI / 2, 0, 0)
    this.world.addBody(floorBody)
  }

  addPhysicsObject(mesh, body) {
    this.physicsObjects.push({ mesh, body })
    if (body) this.world.addBody(body)
    if (mesh) this.scene.add(mesh)
    return { mesh, body }
  }

  removePhysicsObject(mesh, body) {
    const index = this.physicsObjects.findIndex(
      obj => obj.mesh === mesh && obj.body === body
    )
    if (index > -1) {
      this.physicsObjects.splice(index, 1)
    }
    if (body) this.world.removeBody(body)
    if (mesh) this.scene.remove(mesh)
  }

  addAnimationCallback(callback) {
    this.animationCallbacks.push(callback)
  }

  removeAnimationCallback(callback) {
    const index = this.animationCallbacks.indexOf(callback)
    if (index > -1) {
      this.animationCallbacks.splice(index, 1)
    }
  }

  start() {
    this.isRunning = true
    this.animate()
  }

  stop() {
    this.isRunning = false
  }

  animate() {
    if (!this.isRunning) return

    requestAnimationFrame(() => this.animate())

    const delta = Math.min(this.clock.getDelta(), 0.1)

    this.world.step(1 / 60, delta, 3)

    for (const { mesh, body } of this.physicsObjects) {
      if (body && mesh) {
        mesh.position.copy(body.position)
        mesh.quaternion.copy(body.quaternion)
      }
    }

    for (const callback of this.animationCallbacks) {
      callback(delta)
    }

    this.renderer.render(this.scene, this.camera)
  }

  onWindowResize() {
    const width = this.container.clientWidth
    const height = this.container.clientHeight
    this.camera.aspect = width / height
    this.camera.updateProjectionMatrix()
    this.renderer.setSize(width, height)
  }

  dispose() {
    this.stop()
    while (this.physicsObjects.length > 0) {
      const { mesh, body } = this.physicsObjects.pop()
      if (mesh) {
        if (mesh.geometry) mesh.geometry.dispose()
        if (mesh.material) {
          if (Array.isArray(mesh.material)) {
            mesh.material.forEach(m => m.dispose())
          } else {
            mesh.material.dispose()
          }
        }
      }
      if (body) this.world.removeBody(body)
    }
    if (this.renderer) {
      this.renderer.dispose()
      if (this.renderer.domElement && this.container) {
        this.container.removeChild(this.renderer.domElement)
      }
    }
  }
}
