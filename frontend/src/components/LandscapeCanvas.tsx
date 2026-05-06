/**
 * LandscapeCanvas — cinematic deep-space background.
 *
 * Layers (back → front, all inside one rotating group):
 *   1. NebulaArcs       — dense point clouds tracing 4 CatmullRom arc paths
 *   2. NebulaHaze       — 220 diffuse colour blobs
 *   3. StarField        — 5 000 colour-tinted twinkling stars
 *   4. Constellations   — 3 named patterns (Orion / Big Dipper / Cassiopeia)
 *                         each with bright vertex stars + visible gold lines
 *   5. ShootingStars    — 8-slot pool, fires every 4-8 s (not in rotating group)
 *   6. MouseParticles   — sparkle trail (interactive / landing only)
 *
 * Rotation:  time-based Y drift (perfectly smooth, frame-rate independent)
 *            + mouse parallax tilt when interactive
 */

import { useRef, useMemo, useEffect } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'

/* ══════════════════════════════════════════════════════════════════════════ */
/* Textures                                                                   */
/* ══════════════════════════════════════════════════════════════════════════ */

function makeGlowTexture(size = 128): THREE.CanvasTexture {
  const cv = document.createElement('canvas')
  cv.width = cv.height = size
  const ctx = cv.getContext('2d')!
  const c = size / 2
  const g = ctx.createRadialGradient(c, c, 0, c, c, c)
  g.addColorStop(0.00, 'rgba(255,255,255,1.0)')
  g.addColorStop(0.12, 'rgba(255,255,255,0.95)')
  g.addColorStop(0.30, 'rgba(200,215,255,0.55)')
  g.addColorStop(0.60, 'rgba(160,190,255,0.15)')
  g.addColorStop(1.00, 'rgba(140,170,255,0.00)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, size, size)
  return new THREE.CanvasTexture(cv)
}

function makeNebulaTexture(size = 256): THREE.CanvasTexture {
  const cv = document.createElement('canvas')
  cv.width = cv.height = size
  const ctx = cv.getContext('2d')!
  const c = size / 2
  const g = ctx.createRadialGradient(c, c, 0, c, c, c)
  g.addColorStop(0.00, 'rgba(255,255,255,0.85)')
  g.addColorStop(0.18, 'rgba(200,170,255,0.40)')
  g.addColorStop(0.45, 'rgba(140,100,255,0.12)')
  g.addColorStop(1.00, 'rgba( 80, 40,220,0.00)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, size, size)
  return new THREE.CanvasTexture(cv)
}

/* ══════════════════════════════════════════════════════════════════════════ */
/* Shaders                                                                    */
/* ══════════════════════════════════════════════════════════════════════════ */

/* — Stars — */
const STAR_VERT = /* glsl */`
  attribute float aSize;
  attribute float aTwinkle;
  attribute vec3  aDisplacement;
  attribute vec3  aColor;
  uniform float   uTime;
  varying float   vAlpha;
  varying vec3    vColor;

  void main() {
    float tw   = sin(uTime * aTwinkle + position.x * 13.7 + position.y * 7.3) * 0.5 + 0.5;
    vAlpha     = 0.28 + 0.72 * tw;
    vColor     = aColor;
    vec3 pos   = position + aDisplacement;
    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    gl_PointSize = (aSize + 0.4 * tw) * (38.0 / -mvPos.z);
    gl_Position  = projectionMatrix * mvPos;
  }
`
const STAR_FRAG = /* glsl */`
  uniform sampler2D uTex;
  varying float vAlpha;
  varying vec3  vColor;

  void main() {
    vec4 t = texture2D(uTex, gl_PointCoord);
    gl_FragColor = vec4(vColor, t.a * vAlpha);
  }
`

/* — Nebula arcs & haze — */
const NEBULA_VERT = /* glsl */`
  attribute float aSize;
  attribute vec3  aColor;
  varying vec3    vColor;

  void main() {
    vColor     = aColor;
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = aSize * (38.0 / -mvPos.z);
    gl_Position  = projectionMatrix * mvPos;
  }
`
const NEBULA_FRAG = /* glsl */`
  uniform sampler2D uTex;
  varying vec3 vColor;

  void main() {
    vec4 t = texture2D(uTex, gl_PointCoord);
    gl_FragColor = vec4(vColor, t.a * 0.44);
  }
`
const HAZE_FRAG = /* glsl */`
  uniform sampler2D uTex;
  varying vec3 vColor;

  void main() {
    vec4 t = texture2D(uTex, gl_PointCoord);
    gl_FragColor = vec4(vColor, t.a * 0.18);
  }
`

/* — Shooting stars — */
const SHOOT_VERT = /* glsl */`
  attribute float aAlpha;
  varying float   vAlpha;

  void main() {
    vAlpha      = aAlpha;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`
const SHOOT_FRAG = /* glsl */`
  varying float vAlpha;

  void main() {
    gl_FragColor = vec4(0.95, 0.97, 1.0, vAlpha);
  }
`

/* — Revolution ring — */
const RING_VERT = /* glsl */`
  attribute float aSize;
  attribute vec3  aColor;
  attribute float aTheta;
  uniform float   uTime;
  varying vec3    vColor;
  varying float   vBright;

  void main() {
    vColor   = aColor;
    float hotspot = 0.55 + 0.45 * sin(aTheta * 2.0 - uTime * 0.7);
    vBright  = hotspot;
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = aSize * (38.0 / -mvPos.z) * (0.75 + 0.25 * hotspot);
    gl_Position  = projectionMatrix * mvPos;
  }
`
const RING_FRAG = /* glsl */`
  uniform sampler2D uTex;
  varying vec3  vColor;
  varying float vBright;

  void main() {
    vec4 t = texture2D(uTex, gl_PointCoord);
    gl_FragColor = vec4(vColor * vBright, t.a * 0.36 * vBright);
  }
`

/* — Mouse sparkles — */
const PART_VERT = /* glsl */`
  attribute float aAlpha;
  attribute float aSize;
  varying float   vAlpha;

  void main() {
    vAlpha     = aAlpha;
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = aSize * (58.0 / -mvPos.z);
    gl_Position  = projectionMatrix * mvPos;
  }
`
const PART_FRAG = /* glsl */`
  uniform sampler2D uTex;
  varying float vAlpha;

  void main() {
    vec4 t   = texture2D(uTex, gl_PointCoord);
    vec3 col = vec3(0.62, 0.80, 1.0);
    gl_FragColor = vec4(col, t.a * vAlpha * 0.88);
  }
`

/* ══════════════════════════════════════════════════════════════════════════ */
/* Constants                                                                  */
/* ══════════════════════════════════════════════════════════════════════════ */

const STAR_COUNT       = 8000
const POOL_SIZE        = 600
const SHOOT_COUNT      = 8
const SHOOT_TAIL       = 1.4

const INFLUENCE_RADIUS = 2.8
const MAX_FLEE         = 1.4
const PARALLAX_TILT    = 0.12
const LERP_FLEE        = 0.08
const LERP_PARALLAX    = 0.05
const DRIFT_RAD_PER_S  = 0.004   // time-based — perfectly smooth regardless of fps

/* ══════════════════════════════════════════════════════════════════════════ */
/* Revolution Ring                                                            */
/* ══════════════════════════════════════════════════════════════════════════ */

function RevolutionRing({ glowTex }: { glowTex: THREE.CanvasTexture }) {
  const groupRef = useRef<THREE.Group>(null!)

  const { outerGeo, innerGeo } = useMemo(() => {
    const OUTER = 2400
    const INNER = 500
    const MAJOR = 5.8    // ring radius
    const TUBE_O = 0.72  // outer tube spread
    const TUBE_I = 0.18  // inner tight band

    function makeRing(count: number, tube: number, bright: number) {
      const pos   = new Float32Array(count * 3)
      const sz    = new Float32Array(count)
      const col   = new Float32Array(count * 3)
      const theta = new Float32Array(count)

      for (let i = 0; i < count; i++) {
        const th = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.18
        const spread = tube * Math.sqrt(Math.random())
        const phi    = Math.random() * Math.PI * 2

        pos[i*3]   = (MAJOR + spread * Math.cos(phi)) * Math.cos(th)
        pos[i*3+1] = (MAJOR + spread * Math.cos(phi)) * Math.sin(th)
        pos[i*3+2] = spread * Math.sin(phi)

        sz[i] = tube < 0.25
          ? 2.2 + Math.random() * 2.8
          : 1.4 + Math.random() * 2.2

        const edge = 1 - (spread / tube)
        const b    = (bright * 0.6 + bright * 0.4 * edge) * (0.7 + Math.random() * 0.3)
        // vivid violet → pink-white gradient around ring
        col[i*3]   = 0.78 * b
        col[i*3+1] = 0.38 * b
        col[i*3+2] = 1.00 * b

        theta[i] = th
      }

      const g = new THREE.BufferGeometry()
      g.setAttribute('position', new THREE.BufferAttribute(pos,   3))
      g.setAttribute('aSize',    new THREE.BufferAttribute(sz,    1))
      g.setAttribute('aColor',   new THREE.BufferAttribute(col,   3))
      g.setAttribute('aTheta',   new THREE.BufferAttribute(theta, 1))
      return g
    }

    return { outerGeo: makeRing(OUTER, TUBE_O, 0.85), innerGeo: makeRing(INNER, TUBE_I, 1.0) }
  }, [])

  const uniforms = useRef({ uTime: { value: 0 }, uTex: { value: glowTex } })

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime()
    uniforms.current.uTime.value = t
    if (groupRef.current) {
      groupRef.current.rotation.z = t * 0.10
    }
  })

  return (
    // Tilt ~32° so the ring reads as 3D orbital plane; offset slightly behind center
    <group ref={groupRef} rotation={[Math.PI * 0.32, 0.18, 0]} position={[0, 0, -1.5]}>
      {/* Diffuse outer band */}
      <points geometry={outerGeo}>
        <shaderMaterial
          vertexShader={RING_VERT}
          fragmentShader={RING_FRAG}
          uniforms={uniforms.current}
          transparent depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>
      {/* Bright inner spine */}
      <points geometry={innerGeo}>
        <shaderMaterial
          vertexShader={RING_VERT}
          fragmentShader={RING_FRAG}
          uniforms={uniforms.current}
          transparent depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>
    </group>
  )
}

