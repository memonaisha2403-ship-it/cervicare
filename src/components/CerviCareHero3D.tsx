import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

interface CerviCareHero3DProps {
  /** Optional static fallback image if WebGL is unavailable. */
  fallbackImageSrc?: string;
}

const PARTICLE_VERTEX_SHADER = `
  attribute float aScale;
  attribute float aPhase;
  uniform float uTime;
  uniform float uPixelRatio;
  varying float vAlpha;
  varying float vMix;

  void main() {
    vec3 p = position;
    p.y += mod(uTime * (0.075 + aScale * 0.045) + aPhase * 8.0, 7.6) - 3.8;
    p.x += sin(uTime * 0.32 + aPhase * 6.2831) * 0.22;
    p.z += cos(uTime * 0.26 + aPhase * 4.5) * 0.16;

    vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    gl_PointSize = clamp((aScale * 24.0 * uPixelRatio) / max(-mvPosition.z, 1.0), 1.5, 11.0);

    float fadeY = smoothstep(-3.8, -2.2, p.y) * smoothstep(3.8, 2.2, p.y);
    vAlpha = fadeY * (0.28 + 0.55 * (0.5 + 0.5 * sin(uTime * 0.95 + aPhase * 12.0)));
    vMix = fract(aPhase * 3.17);
  }
`;

const PARTICLE_FRAGMENT_SHADER = `
  uniform vec3 uColorTeal;
  uniform vec3 uColorPearl;
  uniform vec3 uColorRose;
  varying float vAlpha;
  varying float vMix;

  void main() {
    float d = length(gl_PointCoord - vec2(0.5));
    if (d > 0.5) discard;
    float glow = pow(1.0 - d * 2.0, 2.2);
    vec3 tint = mix(uColorTeal, uColorRose, smoothstep(0.2, 0.85, vMix));
    vec3 col = mix(tint, uColorPearl, glow * 0.6);
    gl_FragColor = vec4(col, glow * vAlpha);
  }
`;

