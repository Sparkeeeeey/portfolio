import {
  AmbientLight, BufferAttribute, BufferGeometry, DirectionalLight, DoubleSide, EdgesGeometry, Group, HemisphereLight, LineBasicMaterial,
  LineSegments, MathUtils, Mesh, MeshStandardMaterial, PerspectiveCamera, Raycaster, Scene, SRGBColorSpace, Vector2, Vector3, WebGLRenderer,
} from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import type { Actuator } from '../actuators'
import { roleOf, roles } from '../actuators'
import { asset } from '../asset'

type RawPart = { n: string; id: string; g: number; o: number[]; s: number[] }
type Raw = { parts: RawPart[]; geo: { v: number[]; i: number[] }[] }

/** A part and how it moves. CAD axes: x runs along the actuator, y is sideways, z is up. */
type Part = {
  name: string
  slot: number
  mesh: Mesh
  spin: Group // turns about the main axis (or the drum axis)
  own?: Group // extra turn about the part's own center (planet gears, cycloid discs)
  kind: 'fixed' | 'input' | 'output' | 'planet' | 'disc' | 'rope'
  phase: number
}

const TAU = Math.PI * 2
const smooth = (t: number) => t * t * t * (t * (t * 6 - 15) + 10)
const clamp01 = (t: number) => Math.min(1, Math.max(0, t))
const colorOf = (id: string) => roles.find((r) => r.id === id)?.color ?? '#5c5f64'

async function load(id: string): Promise<Raw> {
  const r = await fetch(asset(`models/${id}.bin`))
  if (!r.ok || !r.body) throw new Error('model not found')
  return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).json()
}

/** Rope lying in the drum's spiral groove, from the anchor hole (turns with the drum) to where it leaves for the shaft (fixed). */
class DrumRope {
  geo = new BufferGeometry()
  static N = 72
  static M = 8
  private a: { hole: number; exit: number; xExit: number }
  constructor(a: { hole: number; exit: number; xExit: number }) {
    this.a = a
    const { N, M } = DrumRope
    this.geo.setAttribute('position', new BufferAttribute(new Float32Array((N + 1) * M * 3), 3))
    this.geo.setAttribute('normal', new BufferAttribute(new Float32Array((N + 1) * M * 3), 3))
    const ix: number[] = []
    for (let i = 0; i < N; i++)
      for (let j = 0; j < M; j++) {
        const p = i * M + j
        const q = i * M + ((j + 1) % M)
        ix.push(p, q, p + M, q, q + M, p + M)
      }
    this.geo.setIndex(ix)
    this.update(0)
  }
  update(drum: number) {
    const { N, M } = DrumRope
    const { hole, exit, xExit } = this.a
    const pos = this.geo.attributes.position as BufferAttribute
    const nor = this.geo.attributes.normal as BufferAttribute
    const pitch = 12 / TAU
    for (let i = 0; i <= N; i++) {
      const ang = exit + ((hole + drum - exit) * i) / N
      const x = xExit + pitch * (ang - exit - drum)
      const c = Math.cos(ang)
      const s = Math.sin(ang)
      for (let j = 0; j < M; j++) {
        const t = (j / M) * TAU
        const rr = Math.cos(t)
        const ax = Math.sin(t)
        const k = i * M + j
        pos.setXYZ(k, x + ax * 0.5, c * (52 + rr * 0.5), 60 + s * (52 + rr * 0.5))
        nor.setXYZ(k, ax, c * rr, s * rr)
      }
    }
    pos.needsUpdate = true
    nor.needsUpdate = true
  }
}

export type LabelPos = { x: number; y: number; x0: number; y0: number; up: boolean; show: number }
export type Callbacks = { onExplode: (e: number) => void; onLabels: (l: LabelPos[]) => void; onTurns: (motor: number, out: number) => void; onHover: (h: { name: string; x: number; y: number } | null) => void }

