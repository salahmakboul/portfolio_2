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
  /** Contact shade: corners, joints and folds go darker where little light can reach. Also a light sharpening. */
  final = pass(`uniform sampler2D t; uniform sampler2D b; uniform sampler2D z; uniform float glow; uniform float uDay; uniform float dim; uniform float ao; uniform vec2 px; uniform vec2 lens;
float far(vec2 p){ float d = textureLod(z, p, 0.).r; return .5 * 700. / (700. - d * 699.5); }
float shade(){
  float c = far(vUv); if (c > 260.) return 1.;
  float l = far(vUv - vec2(px.x, 0.)), r = far(vUv + vec2(px.x, 0.)), d = far(vUv - vec2(0., px.y)), u = far(vUv + vec2(0., px.y));
  vec2 g = vec2(abs(r - c) < abs(c - l) ? r - c : c - l, abs(u - c) < abs(c - d) ? u - c : c - d) / px;
  float R = clamp(c * .035, .35, 1.9), a = fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(.0671, .00584)))) * 6.283, o = 0.;
  for (int i = 0; i < 10; i++) { float k = (float(i) + .5) / 10.; float w = a + float(i) * 2.4;
    vec2 q = vec2(cos(w), sin(w)) * sqrt(k) * R / (c * lens); float e = c + dot(g, q) - far(vUv + q);
    o += smoothstep(R * .06, R * .5, e) * (1. - smoothstep(R, R * 3., e)); }
  return 1. - o * .1 * .8 * (1. - smoothstep(90., 200., c)); }
void main(){ vec3 c = texture2D(t, vUv).rgb;
  if (ao > 0.) {
    vec3 m = (texture2D(t, vUv + vec2(px.x, 0.)).rgb + texture2D(t, vUv - vec2(px.x, 0.)).rgb + texture2D(t, vUv + vec2(0., px.y)).rgb + texture2D(t, vUv - vec2(0., px.y)).rgb) * .25;
    c = max(c + clamp(c - m, -.12, .12) * .45, 0.);
    // light sources keep their light
    c *= mix(shade(), 1., smoothstep(.7, 1.6, max(c.r, max(c.g, c.b)) - uDay * .5));
  }
  c += texture2D(b, vUv).rgb * glow * mix(1., .35, uDay);
  vec2 v = vUv - .5; c *= 1. - dot(v, v) * mix(.85, .22, uDay); c *= dim;
  gl_FragColor = vec4(c, 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  gl_FragColor.rgb += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5) - .5) / 200.; }`,
    { t: { value: null }, b: { value: null }, glow: { value: 1 }, uDay: { value: 0 }, dim: { value: 1 }, z: { value: null }, ao: { value: 0 }, px: { value: new THREE.Vector2() }, lens: { value: new THREE.Vector2(1, 1) } })

  constructor(samples: number) {
    this.scene = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples, depthTexture: new THREE.DepthTexture(4, 4, THREE.UnsignedIntType) })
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
  render(r: THREE.WebGLRenderer, scene: THREE.Scene, cam: THREE.PerspectiveCamera, bloom: boolean, contact = false) {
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
    this.final.uniforms.z.value = this.scene.depthTexture
    this.final.uniforms.ao.value = contact ? 1 : 0
    this.final.uniforms.px.value.set(1 / this.scene.width, 1 / this.scene.height)
    const half = Math.tan((cam.fov * Math.PI) / 360) * 2
    this.final.uniforms.lens.value.set(half * cam.aspect, half)
    this.final.uniforms.glow.value = bloom ? 0.42 : 0
    this.draw(r, this.final, null)
    r.shadowMap.autoUpdate = auto
    r.autoClear = clear
  }
  dispose() { this.scene.dispose(); this.mips.forEach((m) => m.dispose()) }
}
