import * as THREE from 'three'

const VS = 'varying vec2 vUv; void main(){ vUv = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }'
const pass = (fs: string, u: Record<string, THREE.IUniform>) =>
  new THREE.ShaderMaterial({ uniforms: u, vertexShader: VS, fragmentShader: 'varying vec2 vUv;' + fs, depthTest: false, depthWrite: false })

/** Scene in HDR, a small glow pyramid (quarter size and below), then one grading pass. */
export class Post {
  scene: THREE.WebGLRenderTarget
  private mips: THREE.WebGLRenderTarget[] = []
  private quad = new THREE.Mesh(new THREE.BufferGeometry())
  private cam = new THREE.Camera()
  private down = pass(`uniform sampler2D t; uniform vec2 px; uniform float cut;
void main(){ vec3 c = vec3(0.);
  for (int i = 0; i < 4; i++) { vec2 o = vec2(i < 2 ? -1. : 1., i == 0 || i == 2 ? -1. : 1.); vec3 s = min(texture2D(t, vUv + o * px).rgb, vec3(12.));
    float l = max(s.r, max(s.g, s.b)); c += s * (cut > 0. ? smoothstep(cut, cut * 2.2, l) : 1.); }
  gl_FragColor = vec4(c * .25, 1.); }`, { t: { value: null }, px: { value: new THREE.Vector2() }, cut: { value: 0 } })
  private up = pass(`uniform sampler2D t; uniform vec2 px;
void main(){ vec3 c = texture2D(t, vUv).rgb * 4.;
  c += texture2D(t, vUv + vec2(px.x, 0.) * 1.5).rgb + texture2D(t, vUv - vec2(px.x, 0.) * 1.5).rgb + texture2D(t, vUv + vec2(0., px.y) * 1.5).rgb + texture2D(t, vUv - vec2(0., px.y) * 1.5).rgb;
  gl_FragColor = vec4(c * .125, 1.); }`, { t: { value: null }, px: { value: new THREE.Vector2() } })
  final = pass(`uniform sampler2D t; uniform sampler2D b; uniform float glow; uniform float uDay; uniform float dim;
void main(){ vec3 c = texture2D(t, vUv).rgb + texture2D(b, vUv).rgb * glow * mix(1., .35, uDay);
  vec2 v = vUv - .5; c *= 1. - dot(v, v) * mix(.85, .22, uDay); c *= dim;
  gl_FragColor = vec4(c, 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  gl_FragColor.rgb += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5) - .5) / 200.; }`,
    { t: { value: null }, b: { value: null }, glow: { value: 1 }, uDay: { value: 0 }, dim: { value: 1 } })

  constructor(samples: number) {
    this.scene = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples })
    for (let i = 0; i < 4; i++) this.mips.push(new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false }))
    this.up.blending = THREE.AdditiveBlending
    this.up.transparent = true
    this.quad.geometry.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3))
    this.quad.frustumCulled = false
  }
  size(w: number, h: number) {
    this.scene.setSize(w, h)
    this.mips.forEach((m, i) => m.setSize(Math.max(2, w >> (i + 2)), Math.max(2, h >> (i + 2))))
  }
  private draw(r: THREE.WebGLRenderer, m: THREE.ShaderMaterial, to: THREE.WebGLRenderTarget | null) {
    this.quad.material = m
    r.setRenderTarget(to)
    r.render(this.quad, this.cam)
  }
  /** Compiles the passes without blocking the page. */
  async prepare(r: THREE.WebGLRenderer) {
    for (const [m, to] of [[this.down, this.mips[0]], [this.up, this.mips[0]], [this.final, null]] as const) {
      this.quad.material = m
      r.setRenderTarget(to)
      const done = r.compileAsync(this.quad, this.cam)
      r.setRenderTarget(null)
      await done.catch(() => null)
    }
  }
  render(r: THREE.WebGLRenderer, scene: THREE.Scene, cam: THREE.Camera, bloom: boolean) {
    r.setRenderTarget(this.scene)
    r.render(scene, cam)
    // The quad must not clear or redraw shadows.
    const auto = r.shadowMap.autoUpdate, clear = r.autoClear
    r.shadowMap.autoUpdate = false
    r.autoClear = false
    if (bloom) {
      let src = this.scene
      this.mips.forEach((m, i) => {
        this.down.uniforms.t.value = src.texture
        this.down.uniforms.px.value.set(1 / src.width, 1 / src.height)
        this.down.uniforms.cut.value = i ? 0 : 0.85
        this.draw(r, this.down, m)
        src = m
      })
      for (let i = this.mips.length - 1; i > 0; i--) {
        this.up.uniforms.t.value = this.mips[i].texture
        this.up.uniforms.px.value.set(1 / this.mips[i].width, 1 / this.mips[i].height)
        this.draw(r, this.up, this.mips[i - 1])
      }
    }
    this.final.uniforms.t.value = this.scene.texture
    this.final.uniforms.b.value = this.mips[0].texture
    this.final.uniforms.glow.value = bloom ? 0.42 : 0
    this.draw(r, this.final, null)
    r.shadowMap.autoUpdate = auto
    r.autoClear = clear
  }
  dispose() { this.scene.dispose(); this.mips.forEach((m) => m.dispose()) }
}