export class ActuatorScene {
  e = 0 // 0 = assembled, 1 = apart
  playing = true
  mode: 'explode' | 'work' = 'explode'
  private w = 0 // blend into the working view
  private clock = 0
  private last = 0
  private raf = 0
  private visible = true
  private run = 0
  private renderer: WebGLRenderer
  private scene = new Scene()
  private camera = new PerspectiveCamera(22, 1, 10, 6000)
  private controls: OrbitControls
  private root = new Group() // CAD axes, scaled to fit
  private slots: Group[] = []
  private slotShift: number[] = []
  private slotInfo: { c: number; top: number; bottom: number }[] = []
  private parts: Part[] = []
  private ropes: DrumRope[] = []
  private ropeShift: Group[] = []
  private ghosts: { m: MeshStandardMaterial }[] = []
  private carriers: MeshStandardMaterial[] = [] // see-through only in the working view
  private size = { rad: 45, mid: 0, zMid: 0 }
  private ends: [number, number][] = []
  private host: HTMLElement
  private a: Actuator
  private cb: Callbacks
  private ro: ResizeObserver
  private io: IntersectionObserver
  private ray = new Raycaster()
  private disposed = false
  private lastHover = 0
  private ready = false
  film = new URLSearchParams(location.search).has('film') // frames are stepped by hand

  constructor(host: HTMLElement, a: Actuator, cb: Callbacks) {
    this.host = host
    this.a = a
    this.cb = cb
    this.renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' })
    this.renderer.outputColorSpace = SRGBColorSpace
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    const cv = this.renderer.domElement
    cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;cursor:grab'
    host.appendChild(cv)
    this.scene.add(new HemisphereLight('#ffffff', '#b9b6ad', 1.5), new AmbientLight('#ffffff', 0.35))
    const key = new DirectionalLight('#ffffff', 2.4)
    key.position.set(-300, 700, 600)
    const rim = new DirectionalLight('#ffffff', 0.8)
    rim.position.set(500, 100, -500)
    this.scene.add(key, rim, this.root)
    this.controls = new OrbitControls(this.camera, cv)
    this.controls.enableZoom = false
    this.controls.enablePan = false
    this.controls.enableDamping = true
    this.controls.touches.TWO = null // two fingers do nothing (otherwise the model jumps)
    cv.style.touchAction = 'none' // a finger on the model turns it and never scrolls the page
    cv.addEventListener('touchmove', this.holdPage, { passive: false })
    cv.addEventListener('pointermove', this.hover)
    cv.addEventListener('pointerdown', this.hover)
    cv.addEventListener('pointerleave', () => cb.onHover(null))
    this.ro = new ResizeObserver(() => this.resize(true))
    this.io = new IntersectionObserver(([x]) => {
      this.visible = x.isIntersecting
      if (this.visible) this.start()
    })
  }

  async init() {
    const raw = await load(this.a.id)
    if (this.disposed) return
    this.build(raw)
    this.ready = true
    this.resize(true)
    this.ro.observe(this.host)
    this.io.observe(this.host)
    this.start()
  }

