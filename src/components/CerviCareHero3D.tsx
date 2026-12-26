import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  createBroadLigamentGeometry,
  createOrganicSurfaceTexture,
  createOvaryGeometry,
  createUterusBodyGeometry,
  createVaginalCanalGeometry,
  createVariableRadiusTube,
} from './uterusGeometry.ts';

interface CerviCareHero3DProps {
  imageSrc?: string;
}

const PARTICLE_VERTEX_SHADER = `
  attribute float aScale;
  attribute float aPhase;
  uniform float uTime;
  uniform float uPixelRatio;
  varying float vAlpha;

  void main() {
    vec3 p = position;
    p.y += mod(uTime * (0.09 + aScale * 0.05) + aPhase * 8.0, 7.6) - 3.8;
    p.x += sin(uTime * 0.34 + aPhase * 6.2831) * 0.18;
    p.z += cos(uTime * 0.27 + aPhase * 4.1) * 0.14;

    vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    gl_PointSize = clamp((aScale * 22.0 * uPixelRatio) / max(-mvPosition.z, 1.0), 1.5, 10.5);

    float fadeY = smoothstep(-3.8, -2.2, p.y) * smoothstep(3.8, 2.1, p.y);
    vAlpha = fadeY * (0.24 + 0.48 * (0.5 + 0.5 * sin(uTime * 0.9 + aPhase * 12.0)));
  }
`;

const PARTICLE_FRAGMENT_SHADER = `
  uniform vec3 uColorWarm;
  uniform vec3 uColorPearl;
  varying float vAlpha;

  void main() {
    float d = length(gl_PointCoord - vec2(0.5));
    if (d > 0.5) discard;
    float glow = pow(1.0 - d * 2.0, 2.2);
    vec3 col = mix(uColorWarm, uColorPearl, glow * 0.55);
    gl_FragColor = vec4(col, glow * vAlpha);
  }
`;

// Reusable animation math helpers (zero allocations inside render loop).
const _vec3 = new THREE.Vector3();

/**
 * Adds a subtle, animated warm-apricot & medical-teal rim/subsurface glow
 * wave onto a standard PBR material via onBeforeCompile.
 */
