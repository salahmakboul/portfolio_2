import * as THREE from 'three'
import { get, rootOf } from '@/lib/bus'
import type { Lang } from '@/lib/data'
import { toward } from './kit'

/**
 * A figure supplied as a file on this computer (public/local/ruler.glb, never in git).
 * When it is there it stands in for the Regent. The file is shown as it is; only its pose moves a little.
 */
export async function guest(renderer: THREE.WebGLRenderer, lang: Lang) {
  const [{ GLTFLoader }, { RoomEnvironment }, { clone }] = await Promise.all([
    import('three/examples/jsm/loaders/GLTFLoader.js'), import('three/examples/jsm/environments/RoomEnvironment.js'), import('three/examples/jsm/utils/SkeletonUtils.js'),
  ])
  const gltf = await new GLTFLoader().loadAsync(`${rootOf('world', lang)}local/ruler.glb`)
  const pm = new THREE.PMREMGenerator(renderer), env = pm.fromScene(new RoomEnvironment(), 0.03).texture
  pm.dispose()
  const mats = new Set<THREE.MeshStandardMaterial>()
  gltf.scene.traverse((o) => {
    const m = o as THREE.Mesh
    if (!m.isMesh) return
    m.castShadow = m.receiveShadow = true
    m.frustumCulled = false
    for (const x of [m.material].flat() as THREE.MeshStandardMaterial[]) {
      x.envMap = env
      // The varnish layer turns every thread into a spark at this distance. Colours and textures stay untouched.
      const p = x as THREE.MeshPhysicalMaterial
      if (p.clearcoat) p.clearcoat = 0
      x.normalScale?.multiplyScalar(0.6)
      x.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = max(roughnessFactor, .42);').replace('#include <opaque_fragment>', 'outgoingLight = min(outgoingLight, vec3(1.15));\n#include <opaque_fragment>') }
      for (const t of [x.map, x.normalMap, x.roughnessMap, x.metalnessMap]) if (t) t.anisotropy = 8
      mats.add(x)
    }
  })

  /** One standing copy, 1.85 high, feet on zero, facing +z. */
  const stand = (scene: THREE.Object3D) => {
    const root = new THREE.Group(), v = new THREE.Vector3(), box = new THREE.Box3()
    root.add(scene)
    root.updateMatrixWorld(true)
    scene.traverse((o) => {
      const m = o as THREE.SkinnedMesh
      if (!m.isSkinnedMesh) return
      const n = m.geometry.getAttribute('position').count
      for (let i = 0; i < n; i += 7) box.expandByPoint(m.getVertexPosition(i, v).applyMatrix4(m.matrixWorld))
    })
    const size = box.getSize(new THREE.Vector3()), mid = box.getCenter(new THREE.Vector3()), k = 1.85 / size.y
    scene.scale.multiplyScalar(k)
    scene.position.sub(mid.multiplyScalar(k)).y += 0.925
    root.updateMatrixWorld(true)
    const bone = (re: RegExp) => { let b: THREE.Object3D | null = null; scene.traverse((o) => { if (!b && re.test(o.name)) b = o }); return b as THREE.Object3D | null }
    const part = (re: RegExp) => {
      const b = bone(re)
      if (!b) return () => undefined
      const rest = b.quaternion.clone(), to = b.parent!.getWorldQuaternion(new THREE.Quaternion()).invert(), q = new THREE.Quaternion(), e = new THREE.Euler()
      // turn around the axes of the room, whatever way the bone itself points
      return (x: number, y: number, z = 0) => { q.setFromEuler(e.set(x, y, z)); b.quaternion.copy(to).multiply(q).multiply(to.clone().invert()).multiply(rest) }
    }
    const head = part(/Head_/), neck = part(/Neck_/), chest = part(/Spine1_/)
    let yaw = 0, pitch = 0
    return {
      root,
      /** breathing, and a head that follows the pointer */
      update(t: number, dt: number, mx: number, my: number) {
        yaw = toward(yaw, THREE.MathUtils.clamp(mx * 0.7, -0.6, 0.6), 2.2, dt)
        pitch = toward(pitch, THREE.MathUtils.clamp(-my * 0.25, -0.2, 0.2), 2.2, dt)
        const breath = Math.sin(t * 1.25)
        chest(breath * 0.014, Math.sin(t * 0.4) * 0.02)
        neck(pitch * 0.4, yaw * 0.4)
        head(pitch * 0.6 - breath * 0.008, yaw * 0.6)
        for (const m of mats) m.envMapIntensity = get().theme === 'day' ? 0.75 : 0.5
      },
    }
  }
  const second = clone(gltf.scene)
  return { gate: stand(gltf.scene), last: stand(second) }
}