/* ══════════════════════════════════════════════════════════════════════════ */
/* 1. Nebula arc filaments                                                    */
/* ══════════════════════════════════════════════════════════════════════════ */

function NebulaArcs({ nebTex }: { nebTex: THREE.CanvasTexture }) {
  const geo = useMemo(() => {
    // 4 CatmullRom paths — positions & colours inspired by the reference image
    const paths: { pts: THREE.Vector3[]; col: [number, number, number]; samples?: number; spread?: number }[] = [
      {
        // Dominant electric-violet right sweep arc (main feature)
        pts: [
          new THREE.Vector3(12, 11, -4.5),
          new THREE.Vector3(17,  4, -5.0),
          new THREE.Vector3(16, -2, -4.5),
          new THREE.Vector3(11, -7, -5.0),
          new THREE.Vector3( 4,-10, -4.5),
          new THREE.Vector3(-2, -9, -5.0),
        ],
        col: [0.92, 0.55, 1.00],
        samples: 900, spread: 0.6,
      },
      {
        // Main sweeping outer right arc
        pts: [
          new THREE.Vector3(10, 9, -5),
          new THREE.Vector3(15, 3, -5.5),
          new THREE.Vector3(14, -3, -5),
          new THREE.Vector3( 8, -8, -5.5),
          new THREE.Vector3( 1, -9, -5),
          new THREE.Vector3(-4, -8, -5.5),
        ],
        col: [0.55, 0.32, 1.00],
        samples: 700,
      },
      {
        // Bright inner right arc (vivid pink-purple edge)
        pts: [
          new THREE.Vector3( 9,  8, -4.2),
          new THREE.Vector3(13,  1, -4.8),
          new THREE.Vector3(12, -5, -4.2),
          new THREE.Vector3( 6, -8, -4.8),
        ],
        col: [0.82, 0.48, 1.00],
        samples: 800, spread: 0.5,
      },
      {
        // Upper glow arc — top of nebula
        pts: [
          new THREE.Vector3(-6, 10, -5),
          new THREE.Vector3( 2, 12, -5.5),
          new THREE.Vector3( 9,  9, -5),
          new THREE.Vector3(14,  5, -5.5),
        ],
        col: [0.65, 0.38, 1.00],
        samples: 600,
      },
      {
        // Left wisp network
        pts: [
          new THREE.Vector3(-14,  7, -6),
          new THREE.Vector3(-10,  2, -6.5),
          new THREE.Vector3( -6, -3, -6),
          new THREE.Vector3( -2, -7, -6.5),
        ],
        col: [0.50, 0.28, 0.92],
      },
      {
        // Upper left → right sweep
        pts: [
          new THREE.Vector3(-12,  5, -5.5),
          new THREE.Vector3( -5,  7, -6),
          new THREE.Vector3(  2,  6, -5.5),
          new THREE.Vector3(  8,  4, -6),
        ],
        col: [0.38, 0.48, 1.00],
      },
      {
        // Deep bottom sweep — lower nebula layer
        pts: [
          new THREE.Vector3(-8, -8, -6),
          new THREE.Vector3(-2,-11, -6.5),
          new THREE.Vector3( 5,-10, -6),
          new THREE.Vector3(10, -7, -6.5),
        ],
        col: [0.42, 0.22, 0.90],
        samples: 500,
      },
    ]

    const allPos: number[] = []
    const allSz:  number[] = []
    const allCol: number[] = []

    for (const { pts, col, samples: ns, spread: sp } of paths) {
      const curve   = new THREE.CatmullRomCurve3(pts)
      const SAMPLES = ns ?? 600
      const SPREAD  = sp ?? 0.9

      for (let si = 0; si < SAMPLES; si++) {
        const t = si / SAMPLES
        const p = curve.getPoint(t)
        allPos.push(
          p.x + (Math.random() - 0.5) * SPREAD,
          p.y + (Math.random() - 0.5) * SPREAD,
          p.z + (Math.random() - 0.5) * 0.15,
        )
        allSz.push(28 + Math.random() * 26)
        const br = 0.60 + Math.random() * 0.40
        allCol.push(col[0] * br, col[1] * br, col[2] * br)
      }
    }

    const geom = new THREE.BufferGeometry()
    geom.setAttribute('position', new THREE.BufferAttribute(new Float32Array(allPos), 3))
    geom.setAttribute('aSize',    new THREE.BufferAttribute(new Float32Array(allSz),  1))
    geom.setAttribute('aColor',   new THREE.BufferAttribute(new Float32Array(allCol), 3))
    return geom
  }, [])

  const uniforms = useRef({ uTex: { value: nebTex } })

  return (
    <points geometry={geo}>
      <shaderMaterial
        vertexShader={NEBULA_VERT}
        fragmentShader={NEBULA_FRAG}
        uniforms={uniforms.current}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  )
}

