import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

interface CerviCareHero3DProps {
  imageSrc: string;
}

const RELIEF_VERTEX_SHADER = `
  uniform sampler2D uMap;
  uniform vec2 uTexel;
  uniform float uTime;
  uniform float uReveal;
  uniform float uReliefDepth;

  varying vec2 vUv;
  varying float vHeight;
  varying float vMask;
  varying vec3 vNormalView;
  varying vec3 vViewPos;
  varying float vCrackPulse;

  float sampleTissueMask(vec2 uv) {
    vec3 c = texture2D(uMap, clamp(uv, 0.0, 1.0)).rgb;
    float maxC = max(c.r, max(c.g, c.b));
    float minC = min(c.r, min(c.g, c.b));
    float sat = maxC - minC;
    // Isolate warm coral/pink/amber tissue from white canvas and neutral black text labels.
    float warm = clamp((c.r - min(c.g, c.b)) * 2.1, 0.0, 1.0);
    float notWhite = smoothstep(0.99, 0.78, minC);
    float colored = smoothstep(0.055, 0.2, sat);
    float tissue = colored * notWhite * smoothstep(0.08, 0.35, warm + sat * 0.6);

    // Suppress far-outer label margins while preserving the full central anatomy + inset.
    vec2 p = uv - vec2(0.5, 0.5);
    float edgeFade = smoothstep(0.52, 0.41, length(p * vec2(1.0, 1.05)));
    // Softly suppress the top "Cervical Cancer" title band and bottom-left logo corner.
    float topMask = smoothstep(0.91, 0.80, uv.y);
    float bottomLeftMask = 1.0 - smoothstep(0.32, 0.14, length((uv - vec2(0.09, 0.09)) * vec2(1.1, 1.0)));

    return clamp(tissue * edgeFade * topMask * bottomLeftMask, 0.0, 1.0);
  }

  float sampleHeight(vec2 uv) {
    vec3 c = texture2D(uMap, clamp(uv, 0.0, 1.0)).rgb;
    float lum = dot(c, vec3(0.299, 0.587, 0.114));
    float mask = sampleTissueMask(uv);
    // Brighter pink/peach inner tissue rises higher for a plump organic 3D sculpt.
    float contour = pow(clamp(1.0 - abs(lum - 0.62) * 1.4, 0.0, 1.0), 1.3);
    float bulge = smoothstep(0.0, 0.6, mask) * (0.55 + 0.45 * contour);
    return bulge * mask;
  }

  void main() {
    vUv = uv;
    float mask = sampleTissueMask(uv);
    float h = sampleHeight(uv);

    // Diagonal sweep creating subtle micro-lift along the glowing crack wave.
    float diag = (uv.x * 0.72 + (1.0 - uv.y) * 0.62);
    float waveFront = mix(-0.22, 1.42, uReveal);
    float dist = abs(diag - waveFront);
    float pulse = exp(-dist * dist * 46.0) * mask;
    vCrackPulse = pulse;

    // Gentle organic breathing wave across the 3D relief.
    float breath = sin(uv.x * 6.0 + uTime * 0.65) * cos(uv.y * 5.0 - uTime * 0.48) * 0.055 * mask;
    vec3 pos = position;
    pos.z += h * uReliefDepth + breath + pulse * 0.14;

    // Subtle 3D ribbon curvature so rotating reveals deep parallax.
    pos.z -= (pow(uv.x - 0.5, 2.0) + pow(uv.y - 0.5, 2.0)) * 0.85;

    // Finite-difference normal from the heightfield for crisp 3D shading.
    float stepUv = 0.008;
    float hL = sampleHeight(uv - vec2(stepUv, 0.0));
    float hR = sampleHeight(uv + vec2(stepUv, 0.0));
    float hD = sampleHeight(uv - vec2(0.0, stepUv));
    float hU = sampleHeight(uv + vec2(0.0, stepUv));
    vec3 nObj = normalize(vec3((hL - hR) * uReliefDepth * 14.0, (hD - hU) * uReliefDepth * 14.0, 1.0));

    vHeight = h;
    vMask = mask;
    vNormalView = normalize(normalMatrix * nObj);

    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    vViewPos = -mvPosition.xyz;
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const RELIEF_FRAGMENT_SHADER = `
  uniform sampler2D uMap;
  uniform vec2 uTexel;
  uniform float uTime;
  uniform float uReveal;
  uniform float uMasterFade;

  varying vec2 vUv;
  varying float vHeight;
  varying float vMask;
  varying vec3 vNormalView;
  varying vec3 vViewPos;
  varying float vCrackPulse;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 4; i++) {
      v += a * noise(p);
      p *= 2.05;
      a *= 0.5;
    }
    return v;
  }

  // Subtle honeycomb micro-texture for the smoky obsidian shell.
  float honeycomb(vec2 p) {
    p *= vec2(44.0, 38.0);
    vec2 r = vec2(1.0, 1.732);
    vec2 h = r * 0.5;
    vec2 a = mod(p, r) - h;
    vec2 b = mod(p - h, r) - h;
    vec2 g = dot(a, a) < dot(b, b) ? a : b;
    float d = length(g);
    return smoothstep(0.18, 0.44, d);
  }

  void main() {
    vec3 raw = texture2D(uMap, vUv).rgb;
    float alphaBase = smoothstep(0.04, 0.28, vMask);
    if (alphaBase < 0.01) discard;

    // Fine per-pixel bump normal from luminance for tactile cellular skin.
    float lL = dot(texture2D(uMap, vUv - vec2(uTexel.x * 2.0, 0.0)).rgb, vec3(0.299, 0.587, 0.114));
    float lR = dot(texture2D(uMap, vUv + vec2(uTexel.x * 2.0, 0.0)).rgb, vec3(0.299, 0.587, 0.114));
    float lD = dot(texture2D(uMap, vUv - vec2(0.0, uTexel.y * 2.0)).rgb, vec3(0.299, 0.587, 0.114));
    float lU = dot(texture2D(uMap, vUv + vec2(0.0, uTexel.y * 2.0)).rgb, vec3(0.299, 0.587, 0.114));

    vec3 n = normalize(vNormalView + vec3((lL - lR) * 2.2, (lD - lU) * 2.2, 0.0));
    vec3 viewDir = normalize(vViewPos);

    // Warm key, cool medical rim, and intense molten Fresnel rim.
    vec3 keyDir = normalize(vec3(0.65, 0.55, 0.8));
    vec3 rimDir = normalize(vec3(-0.75, 0.35, 0.45));
    float diff = max(dot(n, keyDir), 0.0);
    float diffRim = max(dot(n, rimDir), 0.0);
    float fresnel = pow(1.0 - max(dot(viewDir, n), 0.0), 2.5);
    vec3 halfKey = normalize(keyDir + viewDir);
    float spec = pow(max(dot(n, halfKey), 0.0), 34.0);

    // Fracture sweep from top-left to bottom-right with organic crack distortion.
    float warp = fbm(vUv * 8.5 + vec2(uTime * 0.05, -uTime * 0.04));
    float diag = (vUv.x * 0.72 + (1.0 - vUv.y) * 0.62) + (warp - 0.5) * 0.24;
    float front = mix(-0.22, 1.42, uReveal);

    // 1.0 behind the fracture = glossy pearl core; 0.0 ahead = smoky obsidian shell.
    float revealed = smoothstep(front + 0.035, front - 0.045, diag);

    // Glowing molten crack seam right along the moving edge.
    float crackBand = smoothstep(0.095, 0.0, abs(diag - front));
    float vein = pow(1.0 - abs(fbm(vUv * 18.0 + uTime * 0.08) * 2.0 - 1.0), 3.0);
    float crackGlow = clamp(crackBand * (0.65 + vein * 1.4) + vCrackPulse * 0.85, 0.0, 1.0);

    // Smoky black honeycomb shell palette.
    float hex = honeycomb(vUv);
    vec3 shellBase = mix(vec3(0.055, 0.035, 0.025), vec3(0.11, 0.068, 0.044), hex * 0.7 + diff * 0.45);
    vec3 amberRim = vec3(0.86, 0.34, 0.05) * (fresnel * 1.65 + diffRim * 0.38);
    vec3 shellCol = shellBase + amberRim + raw * vec3(0.24, 0.11, 0.05) * diff;
    shellCol += vec3(0.96, 0.68, 0.44) * spec * 0.45;

    // Glossy pearl-cream core subtly retaining soft anatomical rose nuance.
    float lum = dot(raw, vec3(0.299, 0.587, 0.114));
    vec3 roseTint = mix(vec3(0.88, 0.66, 0.58), vec3(0.98, 0.94, 0.90), smoothstep(0.25, 0.85, lum));
    vec3 pearlCol = roseTint * (0.48 + diff * 0.68);
    // Pearl subsurface glow & subtle cool-pearl/teal micro-specular accent.
    pearlCol += vec3(1.0, 0.94, 0.88) * spec * 0.92;
    pearlCol += mix(vec3(0.95, 0.55, 0.25), vec3(0.38, 0.86, 0.82), 0.22) * fresnel * 0.55;

    vec3 color = mix(shellCol, pearlCol, revealed);

    // Fiery orange-apricot glowing fracture seams.
    vec3 emberEdge = mix(vec3(0.96, 0.36, 0.05), vec3(1.0, 0.88, 0.70), pow(crackGlow, 1.5));
    color += emberEdge * crackGlow * 1.45;

    // Subtle global atmospheric warmth at low opacity so foreground headline pops cleanly.
    float edgeSoft = smoothstep(0.04, 0.35, vMask);
    float finalAlpha = clamp(alphaBase * (0.72 + 0.28 * edgeSoft) * uMasterFade, 0.0, 1.0);

    gl_FragColor = vec4(color, finalAlpha);
  }