/** Builds a smooth tapered TubeGeometry along a CatmullRomCurve3. */
function buildTaperedTube(
  curve: THREE.CatmullRomCurve3,
  tubularSegments: number,
  radialSegments: number,
  radiusFn: (t: number) => number
): THREE.BufferGeometry {
  const frames = curve.computeFrenetFrames(tubularSegments, false);
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const vertex = new THREE.Vector3();
  const pt = new THREE.Vector3();

  for (let i = 0; i <= tubularSegments; i++) {
    const t = i / tubularSegments;
    curve.getPointAt(t, pt);
    const N = frames.normals[i];
    const B = frames.binormals[i];
    const r = radiusFn(t);

    for (let j = 0; j <= radialSegments; j++) {
      const v = (j / radialSegments) * Math.PI * 2;
      const sin = Math.sin(v);
      const cos = -Math.cos(v);
      vertex.x = pt.x + r * (cos * N.x + sin * B.x);
      vertex.y = pt.y + r * (cos * N.y + sin * B.y);
      vertex.z = pt.z + r * (cos * N.z + sin * B.z);
      positions.push(vertex.x, vertex.y, vertex.z);
      uvs.push(t, j / radialSegments);
    }
  }

  for (let i = 1; i <= tubularSegments; i++) {
    for (let j = 1; j <= radialSegments; j++) {
      const a = (radialSegments + 1) * (i - 1) + (j - 1);
      const b = (radialSegments + 1) * i + (j - 1);
      const c = (radialSegments + 1) * i + j;
      const d = (radialSegments + 1) * (i - 1) + j;
      indices.push(a, b, d);
      indices.push(b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/** Builds a smooth sculptural uterus + cervix profile using LatheGeometry. */
function buildUterusGeometry(): THREE.BufferGeometry {
  // Ordered bottom (vaginal cuff) to top (rounded uterine fundus).
  const profile = [
    new THREE.Vector2(0.0, -1.78),
    new THREE.Vector2(0.32, -1.76),
    new THREE.Vector2(0.41, -1.52),
    new THREE.Vector2(0.44, -1.24),
    new THREE.Vector2(0.40, -1.04),
    new THREE.Vector2(0.35, -0.88), // cervical os / collar zone
    new THREE.Vector2(0.38, -0.68),
    new THREE.Vector2(0.46, -0.44),
    new THREE.Vector2(0.62, -0.10),
    new THREE.Vector2(0.84, 0.30),
    new THREE.Vector2(1.02, 0.68),
    new THREE.Vector2(1.08, 0.96), // wide muscular body approaching cornua
    new THREE.Vector2(0.98, 1.18),
    new THREE.Vector2(0.76, 1.33),
    new THREE.Vector2(0.44, 1.40),
    new THREE.Vector2(0.16, 1.42),
    new THREE.Vector2(0.0, 1.425),
  ];

  const geo = new THREE.LatheGeometry(profile, 64);
  // Subtle anatomical anteroposterior flattening + gentle organic fundus dimple.
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);
    // Flatten slightly front-to-back like real uterine pear anatomy.
    const zScale = THREE.MathUtils.lerp(0.74, 0.56, THREE.MathUtils.smoothstep(y, -1.0, 1.2));
    z *= zScale;
    // Slight widening at upper cornua shoulders so tubes merge seamlessly.
    const shoulder = Math.exp(-Math.pow((y - 0.95) / 0.38, 2));
    x *= 1 + shoulder * 0.14;
    // Delicate natural saddle contour across top fundus.
    if (y > 1.15) {
      const centerDip = Math.exp(-Math.pow(x / 0.42, 2)) * 0.065;
      y -= centerDip;
    }
    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  return geo;
}

/** Builds a smooth sculptural almond-shaped ovary with subtle organic contour. */
function buildOvaryGeometry(): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(0.42, 36, 28);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const bump =
      1 +
      0.045 * Math.sin(x * 11 + y * 7) * Math.cos(z * 9) +
      0.025 * Math.cos(y * 14 - x * 6);
    pos.setXYZ(i, x * 1.22 * bump, y * 0.72 * bump, z * 0.56 * bump);
  }
  geo.computeVertexNormals();
  return geo;
}

export function CerviCareHero3D({ fallbackImageSrc }: CerviCareHero3DProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const [webglFailed, setWebglFailed] = useState(false);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let renderer: THREE.WebGLRenderer;
    let isSoftwareGl = false;

    try {
      const probeCanvas = document.createElement('canvas');
      const probeGl = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
      if (!probeGl) {
        setWebglFailed(true);
        return;
      }
      const ext = probeGl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probeGl.RENDERER;
      const gpu = String(probeGl.getParameter(param) ?? '');
      probeGl.getExtension('WEBGL_lose_context')?.loseContext();
      isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);

      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglFailed(true);
      return;
    }

    const pixelRatio = isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    renderer.setPixelRatio(pixelRatio);
    renderer.setClearColor(0x000000, 0);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmremGenerator.dispose();

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    const camera = new THREE.PerspectiveCamera(40, width / Math.max(height, 1), 0.1, 100);
    camera.position.set(0, 0.15, 8.2);
    renderer.setSize(width, height, false);

    // Balanced studio PBR lighting (warm pearl-rose key + vibrant CerviCare teal rim).
    const hemiLight = new THREE.HemisphereLight(0xfbeee3, 0x0b2a3c, 0.9);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xffdfc8, 2.55);
    keyLight.position.set(4.8, 5.2, 5.6);
    scene.add(keyLight);

    const tealRimLight = new THREE.DirectionalLight(0x3de0d2, 2.25);
    tealRimLight.position.set(-5.4, 1.8, 2.6);
    scene.add(tealRimLight);

    const roseFillLight = new THREE.DirectionalLight(0xe48296, 1.15);
    roseFillLight.position.set(3.2, -3.5, 3.0);
    scene.add(roseFillLight);

    const backLight = new THREE.DirectionalLight(0x13a89e, 1.45);
    backLight.position.set(0, 2.5, -5.5);
    scene.add(backLight);

    // Track disposable resources.
    const disposables: Array<{ dispose: () => void }> = [];

    // Shared sculptural PBR materials (distinct roughness & metalness contrast).
    const uterusMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#f0d4cf'),
      roughness: 0.24,
      metalness: 0.08,
      clearcoat: 0.92,
      clearcoatRoughness: 0.16,
      sheen: 0.72,
      sheenRoughness: 0.45,
      sheenColor: new THREE.Color('#5ee3d8'),
      iridescence: 0.35,
      iridescenceIOR: 1.32,
      emissive: new THREE.Color('#16384d'),
      emissiveIntensity: 0.18,
    });
    const tubeMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#dfa09c'),
      roughness: 0.36,
      metalness: 0.06,
      clearcoat: 0.58,
      clearcoatRoughness: 0.22,
      sheen: 0.5,
      sheenColor: new THREE.Color('#ffd8d0'),
      emissive: new THREE.Color('#28121b'),
      emissiveIntensity: 0.16,
    });
    const ovaryMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#f7ece6'),
      roughness: 0.16,
      metalness: 0.14,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
      iridescence: 0.42,
      iridescenceIOR: 1.36,
      emissive: new THREE.Color('#0c3b40'),
      emissiveIntensity: 0.16,
    });
    const ligamentMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#b4dcd8'),
      roughness: 0.55,
      metalness: 0.12,
      transparent: true,
      opacity: 0.55,
    });
    const accentMetalMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#13A89E'),
      roughness: 0.22,
      metalness: 0.85,
      emissive: new THREE.Color('#0e6b65'),
      emissiveIntensity: 0.28,
    });
    const roseRingMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#f1b98a'),
      roughness: 0.26,
      metalness: 0.82,
      transparent: true,
      opacity: 0.55,
    });
    const wireframeMat = new THREE.MeshBasicMaterial({
      color: 0x5ee3d8,
      wireframe: true,
      transparent: true,
      opacity: 0.08,
      depthWrite: false,
    });
    const cervicalCoreMat = new THREE.MeshBasicMaterial({
      color: 0x5ee3d8,
      transparent: true,
      opacity: 0.65,
    });
    const cervicalHaloMat = new THREE.MeshBasicMaterial({
      color: 0x13a89e,
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide,
      depthWrite: false,
    });

    disposables.push(
      uterusMat,
      tubeMat,
      ovaryMat,
      ligamentMat,
      accentMetalMat,
      roseRingMat,
      wireframeMat,
      cervicalCoreMat,
      cervicalHaloMat
    );

    // Master hero assembly.
    const heroGroup = new THREE.Group();
    scene.add(heroGroup);

    const anatomyGroup = new THREE.Group();
    heroGroup.add(anatomyGroup);

    // 1. Central Uterus & Cervix body.
    const uterusGeo = buildUterusGeometry();
    disposables.push(uterusGeo);
    const uterusMesh = new THREE.Mesh(uterusGeo, uterusMat);
    anatomyGroup.add(uterusMesh);

    // Delicate scientific wireframe overlay floating just above the sculptural uterus.
    const uterusWire = new THREE.Mesh(uterusGeo, wireframeMat);
    uterusWire.scale.setScalar(1.032);
    anatomyGroup.add(uterusWire);

    // 2. Subtle glowing Cervical Screening focus ring hugging the cervix/os region.
    const cervixRingGeo = new THREE.TorusGeometry(0.56, 0.018, 16, 72);
    disposables.push(cervixRingGeo);
    const cervixRing = new THREE.Mesh(cervixRingGeo, accentMetalMat);
    cervixRing.position.set(0, -0.88, 0);
    cervixRing.rotation.x = Math.PI / 2 - 0.14;
    anatomyGroup.add(cervixRing);

    const cervixWaveGeo = new THREE.RingGeometry(0.62, 0.88, 64);
    disposables.push(cervixWaveGeo);
    const cervixWave = new THREE.Mesh(cervixWaveGeo, cervicalHaloMat);
    cervixWave.position.set(0, -0.88, 0);
    cervixWave.rotation.x = Math.PI / 2 - 0.14;
    anatomyGroup.add(cervixWave);

    // Subtle cervical os highlight beacon dot (static core glowing softly).
    const osGeo = new THREE.SphereGeometry(0.085, 20, 20);
    disposables.push(osGeo);
    const osDot = new THREE.Mesh(osGeo, cervicalCoreMat);
    osDot.position.set(0, -0.94, 0.28);
    anatomyGroup.add(osDot);

    // 3. Paired Fallopian Tubes, Fimbriae, Ovaries & Ligaments (left & right mirrored).
    const ovaryGeo = buildOvaryGeometry();
    disposables.push(ovaryGeo);

    [-1, 1].forEach((side) => {
      // Sweeping organic fallopian tube arching up, out, slightly back, then curling down.
      const tubeCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.72, 1.02, 0.0),
        new THREE.Vector3(side * 1.28, 1.26, -0.05),
        new THREE.Vector3(side * 1.98, 1.32, -0.22),
        new THREE.Vector3(side * 2.52, 1.06, -0.34),
        new THREE.Vector3(side * 2.66, 0.56, -0.18),
        new THREE.Vector3(side * 2.40, 0.24, 0.06),
      ]);
      const tubeGeo = buildTaperedTube(
        tubeCurve,
        48,
        20,
        (t) => THREE.MathUtils.lerp(0.075, 0.165, Math.pow(t, 1.2)) + Math.sin(t * Math.PI) * 0.025
      );
      disposables.push(tubeGeo);
      const tubeMesh = new THREE.Mesh(tubeGeo, tubeMat);
      anatomyGroup.add(tubeMesh);

      // Subtle wireframe companion on fallopian tube.
      const tubeWire = new THREE.Mesh(tubeGeo, wireframeMat);
      tubeWire.scale.setScalar(1.03);
      anatomyGroup.add(tubeWire);

      // Delicate Fimbriae fronds embracing the ovary.
      const endPt = new THREE.Vector3(side * 2.38, 0.24, 0.06);
      for (let f = 0; f < 7; f++) {
        const angle = (f / 6) * Math.PI * 1.15 - Math.PI * 0.35;
        const frondCurve = new THREE.CatmullRomCurve3([
          endPt.clone(),
          new THREE.Vector3(
            endPt.x - side * (0.12 + Math.cos(angle) * 0.18),
            endPt.y - 0.18 - Math.sin(angle) * 0.08,
            endPt.z + Math.sin(angle) * 0.22
          ),
          new THREE.Vector3(
            endPt.x - side * (0.34 + Math.cos(angle) * 0.22),
            endPt.y - 0.32 - Math.abs(Math.sin(angle)) * 0.14,
            endPt.z + Math.sin(angle) * 0.32
          ),
        ]);
        const frondGeo = buildTaperedTube(frondCurve, 12, 8, (t) =>
          THREE.MathUtils.lerp(0.048, 0.012, t)
        );
        disposables.push(frondGeo);
        const frondMesh = new THREE.Mesh(frondGeo, tubeMat);
        anatomyGroup.add(frondMesh);
      }

      // Sculpted pearl Ovary nested beneath the fallopian arch.
      const ovaryMesh = new THREE.Mesh(ovaryGeo, ovaryMat);
      ovaryMesh.position.set(side * 1.98, 0.04, 0.16);
      ovaryMesh.rotation.set(0.18, side * -0.25, side * 0.22);
      anatomyGroup.add(ovaryMesh);

      const ovaryWire = new THREE.Mesh(ovaryGeo, wireframeMat);
      ovaryWire.position.copy(ovaryMesh.position);
      ovaryWire.rotation.copy(ovaryMesh.rotation);
      ovaryWire.scale.setScalar(1.06);
      anatomyGroup.add(ovaryWire);

      // Ovarian ligament joining ovary cleanly to the lateral uterus wall.
      const ligCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.85, 0.62, 0.02),
        new THREE.Vector3(side * 1.32, 0.34, 0.10),
        new THREE.Vector3(side * 1.72, 0.14, 0.14),
      ]);
      const ligGeo = buildTaperedTube(ligCurve, 20, 10, () => 0.036);
      disposables.push(ligGeo);
      const ligMesh = new THREE.Mesh(ligGeo, ligamentMat);
      anatomyGroup.add(ligMesh);
    });

    // 4. Sweeping Outer Orbital Halos framing the 3D uterus in deep space.
    const outerRingGeo = new THREE.TorusGeometry(3.45, 0.014, 14, 128);
    const innerRingGeo = new THREE.TorusGeometry(2.92, 0.01, 12, 112);
    disposables.push(outerRingGeo, innerRingGeo);

    const outerRing = new THREE.Mesh(outerRingGeo, roseRingMat);
    outerRing.rotation.set(1.18, 0.26, -0.18);
    outerRing.position.set(0, -0.05, -0.35);
    heroGroup.add(outerRing);

    const innerRing = new THREE.Mesh(innerRingGeo, accentMetalMat);
    innerRing.rotation.set(0.92, -0.44, 0.24);
    innerRing.position.set(0, 0.02, -0.2);
    heroGroup.add(innerRing);

    // 5. Floating Cellular Bioluminescent Particles.
    const particleCount = 160;
    const pPositions = new Float32Array(particleCount * 3);
    const pScales = new Float32Array(particleCount);
    const pPhases = new Float32Array(particleCount);
    for (let i = 0; i < particleCount; i++) {
      pPositions[i * 3] = (Math.random() - 0.5) * 12.2;
      pPositions[i * 3 + 1] = (Math.random() - 0.5) * 7.6;
      pPositions[i * 3 + 2] = (Math.random() - 0.5) * 5.0 - 0.6;
      pScales[i] = 0.45 + Math.random() * 1.1;
      pPhases[i] = Math.random();
    }
    const particleGeo = new THREE.BufferGeometry();
    particleGeo.setAttribute('position', new THREE.BufferAttribute(pPositions, 3));
    particleGeo.setAttribute('aScale', new THREE.BufferAttribute(pScales, 1));
    particleGeo.setAttribute('aPhase', new THREE.BufferAttribute(pPhases, 1));
    const particleMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: pixelRatio },
        uColorTeal: { value: new THREE.Color('#3de0d2') },
        uColorPearl: { value: new THREE.Color('#fbeee3') },
        uColorRose: { value: new THREE.Color('#f1b98a') },
      },
      vertexShader: PARTICLE_VERTEX_SHADER,
      fragmentShader: PARTICLE_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    disposables.push(particleGeo, particleMat);
    const particles = new THREE.Points(particleGeo, particleMat);
    particles.frustumCulled = false;
    scene.add(particles);

    // Responsive camera framing for desktop, tablet, and mobile.
    const applyLayout = (w: number, h: number) => {
      const aspect = w / Math.max(h, 1);
      camera.aspect = aspect;
      if (aspect < 0.78) {
        // Portrait phone: centered cleanly high behind the hero composition.
        camera.position.set(0, 0.05, 10.6);
        heroGroup.position.set(0, 0.92, 0);
        heroGroup.scale.setScalar(0.84);
      } else if (aspect < 1.2) {
        camera.position.set(0, 0.1, 9.2);
        heroGroup.position.set(0.35, 0.55, 0);
        heroGroup.scale.setScalar(0.92);
      } else {
        // Desktop widescreen: shifted slightly right for dramatic interplay with headline.
        camera.position.set(0, 0.1, 7.85);
        heroGroup.position.set(1.25, 0.36, 0);
        heroGroup.scale.setScalar(1.04);
      }
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    };
    applyLayout(width, height);

    // Smooth mouse/touch parallax state.
    const pointerTarget = { x: 0, y: 0 };
    const pointerCurrent = { x: 0, y: 0 };
    const onPointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      pointerTarget.x = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      pointerTarget.y = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    };
    const onPointerLeave = () => {
      pointerTarget.x = 0;
      pointerTarget.y = 0;
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerleave', onPointerLeave, { passive: true });

    const onResize = () => {
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      applyLayout(w, h);
      if (prefersReduced) renderer.render(scene, camera);
    };
    const resizeObserver = new ResizeObserver(onResize);
    resizeObserver.observe(container);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    let disposed = false;
    let frameId = 0;
    let lastTime = performance.now();
    let elapsed = 0;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || typeof gl.fenceSync !== 'function') {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const delta = Math.min((now - lastTime) * 0.001, 0.08);
      lastTime = now;
      elapsed += delta;

      pointerCurrent.x = THREE.MathUtils.damp(pointerCurrent.x, pointerTarget.x, 3.0, delta);
      pointerCurrent.y = THREE.MathUtils.damp(pointerCurrent.y, pointerTarget.y, 3.0, delta);

      // Graceful full-depth 3D rotation + gentle breathing bob.
      anatomyGroup.rotation.y = elapsed * 0.28 + pointerCurrent.x * 0.45;
      anatomyGroup.rotation.x = Math.sin(elapsed * 0.22) * 0.12 + pointerCurrent.y * 0.22;
      anatomyGroup.rotation.z = Math.cos(elapsed * 0.18) * 0.05;
      anatomyGroup.position.y = Math.sin(elapsed * 0.55) * 0.14;

      // Subtle living shimmer on cervical halo ring.
      const waveScale = 1 + 0.18 * (0.5 + 0.5 * Math.sin(elapsed * 1.4));
      cervixWave.scale.setScalar(waveScale);
      cervicalHaloMat.opacity = 0.14 + 0.16 * (0.5 + 0.5 * Math.cos(elapsed * 1.4));

      // Counter-rotating orbital halos.
      outerRing.rotation.z += delta * 0.08;
      outerRing.rotation.y += delta * 0.04;
      innerRing.rotation.z -= delta * 0.11;
      innerRing.rotation.x += delta * 0.05;

      particleMat.uniforms.uTime.value = elapsed;

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = window.requestAnimationFrame(tick);
      }
    };

    if (prefersReduced) {
      anatomyGroup.rotation.y = -0.35;
      renderer.render(scene, camera);
    } else {
      frameId = window.requestAnimationFrame(tick);
    }

    return () => {
      disposed = true;
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      resizeObserver.disconnect();
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerleave', onPointerLeave);
      disposables.forEach((d) => d.dispose());
      envTarget.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  if (webglFailed && fallbackImageSrc) {
    return (
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        <img
          src={fallbackImageSrc}
          alt=""
          referrerPolicy="no-referrer"
          className="h-full w-full object-contain object-center opacity-22 mix-blend-screen invert hue-rotate-180 lg:object-[68%_45%]"
        />
      </div>
    );
  }

  return (
    <div
      ref={mountRef}
      className="pointer-events-none absolute inset-0 overflow-hidden"
      aria-hidden="true"
    />
  );
}