/* ══════════════════════════════════════════════════════════════════════════ */
/* 2. Diffuse nebula haze                                                     */
/* ══════════════════════════════════════════════════════════════════════════ */

function NebulaHaze({ nebTex }: { nebTex: THREE.CanvasTexture }) {
  const geo = useMemo(() => {
    const COUNT = 420
    const pos   = new Float32Array(COUNT * 3)
    const sz    = new Float32Array(COUNT)
    const col   = new Float32Array(COUNT * 3)

    const PALETTE: [number, number, number][] = [
      [0.65, 0.30, 1.00],
      [0.40, 0.38, 1.00],
      [0.82, 0.25, 0.95],
      [0.45, 0.55, 1.00],
      [0.70, 0.25, 0.95],
      [0.55, 0.20, 0.88],
      [0.90, 0.50, 1.00],
    ]

    for (let i = 0; i < COUNT; i++) {
      pos[i*3]   = (Math.random() - 0.5) * 36
      pos[i*3+1] = (Math.random() - 0.5) * 26
      pos[i*3+2] = -(5 + Math.random() * 6)
      sz[i] = 38 + Math.random() * 50
      const [r, g, b] = PALETTE[Math.floor(Math.random() * PALETTE.length)]
      col[i*3]=r; col[i*3+1]=g; col[i*3+2]=b
    }

    const geom = new THREE.BufferGeometry()
    geom.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    geom.setAttribute('aSize',    new THREE.BufferAttribute(sz,  1))
    geom.setAttribute('aColor',   new THREE.BufferAttribute(col, 3))
    return geom
  }, [])

  const uniforms = useRef({ uTex: { value: nebTex } })

  return (
    <points geometry={geo}>
      <shaderMaterial
        vertexShader={NEBULA_VERT}
        fragmentShader={HAZE_FRAG}
        uniforms={uniforms.current}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  )
}