`;

const PARTICLE_VERTEX_SHADER = `
  attribute float aScale;
  attribute float aPhase;
  uniform float uTime;
  uniform float uPixelRatio;
  varying float vAlpha;

  void main() {
    vec3 p = position;
    p.y += mod(uTime * (0.09 + aScale * 0.06) + aPhase * 8.0, 7.2) - 3.6;
    p.x += sin(uTime * 0.35 + aPhase * 6.2831) * 0.18;
    p.z += cos(uTime * 0.28 + aPhase * 4.1) * 0.14;

    vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    gl_PointSize = clamp((aScale * 22.0 * uPixelRatio) / max(-mvPosition.z, 1.0), 1.5, 11.0);

    float fadeY = smoothstep(-3.6, -2.1, p.y) * smoothstep(3.6, 2.0, p.y);
    vAlpha = fadeY * (0.28 + 0.52 * (0.5 + 0.5 * sin(uTime * 0.9 + aPhase * 12.0)));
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
    vec3 col = mix(uColorWarm, uColorPearl, glow * 0.58);
    gl_FragColor = vec4(col, glow * vAlpha);
  }
`;

export function CerviCareHero3D({ imageSrc }: CerviCareHero3DProps) {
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
    renderer.toneMappingExposure = 1.12;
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
    const camera = new THREE.PerspectiveCamera(42, width / Math.max(height, 1), 0.1, 100);
    camera.position.set(0, 0, 7.6);
    renderer.setSize(width, height, false);

    // Warm/cool studio rig for the surrounding sculpted orbital rings.
    const hemiLight = new THREE.HemisphereLight(0xfbeee3, 0x3a1a0c, 0.75);
    scene.add(hemiLight);
    const keyLight = new THREE.DirectionalLight(0xf1b98a, 2.2);
    keyLight.position.set(4.5, 4.0, 5.0);
    scene.add(keyLight);
    const rimLight = new THREE.DirectionalLight(0x5ee3d8, 0.9);
    rimLight.position.set(-5.0, -2.0, 3.0);
    scene.add(rimLight);

    // Hero composite group.
    const heroGroup = new THREE.Group();
    scene.add(heroGroup);

    // Relief mesh from the user's attached image.
    const reliefGeo = new THREE.PlaneGeometry(6.8, 6.8, 128, 128);
    const reliefUniforms = {
      uMap: { value: null as THREE.Texture | null },
      uTexel: { value: new THREE.Vector2(1 / 512, 1 / 512) },
      uTime: { value: 0 },
      uReveal: { value: 0.18 },
      uReliefDepth: { value: 0.92 },
      uMasterFade: { value: 0 },
    };
    const reliefMat = new THREE.ShaderMaterial({
      uniforms: reliefUniforms,
      vertexShader: RELIEF_VERTEX_SHADER,
      fragmentShader: RELIEF_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: true,
      side: THREE.DoubleSide,
    });
    const reliefMesh = new THREE.Mesh(reliefGeo, reliefMat);
    reliefMesh.position.set(0, 0.12, 0.15);
    heroGroup.add(reliefMesh);

    // Subtle glowing amber wireframe scanning contour behind the relief.
    const wireGeo = new THREE.PlaneGeometry(7.1, 7.1, 24, 24);
    const wireMat = new THREE.MeshBasicMaterial({
      color: 0xc14f09,
      wireframe: true,
      transparent: true,
      opacity: 0.065,
      depthWrite: false,
    });
    const wireMesh = new THREE.Mesh(wireGeo, wireMat);
    wireMesh.position.set(0, 0.1, -0.58);
    heroGroup.add(wireMesh);

    // Sculpted 3D orbital halo rings adding depth parallax & biotech elegance.
    const ringOuterGeo = new THREE.TorusGeometry(3.28, 0.018, 16, 120);
    const ringOuterMat = new THREE.MeshStandardMaterial({
      color: 0xf1b98a,
      metalness: 0.85,
      roughness: 0.25,
      transparent: true,
      opacity: 0.42,
    });
    const ringOuter = new THREE.Mesh(ringOuterGeo, ringOuterMat);
    ringOuter.rotation.set(1.12, 0.34, 0.18);
    ringOuter.position.set(0.1, 0.05, -0.35);
    heroGroup.add(ringOuter);

    const ringInnerGeo = new THREE.TorusGeometry(2.55, 0.012, 14, 108);
    const ringInnerMat = new THREE.MeshStandardMaterial({
      color: 0x5ee3d8,
      metalness: 0.65,
      roughness: 0.3,
      transparent: true,
      opacity: 0.26,
    });
    const ringInner = new THREE.Mesh(ringInnerGeo, ringInnerMat);
    ringInner.rotation.set(0.84, -0.52, -0.25);
    ringInner.position.set(0.1, 0.05, -0.18);
    heroGroup.add(ringInner);

    // Ember / pearl cellular dust particles.
    const particleCount = 150;
    const pPositions = new Float32Array(particleCount * 3);
    const pScales = new Float32Array(particleCount);
    const pPhases = new Float32Array(particleCount);
    for (let i = 0; i < particleCount; i++) {
      pPositions[i * 3] = (Math.random() - 0.5) * 11.5;
      pPositions[i * 3 + 1] = (Math.random() - 0.5) * 7.2;
      pPositions[i * 3 + 2] = (Math.random() - 0.5) * 4.4 - 0.4;
      pScales[i] = 0.45 + Math.random() * 1.15;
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
        uColorWarm: { value: new THREE.Color('#f1b98a') },
        uColorPearl: { value: new THREE.Color('#fbeee3') },
      },
      vertexShader: PARTICLE_VERTEX_SHADER,
      fragmentShader: PARTICLE_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const particles = new THREE.Points(particleGeo, particleMat);
    particles.frustumCulled = false;
    scene.add(particles);

    // Responsive framing helper.
    const applyLayout = (w: number, h: number) => {
      const aspect = w / Math.max(h, 1);
      camera.aspect = aspect;
      if (aspect < 0.85) {
        // Portrait phone / narrow tablet: push camera back & frame cleanly centered-high.
        camera.position.z = 9.8;
        heroGroup.position.set(0.15, 0.55, 0);
        heroGroup.scale.setScalar(0.86);
      } else if (aspect < 1.25) {
        camera.position.z = 8.4;
        heroGroup.position.set(0.45, 0.35, 0);
        heroGroup.scale.setScalar(0.95);
      } else {
        // Desktop widescreen: shift slightly right so 3D anatomy crosses behind the headline.
        camera.position.z = 7.45;
        heroGroup.position.set(1.1, 0.32, 0);
        heroGroup.scale.setScalar(1.06);
      }
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    };
    applyLayout(width, height);

    // Load texture directly from the user's attached local path.
    let loadedTexture: THREE.Texture | null = null;
    let disposed = false;
    let textureReady = false;
    let fadeStartTime = 0;

    const loader = new THREE.TextureLoader();
    loader.load(
      imageSrc,
      (tex) => {
        if (disposed) {
          tex.dispose();
          return;
        }
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
        tex.minFilter = THREE.LinearMipmapLinearFilter;
        tex.magFilter = THREE.LinearFilter;
        tex.generateMipmaps = true;
        loadedTexture = tex;
        reliefUniforms.uMap.value = tex;
        const img = tex.image as HTMLImageElement | undefined;
        if (img && img.width && img.height) {
          reliefUniforms.uTexel.value.set(1 / img.width, 1 / img.height);
        }
        textureReady = true;
        fadeStartTime = performance.now();
        if (prefersReduced) {
          reliefUniforms.uMasterFade.value = 1;
          reliefUniforms.uReveal.value = 0.58;
          renderer.render(scene, camera);
        }
      },
      undefined,
      () => {
        if (!disposed) setWebglFailed(true);
      }
    );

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

    // Animation loop with software WebGL pacing via afterDraw.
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

      // Exponential damping for silky parallax momentum.
      pointerCurrent.x = THREE.MathUtils.damp(pointerCurrent.x, pointerTarget.x, 3.2, delta);
      pointerCurrent.y = THREE.MathUtils.damp(pointerCurrent.y, pointerTarget.y, 3.2, delta);

      // Slow organic screw/orbital drift + pointer tilt.
      heroGroup.rotation.y = Math.sin(elapsed * 0.24) * 0.22 + pointerCurrent.x * 0.24;
      heroGroup.rotation.x = Math.cos(elapsed * 0.19) * 0.09 + pointerCurrent.y * 0.14;
      heroGroup.rotation.z = Math.sin(elapsed * 0.15) * 0.04;

      ringOuter.rotation.z += delta * 0.09;
      ringOuter.rotation.y += delta * 0.04;
      ringInner.rotation.z -= delta * 0.12;
      ringInner.rotation.x += delta * 0.05;

      // 11-second cyclic crack-and-reveal sweep from dark obsidian to luminous pearl core.
      const cycle = (elapsed % 11.0) / 11.0;
      let reveal: number;
      if (cycle < 0.15) {
        reveal = 0.08 + cycle * 0.6;
      } else if (cycle < 0.65) {
        const t = (cycle - 0.15) / 0.5;
        reveal = 0.17 + t * 0.83;
      } else if (cycle < 0.85) {
        reveal = 1.0;
      } else {
        const t = (cycle - 0.85) / 0.15;
        reveal = 1.0 - t * 0.92;
      }

      reliefUniforms.uTime.value = elapsed;
      reliefUniforms.uReveal.value = reveal;
      particleMat.uniforms.uTime.value = elapsed;

      if (textureReady && reliefUniforms.uMasterFade.value < 1) {
        const fadeProgress = Math.min((now - fadeStartTime) / 850, 1);
        reliefUniforms.uMasterFade.value = 1 - Math.pow(1 - fadeProgress, 3);
      }

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = window.requestAnimationFrame(tick);
      }
    };

    if (prefersReduced) {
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
      reliefGeo.dispose();
      reliefMat.dispose();
      wireGeo.dispose();
      wireMat.dispose();
      ringOuterGeo.dispose();
      ringOuterMat.dispose();
      ringInnerGeo.dispose();
      ringInnerMat.dispose();
      particleGeo.dispose();
      particleMat.dispose();
      if (loadedTexture) loadedTexture.dispose();
      envTarget.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [imageSrc]);

  if (webglFailed) {
    return (
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        <img
          src={imageSrc}
          alt=""
          referrerPolicy="no-referrer"
          className="h-full w-full object-contain object-center opacity-28 mix-blend-screen invert hue-rotate-180 lg:object-[68%_45%]"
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