  private build(raw: Raw) {
    const cap = this.a.id === 'capstan'
    const zAxisOf = (p: RawPart) => (cap && /^Output drum|\(drum\)|tension|^6805|^Dyneema/.test(p.n) ? 60 : 0)
    // Slot for each part
    const used = new Set<RawPart>()
    const members = this.a.slots.map((s) => {
      const re = new RegExp(s.match)
      const l = raw.parts.filter((p) => {
        const c = p.o[0] + p.s[0] / 2
        return !used.has(p) && re.test(p.n) && (!s.x || (c >= s.x[0] && c <= s.x[1]))
      })
      l.forEach((p) => used.add(p))
      return l
    })
    const missing = raw.parts.filter((p) => !used.has(p))
    if (missing.length) console.warn('Parts without a slot:', missing.map((p) => p.n))

    // Lay the slots out one after another along the axis
    let x = 0
    const place = members.map((l, k) => {
      const lo = Math.min(...l.map((p) => p.o[0]))
      const hi = Math.max(...l.map((p) => p.o[0] + p.s[0]))
      x += this.a.slots[k].gap ?? 7
      const at = x
      x += hi - lo
      return { lo, hi, shift: at - lo }
    })
    const allLo = Math.min(...raw.parts.map((p) => p.o[0]))
    const allHi = Math.max(...raw.parts.map((p) => p.o[0] + p.s[0]))
    const ex0 = Math.min(...place.map((p) => p.lo + p.shift))
    const ex1 = Math.max(...place.map((p) => p.hi + p.shift))
    const zLo = Math.min(...raw.parts.map((p) => p.o[2]))
    const zHi = Math.max(...raw.parts.map((p) => p.o[2] + p.s[2]))
    const mid = (allLo + allHi) / 2
    this.size = { rad: (zHi - zLo) / 2, mid, zMid: (zLo + zHi) / 2 }
    this.ends = place.map((p) => [p.lo, p.hi])
    this.slotShift = place.map((p) => p.shift - (ex0 + ex1) / 2 + mid)
    const inner = new Group()
    inner.position.set(-mid, 0, -this.size.zMid)
    const axes = new Group()
    axes.rotation.x = -Math.PI / 2 // CAD z up -> screen up
    axes.add(inner)
    this.root.add(axes)

    // Geometry is shared between identical parts
    const cache = new Map<number, { g: BufferGeometry; l: BufferGeometry }>()
    const geoOf = (k: number) => {
      let c = cache.get(k)
      if (!c) {
        const { v, i } = raw.geo[k]
        const f = new Float32Array(v.length)
        for (let q = 0; q < v.length; q++) f[q] = v[q] / 50
        const g = new BufferGeometry()
        g.setAttribute('position', new BufferAttribute(f, 3))
        g.setIndex(i)
        c = { g: toCreasedNormals(g, 0.6), l: new EdgesGeometry(g, 32) }
        cache.set(k, c)
      }
      return c
    }
    const mats = new Map<string, MeshStandardMaterial>()
    const matOf = (role: string, ghost: boolean, carrier = false) => {
      const key = role + ghost + carrier
      let m = mats.get(key)
      if (!m) {
        const metal = role === 'bearing' || role === 'hardware'
        m = new MeshStandardMaterial({ color: colorOf(role), roughness: metal ? 0.38 : 0.62, metalness: metal ? 0.35 : 0.02, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 })
        if (ghost) {
          m.transparent = true
          m.side = DoubleSide
          this.ghosts.push({ m })
        }
        if (carrier) this.carriers.push(m)
        mats.set(key, m)
      }
      return m
    }
    const line = new LineBasicMaterial({ color: '#141414', transparent: true, opacity: 0.38 })

    members.forEach((l, k) => {
      const slot = new Group()
      inner.add(slot)
      this.slots.push(slot)
      const top = Math.max(...l.map((p) => p.o[2] + p.s[2]))
      const bottom = Math.min(...l.map((p) => p.o[2]))
      this.slotInfo.push({ c: (place[k].lo + place[k].hi) / 2, top, bottom })
      for (const p of l) {
        if (/^Dyneema rope on drum/.test(p.n)) continue // drawn live below
        const cx = p.o[0] + p.s[0] / 2
        const role = roleOf(p.n, cx)
        const { g, l: ed } = geoOf(p.g)
        const mesh = new Mesh(g, matOf(role, !!this.a.slots[k].ghost && role === 'fixed', /^Front carrier/.test(p.n)))
        mesh.name = p.n
        if (role !== 'rope') mesh.add(new LineSegments(ed, line))
        const kind = this.kindOf(p)
        const spin = new Group()
        const z = zAxisOf(p)
        spin.position.set(0, 0, z)
        let own: Group | undefined
        const cy = p.o[1] + p.s[1] / 2
        const cz = p.o[2] + p.s[2] / 2
        let phase = 0
        if (kind === 'planet' || kind === 'disc') {
          own = new Group()
          // discs sit 1.1 mm off the main axis
          const py = kind === 'disc' ? (cx < 58 ? 1.1 : -1.1) : cy
          const pz = kind === 'disc' ? 0 : cz
          own.position.set(0, py, pz)
          mesh.position.set(p.o[0], p.o[1] - py, p.o[2] - pz)
          own.add(mesh)
          spin.add(own)
          phase = Math.atan2(pz, py)
        } else {
          mesh.position.set(p.o[0], p.o[1], p.o[2] - z)
          spin.add(mesh)
        }
        slot.add(spin)
        if (kind === 'rope') this.ropeShift.push(spin)
        this.parts.push({ name: p.n, slot: k, mesh, spin, own, kind, phase })
      }
      if (cap && l.some((p) => /^Dyneema rope on drum/.test(p.n))) {
        const rad = MathUtils.degToRad
        const mk = (o: { hole: number; exit: number; xExit: number }) => {
          const r = new DrumRope(o)
          const m = new Mesh(r.geo, matOf('rope', false))
          m.name = 'Dyneema rope, 1 mm'
          m.frustumCulled = false
          slot.add(m)
          this.ropes.push(r)
        }
        mk({ hole: rad(440), exit: rad(289), xExit: 52.45 })
        mk({ hole: rad(105), exit: rad(258), xExit: 43.75 })
      }
    })
  }