/* ══════════════════════════════════════════════════════════════════════════ */
/* 3. StarField (group — everything here rotates together)                   */
/* ══════════════════════════════════════════════════════════════════════════ */

function StarField({
  glowTex,
  nebTex,
  mouse,
  interactive,
  frozen,
}: {
  glowTex: THREE.CanvasTexture
  nebTex:  THREE.CanvasTexture
  mouse:   { current: { x: number; y: number } }
  interactive: boolean
  frozen?: boolean
}) {
  const { viewport } = useThree()
  const groupRef  = useRef<THREE.Group>(null!)
  const dispData  = useRef(new Float32Array(STAR_COUNT * 3))
  const parallaxX = useRef(0)
  const parallaxY = useRef(0)

  const { geo, basePos } = useMemo(() => {
    const pos  = new Float32Array(STAR_COUNT * 3)
    const sz   = new Float32Array(STAR_COUNT)
    const tw   = new Float32Array(STAR_COUNT)
    const col  = new Float32Array(STAR_COUNT * 3)
    const disp = dispData.current

    for (let i = 0; i < STAR_COUNT; i++) {
      pos[i*3]   = (Math.random() - 0.5) * 38
      pos[i*3+1] = (Math.random() - 0.5) * 26
      pos[i*3+2] = -(1 + Math.random() * 8)

      sz[i] = Math.random() < 0.88
        ? 0.4 + Math.random() * 1.4
        : 1.8 + Math.random() * 2.6

      tw[i] = 0.3 + Math.random() * 3.5

      // 75% white-blue · 15% amber · 10% violet
      const r = Math.random()
      if      (r < 0.75) { col[i*3]=0.94; col[i*3+1]=0.97; col[i*3+2]=1.00 }
      else if (r < 0.90) { col[i*3]=0.98; col[i*3+1]=0.82; col[i*3+2]=0.45 }
      else               { col[i*3]=0.78; col[i*3+1]=0.68; col[i*3+2]=1.00 }
    }

    const geom = new THREE.BufferGeometry()
    geom.setAttribute('position',      new THREE.BufferAttribute(pos,  3))
    geom.setAttribute('aDisplacement', new THREE.BufferAttribute(disp, 3))
    geom.setAttribute('aSize',         new THREE.BufferAttribute(sz,   1))
    geom.setAttribute('aTwinkle',      new THREE.BufferAttribute(tw,   1))
    geom.setAttribute('aColor',        new THREE.BufferAttribute(col,  3))
    return { geo: geom, basePos: pos }
  }, [])

  const uniforms = useRef({ uTime: { value: 0 }, uTex: { value: glowTex } })

  useFrame(({ clock }) => {
    if (frozen) return

    const t = clock.getElapsedTime()
    uniforms.current.uTime.value = t

    // Time-based Y drift — perfectly even regardless of frame rate
    const drift = t * DRIFT_RAD_PER_S

    // Parallax: lerp toward mouse when interactive, decay otherwise
    if (interactive) {
      parallaxY.current += (mouse.current.x  *  PARALLAX_TILT - parallaxY.current) * LERP_PARALLAX
      parallaxX.current += (-mouse.current.y *  PARALLAX_TILT - parallaxX.current) * LERP_PARALLAX
    } else {
      parallaxX.current *= 0.995
      parallaxY.current *= 0.995
    }

    const grp = groupRef.current
    if (grp) {
      grp.rotation.y = drift + parallaxY.current
      grp.rotation.x = parallaxX.current
    }

    if (interactive) {
      const mx   = mouse.current.x  * viewport.width
      const my   = -mouse.current.y * viewport.height
      const disp = dispData.current

      for (let i = 0; i < STAR_COUNT; i++) {
        const bx   = basePos[i*3]
        const by   = basePos[i*3+1]
        const dx   = bx - mx
        const dy   = by - my
        const dist = Math.sqrt(dx*dx + dy*dy)

        let tx = 0, ty = 0
        if (dist < INFLUENCE_RADIUS && dist > 0.001) {
          const s = (1 - dist / INFLUENCE_RADIUS) * MAX_FLEE
          tx = (dx / dist) * s
          ty = (dy / dist) * s
        }
        disp[i*3]   += (tx - disp[i*3])   * LERP_FLEE
        disp[i*3+1] += (ty - disp[i*3+1]) * LERP_FLEE
      }
      geo.attributes.aDisplacement.needsUpdate = true
    }
  })

  return (
    <group ref={groupRef}>
      {!frozen && <NebulaArcs nebTex={nebTex} />}
      {!frozen && <NebulaHaze nebTex={nebTex} />}
      <points geometry={geo}>
        <shaderMaterial
          vertexShader={STAR_VERT}
          fragmentShader={STAR_FRAG}
          uniforms={uniforms.current}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>
    </group>
  )
}