function attachSubsurfaceSweep(
  material: THREE.MeshPhysicalMaterial,
  uniforms: { uTime: { value: number } },
  tintHex: string,
  strength: number,
) {
  const tint = new THREE.Color(tintHex);
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = uniforms.uTime;
    shader.uniforms.uSweepColor = { value: tint };
    shader.uniforms.uSweepStrength = { value: strength };

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vObjPos;`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vObjPos = position;`,
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float uTime;
        uniform vec3 uSweepColor;
        uniform float uSweepStrength;
        varying vec3 vObjPos;`,
      )
      .replace(
        '#include <opaque_fragment>',
        `
        vec3 _n = normalize(normal);
        vec3 _v = normalize(vViewPosition);
        float _fres = pow(1.0 - max(dot(_n, _v), 0.0), 2.6);
        float _wave = sin(vObjPos.y * 2.4 - uTime * 0.95 + vObjPos.x * 0.9) * 0.5 + 0.5;
        float _band = smoothstep(0.55, 1.0, _wave);
        outgoingLight += uSweepColor * (_fres * 0.45 + _band * 0.14) * uSweepStrength;
        #include <opaque_fragment>
        `,
      );
  };
}

export function CerviCareHero3D(_props: CerviCareHero3DProps) {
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
    renderer.toneMappingExposure = 1.15;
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
    camera.position.set(0, 0.08, 7.6);
    renderer.setSize(width, height, false);

    // Balanced warm/cool studio 3-point lighting rig + environment reflections.
    const hemiLight = new THREE.HemisphereLight(0xfbeee3, 0x3a1c10, 0.85);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xffd7b0, 2.5);
    keyLight.position.set(4.8, 5.2, 5.4);
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xf2a57a, 0.85);
    fillLight.position.set(-4.2, -1.6, 4.0);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0x5ee3d8, 1.35);
    rimLight.position.set(-5.0, 2.2, -3.6);
    scene.add(rimLight);

    const backWarm = new THREE.DirectionalLight(0xff8e47, 1.15);
    backWarm.position.set(3.2, -2.5, -4.2);
    scene.add(backWarm);

    // Track disposable resources for clean unmount.
    const geometries: THREE.BufferGeometry[] = [];
    const materials: THREE.Material[] = [];
    const sharedUniforms = { uTime: { value: 0 } };

    // Tactile procedural organic bump map.
    const bumpTex = createOrganicSurfaceTexture();
    bumpTex.anisotropy = renderer.capabilities.getMaxAnisotropy();

    // Root hero composite group.
    const heroGroup = new THREE.Group();
    scene.add(heroGroup);

    // Inner anatomy assembly (gently breathes).
    const uterusGroup = new THREE.Group();
    heroGroup.add(uterusGroup);

    // 1. Primary Uterus Body, Fundus & Cervix — sculpted rose-pearl porcelain.
    const uterusMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#df9988'),
      emissive: new THREE.Color('#42160c'),
      emissiveIntensity: 0.32,
      roughness: 0.34,
      metalness: 0.04,
      clearcoat: 0.68,
      clearcoatRoughness: 0.24,
      sheen: 0.72,
      sheenColor: new THREE.Color('#fbeee3'),
      sheenRoughness: 0.42,
      iridescence: 0.24,
      iridescenceIOR: 1.32,
      bumpMap: bumpTex,
      bumpScale: 0.018,
    });
    attachSubsurfaceSweep(uterusMat, sharedUniforms, '#f1b98a', 0.9);
    materials.push(uterusMat);

    const uterusGeo = createUterusBodyGeometry(72, 64);
    geometries.push(uterusGeo);
    const uterusMesh = new THREE.Mesh(uterusGeo, uterusMat);
    uterusGroup.add(uterusMesh);

    // 2. Outer Frosted Translucent Glass Aura Shell for modern 3D editorial depth.
    const auraMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#fbeee3'),
      roughness: 0.22,
      metalness: 0.0,
      transparent: true,
      opacity: 0.11,
      clearcoat: 1.0,
      clearcoatRoughness: 0.1,
      iridescence: 0.55,
      iridescenceIOR: 1.35,
      depthWrite: false,
      side: THREE.FrontSide,
    });
    materials.push(auraMat);
    const auraMesh = new THREE.Mesh(uterusGeo, auraMat);
    auraMesh.scale.set(1.045, 1.03, 1.08);
    auraMesh.renderOrder = 3;
    uterusGroup.add(auraMesh);

    // 3. Delicate Vaginal Canal Collar / Fornix Sleeve (distinct matte-frosted rose).
    const canalMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#b66a60'),
      emissive: new THREE.Color('#2b0e09'),
      emissiveIntensity: 0.26,
      roughness: 0.62,
      metalness: 0.02,
      transparent: true,
      opacity: 0.84,
      sheen: 0.5,
      sheenColor: new THREE.Color('#f1b98a'),
      bumpMap: bumpTex,
      bumpScale: 0.02,
      side: THREE.DoubleSide,
    });
    attachSubsurfaceSweep(canalMat, sharedUniforms, '#5ee3d8', 0.42);
    materials.push(canalMat);

    const canalGeo = createVaginalCanalGeometry(64, 30);
    geometries.push(canalGeo);
    const canalMesh = new THREE.Mesh(canalGeo, canalMat);
    uterusGroup.add(canalMesh);

    // 4. Cervical Care Focus Halo Ring (subtle brushed teal-gold collar orbiting cervix).
    const cervixRingGeo = new THREE.TorusGeometry(0.56, 0.013, 16, 96);
    geometries.push(cervixRingGeo);
    const cervixRingMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#5ee3d8'),
      emissive: new THREE.Color('#13a89e'),
      emissiveIntensity: 0.85,
      metalness: 0.78,
      roughness: 0.22,
      transparent: true,
      opacity: 0.76,
    });
    materials.push(cervixRingMat);
    const cervixRing = new THREE.Mesh(cervixRingGeo, cervixRingMat);
    cervixRing.rotation.x = Math.PI * 0.5;
    cervixRing.scale.set(1.04, 0.86, 1.0);
    cervixRing.position.set(0, -0.78, 0.01);
    uterusGroup.add(cervixRing);

    // 5. Bilateral Fallopian Tubes (smooth variable-radius curves + organic asymmetry).
    const tubeMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#e8a995'),
      emissive: new THREE.Color('#3d160d'),
      emissiveIntensity: 0.25,
      roughness: 0.36,
      metalness: 0.03,
      clearcoat: 0.62,
      clearcoatRoughness: 0.25,
      sheen: 0.65,
      sheenColor: new THREE.Color('#fbeee3'),
      bumpMap: bumpTex,
      bumpScale: 0.014,
      side: THREE.DoubleSide,
    });
    attachSubsurfaceSweep(tubeMat, sharedUniforms, '#f1b98a', 0.72);
    materials.push(tubeMat);

    // 6. Bilateral Ovaries — luminous champagne-pearl finish contrasting against tubes.
    const ovaryMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#f7ebe0'),
      emissive: new THREE.Color('#2c1c12'),
      emissiveIntensity: 0.18,
      roughness: 0.48,
      metalness: 0.04,
      clearcoat: 0.55,
      clearcoatRoughness: 0.3,
      sheen: 0.8,
      sheenColor: new THREE.Color('#f1b98a'),
      iridescence: 0.32,
      bumpMap: bumpTex,
      bumpScale: 0.024,
    });
    attachSubsurfaceSweep(ovaryMat, sharedUniforms, '#f7d5b0', 0.58);
    materials.push(ovaryMat);

    const ovaryGeo = createOvaryGeometry();
    geometries.push(ovaryGeo);

    // 7. Ligament cords (slender silky rose-gold fibrous connectors).
    const ligamentMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#c88b79'),
      roughness: 0.72,
      metalness: 0.08,
      transparent: true,
      opacity: 0.85,
    });
    materials.push(ligamentMat);

    // 8. Broad Ligament translucent organza membranes.
    const membraneMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#f1c8b4'),
      emissive: new THREE.Color('#30140a'),
      emissiveIntensity: 0.22,
      roughness: 0.42,
      metalness: 0.0,
      transparent: true,
      opacity: 0.15,
      iridescence: 0.45,
      iridescenceIOR: 1.33,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    materials.push(membraneMat);

    // Subtle brushed champagne-apricot fimbriae accent material.
    const fimbriaeMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#eca991'),
      emissive: new THREE.Color('#47190c'),
      emissiveIntensity: 0.28,
      roughness: 0.38,
      metalness: 0.02,
      clearcoat: 0.5,
      sheen: 0.7,
      sheenColor: new THREE.Color('#fbeee3'),
    });
    materials.push(fimbriaeMat);

    const sides: Array<1 | -1> = [-1, 1];
    sides.forEach((side) => {
      const asym = side === 1 ? 0.04 : -0.02;

      const tubeCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.78, 0.94, 0.14), // cornual origin tucked inside shoulder
        new THREE.Vector3(side * 1.24, 1.15 + asym, 0.06), // isthmus sweeping outward
        new THREE.Vector3(side * 1.84, 1.22 + asym * 0.5, -0.08), // graceful upper arch
        new THREE.Vector3(side * 2.28, 0.98, -0.18), // ampulla curving back & down
        new THREE.Vector3(side * 2.34, 0.58, -0.1), // curving toward ovary
        new THREE.Vector3(side * 2.12, 0.36, 0.02), // infundibulum opening over ovary
      ]);

      const tubeGeo = createVariableRadiusTube(
        tubeCurve,
        (t) => {
          // Slender intramural isthmus → plump ampulla → flared infundibulum cup.
          if (t < 0.25) return THREE.MathUtils.lerp(0.115, 0.088, t / 0.25);
          if (t < 0.78) return THREE.MathUtils.lerp(0.088, 0.185, (t - 0.25) / 0.53);
          return THREE.MathUtils.lerp(0.185, 0.265, (t - 0.78) / 0.22);
        },
        64,
        28,
      );
      geometries.push(tubeGeo);
      const tubeMesh = new THREE.Mesh(tubeGeo, tubeMat);
      uterusGroup.add(tubeMesh);

      // Ovary positioned gracefully under the infundibulum arch.
      const ovaryCenter = new THREE.Vector3(side * 1.56, 0.32 + asym * 0.4, -0.04);
      const ovaryMesh = new THREE.Mesh(ovaryGeo, ovaryMat);
      ovaryMesh.position.copy(ovaryCenter);
      ovaryMesh.rotation.set(0.18, side * 0.28, side * -0.22);
      uterusGroup.add(ovaryMesh);

      // Fimbriae petal tendrils radiating delicately from the tube mouth toward the ovary.
      const mouthCenter = tubeCurve.getPointAt(0.99);
      const mouthTangent = tubeCurve.getTangentAt(0.99).normalize();
      const perpA = new THREE.Vector3(0, 0, 1).cross(mouthTangent).normalize();
      if (perpA.lengthSq() < 0.01) perpA.set(1, 0, 0);
      const perpB = new THREE.Vector3().crossVectors(mouthTangent, perpA).normalize();

      const petalCount = 11;
      for (let i = 0; i < petalCount; i++) {
        const ang = (i / petalCount) * Math.PI * 2;
        const dir = new THREE.Vector3()
          .addScaledVector(perpA, Math.cos(ang))
          .addScaledVector(perpB, Math.sin(ang));
        const p0 = mouthCenter.clone().addScaledVector(dir, 0.18);
        const p1 = p0
          .clone()
          .addScaledVector(mouthTangent, 0.16)
          .addScaledVector(dir, 0.1 + (i % 2) * 0.05);
        const p2 = p1
          .clone()
          .add(new THREE.Vector3(-side * 0.09, -0.06, 0.02))
          .addScaledVector(dir, 0.04);
        // Gently hug the lateral ovary edge on inner-facing petals.
        if (i % 3 === 0) {
          _vec3.copy(ovaryCenter).sub(p2).multiplyScalar(0.32);
          p2.add(_vec3);
        }
        const fCurve = new THREE.CatmullRomCurve3([p0, p1, p2]);
        const fGeo = createVariableRadiusTube(
          fCurve,
          (t) => THREE.MathUtils.lerp(0.046, 0.013, t),
          14,
          10,
        );
        geometries.push(fGeo);
        uterusGroup.add(new THREE.Mesh(fGeo, fimbriaeMat));
      }

      // Ovarian ligament joining medial ovary pole smoothly to lateral uterus.
      const ligCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.72, 0.62, 0.08),
        new THREE.Vector3(side * 1.0, 0.48, 0.0),
        new THREE.Vector3(side * 1.24, 0.36 + asym * 0.3, -0.03),
      ]);
      const ligGeo = new THREE.TubeGeometry(ligCurve, 22, 0.032, 12, false);
      geometries.push(ligGeo);
      uterusGroup.add(new THREE.Mesh(ligGeo, ligamentMat));

      // Delicate broad ligament translucent veil.
      const veilGeo = createBroadLigamentGeometry(side, tubeCurve, 28, 12);
      geometries.push(veilGeo);
      const veilMesh = new THREE.Mesh(veilGeo, membraneMat);
      veilMesh.renderOrder = 2;
      uterusGroup.add(veilMesh);
    });

    // Subtle delicate anatomical wireframe meridian behind the model for biotech elegance.
    const haloRingOuterGeo = new THREE.TorusGeometry(3.25, 0.015, 16, 128);
    geometries.push(haloRingOuterGeo);
    const haloRingOuterMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#f1b98a'),
      metalness: 0.88,
      roughness: 0.22,
      transparent: true,
      opacity: 0.44,
    });
    materials.push(haloRingOuterMat);
    const ringOuter = new THREE.Mesh(haloRingOuterGeo, haloRingOuterMat);
    ringOuter.rotation.set(1.16, 0.32, 0.16);
    ringOuter.position.set(0, 0.12, -0.25);
    heroGroup.add(ringOuter);

    const haloRingInnerGeo = new THREE.TorusGeometry(2.58, 0.01, 14, 112);
    geometries.push(haloRingInnerGeo);
    const haloRingInnerMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#5ee3d8'),
      metalness: 0.72,
      roughness: 0.28,
      transparent: true,
      opacity: 0.28,
    });
    materials.push(haloRingInnerMat);
    const ringInner = new THREE.Mesh(haloRingInnerGeo, haloRingInnerMat);
    ringInner.rotation.set(0.82, -0.48, -0.22);
    ringInner.position.set(0, 0.12, -0.1);
    heroGroup.add(ringInner);

    // Floating warm-apricot & pearl cellular light particles.
    const particleCount = 150;
    const pPositions = new Float32Array(particleCount * 3);
    const pScales = new Float32Array(particleCount);
    const pPhases = new Float32Array(particleCount);
    for (let i = 0; i < particleCount; i++) {
      pPositions[i * 3] = (Math.random() - 0.5) * 11.8;
      pPositions[i * 3 + 1] = (Math.random() - 0.5) * 7.6;
      pPositions[i * 3 + 2] = (Math.random() - 0.5) * 4.8 - 0.6;
      pScales[i] = 0.45 + Math.random() * 1.15;
      pPhases[i] = Math.random();
    }
    const particleGeo = new THREE.BufferGeometry();
    particleGeo.setAttribute('position', new THREE.BufferAttribute(pPositions, 3));
    particleGeo.setAttribute('aScale', new THREE.BufferAttribute(pScales, 1));
    particleGeo.setAttribute('aPhase', new THREE.BufferAttribute(pPhases, 1));
    geometries.push(particleGeo);

    const particleMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: pixelRatio },
        uColorWarm: { value: new THREE.Color('#f1b98a') },
        uColorPearl: { value: new THREE.Color('#fbeee3') },
      },
      vertexShader: PARTICLE_VERTEX_SHADER,
      fragmentShader: PARTICLE_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    materials.push(particleMat);
    const particles = new THREE.Points(particleGeo, particleMat);
    particles.frustumCulled = false;
    scene.add(particles);

    // Responsive framing so the 3D uterus balances beautifully behind the headline.
    const applyLayout = (w: number, h: number) => {
      const aspect = w / Math.max(h, 1);
      camera.aspect = aspect;
      if (aspect < 0.85) {
        camera.position.z = 9.4;
        heroGroup.position.set(0.0, 0.72, 0);
        heroGroup.scale.setScalar(0.84);
      } else if (aspect < 1.25) {
        camera.position.z = 8.1;
        heroGroup.position.set(0.55, 0.42, 0);
        heroGroup.scale.setScalar(0.95);
      } else {
        camera.position.z = 7.35;
        heroGroup.position.set(1.22, 0.34, 0);
        heroGroup.scale.setScalar(1.06);
      }
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    };
    applyLayout(width, height);

    // Subtle entrance fade.
    heroGroup.scale.multiplyScalar(1);

    // Pointer parallax state (mouse & touch).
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

    let frameId = 0;
    let disposed = false;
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

      pointerCurrent.x = THREE.MathUtils.damp(pointerCurrent.x, pointerTarget.x, 3.2, delta);
      pointerCurrent.y = THREE.MathUtils.damp(pointerCurrent.y, pointerTarget.y, 3.2, delta);

      // Show off real 3D sculptural volume with graceful slow turntable sway & pointer parallax.
      heroGroup.rotation.y = Math.sin(elapsed * 0.28) * 0.38 - 0.16 + pointerCurrent.x * 0.34;
      heroGroup.rotation.x = Math.cos(elapsed * 0.2) * 0.08 + 0.06 + pointerCurrent.y * 0.16;
      heroGroup.rotation.z = Math.sin(elapsed * 0.16) * 0.045;

      // Subtle living breathing motion across the anatomy.
      const breath = 1 + Math.sin(elapsed * 1.1) * 0.016;
      uterusGroup.scale.set(breath, 1 + Math.cos(elapsed * 1.1) * 0.012, breath);
      uterusGroup.position.y = Math.sin(elapsed * 0.6) * 0.06;

      // Delicate glowing pulse along the cervical care focus ring.
      cervixRingMat.emissiveIntensity = 0.65 + Math.sin(elapsed * 1.6) * 0.25;
      cervixRing.rotation.z += delta * 0.2;

      ringOuter.rotation.z += delta * 0.08;
      ringOuter.rotation.y += delta * 0.035;
      ringInner.rotation.z -= delta * 0.11;
      ringInner.rotation.x += delta * 0.045;

      sharedUniforms.uTime.value = elapsed;
      particleMat.uniforms.uTime.value = elapsed;

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = window.requestAnimationFrame(tick);
      }
    };

    if (prefersReduced) {
      heroGroup.rotation.set(0.06, -0.22, 0.02);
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
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      bumpTex.dispose();
      envTarget.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  if (webglFailed) {
    return (
      <div
        className="pointer-events-none absolute inset-0 overflow-hidden"
        aria-hidden="true"
        style={{
          background:
            'radial-gradient(ellipse 46% 52% at 62% 44%, rgba(223,153,136,0.28) 0%, rgba(19,168,158,0.12) 48%, rgba(21,10,5,0) 74%)',
        }}
      />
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