  private kindOf(p: RawPart): Part['kind'] {
    const n = p.n
    if (/^Dyneema/.test(n)) return 'rope'
    if (/^Planet gear/.test(n)) return 'planet'
    if (/^Cycloid disc/.test(n)) return 'disc'
    if (/motor rotor|adapter|^Sun|\(sun|^Input|\(input|^Eccentric|^6803|^Capstan shaft|\(capstan|^Shaft washer|^Thin washer/.test(n)) return 'input'
    if (/carrier|planet|roller|^Output|\(drum\)|tension/i.test(n)) return 'output'
    if (/^623ZZ/.test(n)) return this.a.id === 'capstan' ? 'fixed' : 'output'
    return 'fixed'
  }

  /** Place every part for the current explode amount and motor angle. */
  private pose() {
    const n = this.slots.length
    const c = this.slotShift
    // Outer pieces leave first and come back last
    const far = Math.max(...c.map(Math.abs))
    let reach = 0 // how far the parts extend from the middle right now
    for (let k = 0; k < n; k++) {
      const d = (1 - Math.abs(c[k]) / far) * 0.45
      const at = c[k] * smooth(clamp01((this.e - d) / 0.55))
      this.slots[k].position.x = at
      reach = Math.max(reach, Math.abs(this.ends[k][0] + at - this.size.mid), Math.abs(this.ends[k][1] + at - this.size.mid))
    }
    const id = this.a.id
    let motor = this.run * TAU
    let out = motor / this.a.ratio
    if (id === 'cycloidal') out = -out
    if (id === 'capstan') {
      out = Math.sin(this.run * 0.42) * 1.15 // swings back and forth inside its travel
      motor = -out * 8
    }
    for (const p of this.parts) {
      if (p.kind === 'input') p.spin.rotation.x = motor
      else if (p.kind === 'output') p.spin.rotation.x = out
      else if (p.kind === 'planet') {
        p.spin.rotation.x = out
        p.own!.rotation.x = (-out * 80) / 35
      } else if (p.kind === 'disc') {
        p.own!.position.y = Math.cos(motor + p.phase) * 1.1
        p.own!.position.z = Math.sin(motor + p.phase) * 1.1
        p.own!.rotation.x = out
      }
    }
    if (id === 'capstan') {
      for (const r of this.ropes) r.update(out)
      for (const g of this.ropeShift) g.position.x = (-12 * out) / TAU
    }
    this.cb.onTurns(motor / TAU, out / TAU)
    const see = smooth(clamp01((this.e - 0.2) / 0.6))
    for (const { m } of this.ghosts) {
      m.opacity = 0.2 + 0.8 * see
      m.depthWrite = m.opacity > 0.97
    }
    for (const m of this.carriers) {
      m.opacity = 1 - 0.82 * this.w
      if (m.transparent !== this.w > 0.01) {
        m.transparent = this.w > 0.01
        m.needsUpdate = true
      }
      m.depthWrite = this.w < 0.01
    }
    const { rad } = this.size
    const w = this.host.clientWidth
    const h = this.host.clientHeight
    const tall = w < h
    const viewH = 1000
    const viewW = (viewH * w) / h
    const along = tall ? viewH : viewW
    const across = tall ? viewW : viewH
    const e = clamp01(this.e * 3)
    const cap = id === 'capstan' ? 0.12 : 0
    this.root.scale.setScalar(Math.min((along * MathUtils.lerp(0.6 - 0.1 * this.w + cap, 0.9, e)) / (reach * 2), (across * (0.62 + 0.06 * this.w + cap)) / (rad * 2)))
    this.root.rotation.z = tall ? -Math.PI / 2 : 0
  }

  private resize(reset: boolean) {
    const w = this.host.clientWidth
    const h = this.host.clientHeight
    if (!w || !h) return
    this.renderer.setSize(w, h, false)
    this.camera.aspect = w / h
    this.camera.updateProjectionMatrix()
    if (reset) this.view()
    if (this.ready) this.draw()
  }

  /** Back to the starting angle. */
  view() {
    const d = 500 / Math.tan(MathUtils.degToRad(11))
    const work = this.mode === 'work'
    const v = (work ? (this.a.id === 'capstan' ? new Vector3(0.62, 0.05, 1) : new Vector3(1, 0.32, 0.62)) : new Vector3(0.52, 0.36, 1)).normalize().multiplyScalar(d)
    this.camera.position.copy(v)
    this.controls.target.set(0, 0, 0)
    this.controls.update()
  }

  /** Older iOS versions still move the page unless the touch itself is cancelled. */
  private holdPage = (ev: TouchEvent) => {
    if (ev.cancelable) ev.preventDefault()
  }

  private hover = (ev: PointerEvent) => {
    const now = performance.now()
    if ((ev.type === 'pointermove' && now - this.lastHover < 60) || ev.buttons > 0 && ev.type === 'pointermove') return
    this.lastHover = now
    const r = this.host.getBoundingClientRect()
    const x = ev.clientX - r.left
    const y = ev.clientY - r.top
    this.ray.setFromCamera(new Vector2((x / r.width) * 2 - 1, 1 - (y / r.height) * 2), this.camera)
    this.ray.params.Line.threshold = 0
    const see = this.e > 0.6
    const hits = this.ray.intersectObjects(this.parts.filter((p) => see || !(p.mesh.material as MeshStandardMaterial).transparent).map((p) => p.mesh), false)
    this.cb.onHover(hits[0] ? { name: nice(hits[0].object.name), x, y } : null)
  }

  /** Loop: run assembled, come apart, hold, go back together. */
  private timeline(t: number) {
    const T = [2.8, 3.4, 4.2, 3] // run, apart, hold, together (seconds)
    const sum = T[0] + T[1] + T[2] + T[3]
    let q = t % sum
    if (q < T[0]) return 0
    q -= T[0]
    if (q < T[1]) return q / T[1]
    q -= T[1]
    if (q < T[2]) return 1
    return 1 - (q - T[2]) / T[3]
  }

  setMode(m: 'explode' | 'work') {
    this.mode = m
    this.playing = true
    this.run = 0
    this.clock = 0
    this.view()
    this.start()
  }

  setExplode(e: number) {
    this.playing = false
    this.e = clamp01(e)
    // so Play carries on from here instead of jumping
    this.clock = 2.8 + this.e * 3.4
    if (this.ready && !this.raf) this.start()
  }

  private start() {
    if (this.film || this.raf || !this.ready || this.disposed) return
    this.last = performance.now()
    const tick = (now: number) => {
      this.raf = 0
      if (this.disposed || !this.visible) return
      this.step(Math.min(0.1, (now - this.last) / 1000))
      this.last = now
      this.raf = requestAnimationFrame(tick)
    }
    this.raf = requestAnimationFrame(tick)
  }

  /** Move time forward and draw one frame. */
  step(dt: number) {
    if (this.playing) {
      this.clock += dt
      const e = this.mode === 'work' ? Math.max(0, this.e - dt / 1.2) : this.timeline(this.clock)
      if (e !== this.e) {
        this.e = e
        this.cb.onExplode(e)
      }
    }
    this.w = clamp01(this.w + (this.mode === 'work' && this.e < 0.3 ? dt : -dt) * 2)
    if (this.mode === 'explode' || this.playing) this.run += dt * (this.a.id === 'capstan' ? 2.6 : 0.6) * clamp01(1 - this.e * 8)
    this.controls.update()
    this.draw()
  }

  private draw() {
    this.pose()
    this.renderer.render(this.scene, this.camera)
    this.labels()
  }

  private labels() {
    const w = this.host.clientWidth
    const h = this.host.clientHeight
    const show = clamp01((this.e - 0.86) / 0.14)
    const v = new Vector3()
    let n = 0
    const out: LabelPos[] = []
    this.a.slots.forEach((s, k) => {
      if (!s.label) return
      const up = s.up ?? n % 2 === 0
      n++
      const i = this.slotInfo[k]
      v.set(i.c, 0, up ? i.top : i.bottom)
      this.slots[k].localToWorld(v).project(this.camera)
      const x0 = ((v.x + 1) / 2) * w
      const y0 = ((1 - v.y) / 2) * h
      out.push({ x: x0, x0, y0, y: up ? Math.max(30, y0 - 46) : Math.min(h - 30, y0 + 46), up, show })
    })
    this.cb.onLabels(out)
  }

  dispose() {
    if (this.disposed) return
    this.disposed = true
    cancelAnimationFrame(this.raf)
    this.ro.disconnect()
    this.io.disconnect()
    this.controls.dispose()
    this.scene.traverse((o) => {
      if (o instanceof Mesh || o instanceof LineSegments) o.geometry.dispose()
    })
    this.renderer.dispose()
    this.renderer.domElement.removeEventListener('touchmove', this.holdPage)
    this.renderer.domElement.remove()
  }
}

const nice = (n: string) => n.replace(/ \((print|buy|reference.*?|.*?not printed.*?)\)$/, '').replace('(mounting plate and backplate)', '(base plate)')