/* ══════════════════════════════════════════════════════════════════════════ */
/* 4. Shooting Stars                                                          */
/* ══════════════════════════════════════════════════════════════════════════ */

interface ShootStar {
  hx: number; hy: number
  vx: number; vy: number
  life: number; maxLife: number
  active: boolean
}

function ShootingStars() {
  const nextFire = useRef(3 + Math.random() * 5)
  const stars    = useRef<ShootStar[]>(
    Array.from({ length: SHOOT_COUNT }, () => ({
      hx: 0, hy: 0, vx: 0, vy: 0, life: 0, maxLife: 1, active: false,
    }))
  )
  const poolHead = useRef(0)

  const posArr = useRef(new Float32Array(SHOOT_COUNT * 2 * 3))
  const alArr  = useRef(new Float32Array(SHOOT_COUNT * 2))

  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(posArr.current, 3))
    g.setAttribute('aAlpha',   new THREE.BufferAttribute(alArr.current,  1))
    return g
  }, [])

  function fire() {
    const s      = stars.current[poolHead.current]
    poolHead.current = (poolHead.current + 1) % SHOOT_COUNT
    s.hx = (Math.random() - 0.3) * 26
    s.hy = 9 + Math.random() * 3
    const goLeft = Math.random() > 0.5
    s.vx = (10 + Math.random() * 7) * (goLeft ? -1 : 1)
    s.vy = -(8 + Math.random() * 6)
    s.life = 0; s.maxLife = 0.35 + Math.random() * 0.3; s.active = true
  }

  useFrame((_, dt) => {
    nextFire.current -= dt
    if (nextFire.current <= 0) { fire(); nextFire.current = 4 + Math.random() * 4 }

    for (let i = 0; i < SHOOT_COUNT; i++) {
      const s   = stars.current[i]
      const pi2 = i * 2
      if (!s.active) {
        posArr.current[pi2*3+1]   = -9999
        posArr.current[(pi2+1)*3+1] = -9999
        alArr.current[pi2] = alArr.current[pi2+1] = 0
        continue
      }
      s.life += dt
      if (s.life >= s.maxLife) { s.active = false; continue }
      s.hx += s.vx * dt; s.hy += s.vy * dt
      const spd = Math.sqrt(s.vx*s.vx + s.vy*s.vy)
      const t   = s.life / s.maxLife
      const alpha = t < 0.1 ? t / 0.1 : 1 - (t - 0.1) / 0.9
      posArr.current[pi2*3]   = s.hx - (s.vx/spd) * SHOOT_TAIL
      posArr.current[pi2*3+1] = s.hy - (s.vy/spd) * SHOOT_TAIL
      posArr.current[pi2*3+2] = 1
      alArr.current[pi2] = 0
      posArr.current[(pi2+1)*3]   = s.hx
      posArr.current[(pi2+1)*3+1] = s.hy
      posArr.current[(pi2+1)*3+2] = 1
      alArr.current[pi2+1] = Math.max(0, alpha) * 0.95
    }
    geo.attributes.position.needsUpdate = true
    geo.attributes.aAlpha.needsUpdate   = true
  })

  return (
    <lineSegments geometry={geo}>
      <shaderMaterial
        vertexShader={SHOOT_VERT}
        fragmentShader={SHOOT_FRAG}
        uniforms={{}}
        transparent depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </lineSegments>
  )
}

/* ══════════════════════════════════════════════════════════════════════════ */
/* 5. Mouse sparkle pool                                                      */
/* ══════════════════════════════════════════════════════════════════════════ */

interface Particle {
  x: number; y: number; vx: number; vy: number
  life: number; maxLife: number; size: number; active: boolean
}

function MouseParticles({
  mouse, glowTex,
}: {
  mouse: { current: { x: number; y: number } }
  glowTex: THREE.CanvasTexture
}) {
  const { viewport } = useThree()
  const pool  = useRef<Particle[]>(
    Array.from({ length: POOL_SIZE }, () => ({
      x:0, y:0, vx:0, vy:0, life:0, maxLife:1, size:0, active:false,
    }))
  )
  const head  = useRef(0)
  const prevX = useRef(0); const prevY = useRef(0); const initd = useRef(false)
  const posArr = useRef(new Float32Array(POOL_SIZE * 3))
  const alArr  = useRef(new Float32Array(POOL_SIZE))
  const szArr  = useRef(new Float32Array(POOL_SIZE))
  const geo    = useRef(new THREE.BufferGeometry())

  useEffect(() => {
    geo.current.setAttribute('position', new THREE.BufferAttribute(posArr.current, 3))
    geo.current.setAttribute('aAlpha',   new THREE.BufferAttribute(alArr.current,  1))
    geo.current.setAttribute('aSize',    new THREE.BufferAttribute(szArr.current,  1))
  }, [])

  const uniforms = useRef({ uTex: { value: glowTex } })

  function spawn(wx: number, wy: number, n: number) {
    for (let k = 0; k < n; k++) {
      const p = pool.current[head.current]
      head.current = (head.current + 1) % POOL_SIZE
      const angle = Math.random() * Math.PI * 2; const spd = 0.006 + Math.random() * 0.026
      p.x=wx+(Math.random()-0.5)*0.14; p.y=wy+(Math.random()-0.5)*0.14
      p.vx=Math.cos(angle)*spd; p.vy=Math.sin(angle)*spd+0.014
      p.life=0; p.maxLife=0.6+Math.random()*1.2; p.size=2.2+Math.random()*4.5; p.active=true
    }
  }

  useFrame((_, dt) => {
    const mx = mouse.current.x * viewport.width
    const my = -mouse.current.y * viewport.height
    if (!initd.current) { prevX.current=mx; prevY.current=my; initd.current=true }
    const dx=mx-prevX.current, dy=my-prevY.current
    const dist=Math.sqrt(dx*dx+dy*dy)
    if (dist > 0.03) { spawn(mx,my,Math.min(10,Math.ceil(dist*6))); prevX.current=mx; prevY.current=my }
    for (let i = 0; i < POOL_SIZE; i++) {
      const p = pool.current[i]
      if (!p.active) { posArr.current[i*3+1]=-9999; alArr.current[i]=0; continue }
      p.life += dt
      if (p.life >= p.maxLife) { p.active=false; posArr.current[i*3+1]=-9999; alArr.current[i]=0; continue }
      p.x+=p.vx; p.y+=p.vy; p.vx*=0.963; p.vy*=0.963
      const t=p.life/p.maxLife
      const a=t<0.15?t/0.15:1-(t-0.15)/0.85
      posArr.current[i*3]=p.x; posArr.current[i*3+1]=p.y; posArr.current[i*3+2]=0.5
      alArr.current[i]=Math.max(0,a); szArr.current[i]=p.size*(1-t*0.35)
    }
    geo.current.attributes.position.needsUpdate=true
    geo.current.attributes.aAlpha.needsUpdate=true
    geo.current.attributes.aSize.needsUpdate=true
  })

  return (
    <points geometry={geo.current}>
      <shaderMaterial
        vertexShader={PART_VERT} fragmentShader={PART_FRAG}
        uniforms={uniforms.current} transparent depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  )
}

/* ══════════════════════════════════════════════════════════════════════════ */
/* Scene                                                                      */
/* ══════════════════════════════════════════════════════════════════════════ */

function Scene({
  mouse, interactive, frozen,
}: {
  mouse: { current: { x: number; y: number } }
  interactive: boolean
  frozen?: boolean
}) {
  const glowTex = useMemo(() => makeGlowTexture(), [])
  const nebTex  = useMemo(() => makeNebulaTexture(), [])

  return (
    <>
      <color attach="background" args={['#05010e']} />
      {!frozen && <RevolutionRing glowTex={glowTex} />}
      <StarField glowTex={glowTex} nebTex={nebTex} mouse={mouse} interactive={interactive} frozen={frozen} />
      {!frozen && <ShootingStars />}
      {interactive && !frozen && <MouseParticles mouse={mouse} glowTex={glowTex} />}
    </>
  )
}

/* ══════════════════════════════════════════════════════════════════════════ */
/* Export                                                                     */
/* ══════════════════════════════════════════════════════════════════════════ */

export interface LandscapeCanvasProps {
  mouse: { current: { x: number; y: number } }
  interactive?: boolean
  dimOverlay?: string
  frozen?: boolean
  lite?: boolean
}

export default function LandscapeCanvas({ mouse, dimOverlay, interactive = true, frozen }: LandscapeCanvasProps) {
  return (
    <div
      style={{
        position: 'absolute', inset: 0,
        background: `
          radial-gradient(ellipse at 80% 38%, rgba(120,45,255,0.60) 0%, transparent 50%),
          radial-gradient(ellipse at 78% 72%, rgba(90,25,220,0.45) 0%, transparent 42%),
          radial-gradient(ellipse at 18% 32%, rgba(70,20,200,0.48) 0%, transparent 46%),
          radial-gradient(ellipse at 50% 80%, rgba(55,15,165,0.38) 0%, transparent 40%),
          radial-gradient(ellipse at 60% 14%, rgba(100,35,240,0.35) 0%, transparent 38%),
          radial-gradient(ellipse at 30% 60%, rgba(50,12,160,0.28) 0%, transparent 36%),
          #04000f
        `,
      }}
    >
      <Canvas
        camera={{ position: [0, 0, 5], fov: 60 }}
        style={{ position: 'absolute', inset: 0 }}
        dpr={[1, 1.5]}
        gl={{ antialias: false, alpha: false, powerPreference: 'high-performance' }}
        frameloop="always"
      >
        <Scene mouse={mouse} interactive={interactive} frozen={frozen} />
      </Canvas>

      <div style={{
        position: 'absolute', inset: 0,
        background: 'radial-gradient(ellipse at center, transparent 35%, rgba(4,0,18,0.60) 100%)',
        pointerEvents: 'none',
      }} />

      {dimOverlay && (
        <div style={{ position:'absolute', inset:0, background:dimOverlay, pointerEvents:'none' }} />
      )}
    </div>
  )
}
