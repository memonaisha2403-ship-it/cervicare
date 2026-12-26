import * as THREE from 'three';

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function catmullInterp(points: Array<[number, number]>, t: number): number {
  if (t <= points[0][0]) return points[0][1];
  if (t >= points[points.length - 1][0]) return points[points.length - 1][1];
  for (let i = 0; i < points.length - 1; i++) {
    const [t0, v0] = points[i];
    const [t1, v1] = points[i + 1];
    if (t >= t0 && t <= t1) {
      const localT = (t - t0) / (t1 - t0);
      const prev = points[Math.max(0, i - 1)][1];
      const next = points[Math.min(points.length - 1, i + 2)][1];
      // Catmull-Rom spline evaluation for silky anatomical contours.
      const tt = localT * localT;
      const ttt = tt * localT;
      return (
        0.5 *
        (2 * v0 +
          (-prev + v1) * localT +
          (2 * prev - 5 * v0 + 4 * v1 - next) * tt +
          (-prev + 3 * v0 - 3 * v1 + next) * ttt)
      );
    }
  }
  return points[points.length - 1][1];
}

/**
 * Generates an anatomically proportioned, anteroposteriorly flattened
 * 3D uterus body + fundus + cervix geometry with smooth organic contours.
 */
export function createUterusBodyGeometry(
  radialSegments = 72,
  heightSegments = 64,
): THREE.BufferGeometry {
  const rXProfile: Array<[number, number]> = [
    [0.0, 0.0],
    [0.025, 0.2],
    [0.08, 0.34], // rounded cervical tip (ectocervix)
    [0.18, 0.37], // mid cervix
    [0.29, 0.33], // cervical narrowing
    [0.37, 0.31], // isthmus (distinct graceful waist)
    [0.48, 0.45], // lower uterine body
    [0.62, 0.67], // mid uterine body
    [0.75, 0.88], // upper body widening toward cornua
    [0.84, 0.98], // uterine cornua (shoulders where tubes emerge)
    [0.91, 0.82], // rounding into fundus
    [0.965, 0.52], // fundus upper curve
    [0.992, 0.22], // apex curve
    [1.0, 0.0],
  ];

  // Real uterus is flatter front-to-back than side-to-side.
  const rZProfile: Array<[number, number]> = [
    [0.0, 0.0],
    [0.025, 0.16],
    [0.08, 0.27],
    [0.18, 0.3],
    [0.29, 0.26],
    [0.37, 0.24],
    [0.48, 0.34],
    [0.62, 0.45],
    [0.75, 0.51],
    [0.84, 0.49],
    [0.91, 0.44],
    [0.965, 0.33],
    [0.992, 0.15],
    [1.0, 0.0],
  ];

  const yMin = -1.06;
  const yMax = 1.42;

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let iy = 0; iy <= heightSegments; iy++) {
    const v = iy / heightSegments;
    const y = THREE.MathUtils.lerp(yMin, yMax, v);
    const rxBase = Math.max(0, catmullInterp(rXProfile, v));
    const rzBase = Math.max(0, catmullInterp(rZProfile, v));

    // Gentle physiological anteversion bend forward at the fundus.
    const anteversionZ = Math.pow(Math.max(0, v - 0.32), 1.85) * 0.26;
    // Slight subtle indentation at the external os (bottom center).
    const osDimple = (1 - smoothstep(0.0, 0.055, v)) * 0.05;

    for (let ix = 0; ix <= radialSegments; ix++) {
      const u = ix / radialSegments;
      const theta = u * Math.PI * 2;
      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);

      // Subtle lateral cornual lift at the shoulders where fallopian tubes attach.
      const shoulderMask = Math.exp(-Math.pow((v - 0.83) / 0.1, 2));
      const lateralFactor = Math.pow(Math.abs(cosT), 2.4);
      const cornualPushX = shoulderMask * lateralFactor * 0.13;
      const cornualLiftY = shoulderMask * lateralFactor * 0.065;

      // Subtle anterior/posterior soft anatomical flatness (superellipse blend).
      const frontBackRound = 1.0 - 0.08 * Math.pow(sinT, 2) * smoothstep(0.45, 0.88, v);

      const x = (rxBase + cornualPushX) * cosT;
      const z = rzBase * sinT * frontBackRound + anteversionZ;
      const yFinal = y + cornualLiftY + osDimple * (1 - smoothstep(0.0, 0.03, v));

      positions.push(x, yFinal, z);
      uvs.push(u, v);
    }
  }

  const rowStride = radialSegments + 1;
  for (let iy = 0; iy < heightSegments; iy++) {
    for (let ix = 0; ix < radialSegments; ix++) {
      const a = iy * rowStride + ix;
      const b = a + 1;
      const c = a + rowStride;
      const d = c + 1;
      indices.push(a, c, d);
      indices.push(a, d, b);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Generates the graceful upper vaginal canal cuff / fornix sleeve that
 * cradles the lower cervix for an authentic clinical silhouette.
 */
export function createVaginalCanalGeometry(
  radialSegments = 64,
  heightSegments = 30,
): THREE.BufferGeometry {
  const outerProfile: Array<[number, number]> = [
    [0.0, 0.48], // lower flared graceful fade
    [0.25, 0.43],
    [0.55, 0.41],
    [0.78, 0.46], // vaginal fornix curve widening around cervix
    [0.9, 0.5], // rounded upper rim
    [0.97, 0.45],
    [1.0, 0.39], // tuck inward toward cervix waist
  ];

  const yMin = -1.92;
  const yMax = -0.68;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let iy = 0; iy <= heightSegments; iy++) {
    const v = iy / heightSegments;
    const y = THREE.MathUtils.lerp(yMin, yMax, v);
    const rBase = Math.max(0.05, catmullInterp(outerProfile, v));
    // Soft anatomical rugae (gentle horizontal waves).
    const rugae = Math.sin(v * Math.PI * 10) * 0.011 * smoothstep(0.05, 0.2, v) * smoothstep(0.95, 0.72, v);

    for (let ix = 0; ix <= radialSegments; ix++) {
      const u = ix / radialSegments;
      const theta = u * Math.PI * 2;
      const x = (rBase + rugae) * Math.cos(theta);
      const z = (rBase + rugae) * 0.8 * Math.sin(theta) - (1 - v) * 0.08;
      positions.push(x, y, z);
      uvs.push(u, v);
    }
  }

  const rowStride = radialSegments + 1;
  for (let iy = 0; iy < heightSegments; iy++) {
    for (let ix = 0; ix < radialSegments; ix++) {
      const a = iy * rowStride + ix;
      const b = a + 1;
      const c = a + rowStride;
      const d = c + 1;
      indices.push(a, c, d);
      indices.push(a, d, b);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Generates a variable-radius swept fallopian tube using Frenet frames
 * along a smooth CatmullRomCurve3: slender at the cornu, plump at the
 * ampulla, and gently flared at the infundibulum opening.
 */
export function createVariableRadiusTube(
  curve: THREE.CatmullRomCurve3,
  radiusAt: (t: number) => number,
  tubularSegments = 64,
  radialSegments = 26,
): THREE.BufferGeometry {
  const frames = curve.computeFrenetFrames(tubularSegments, false);
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const pt = new THREE.Vector3();
  const nVec = new THREE.Vector3();
  const bVec = new THREE.Vector3();

  for (let i = 0; i <= tubularSegments; i++) {
    const t = i / tubularSegments;
    curve.getPointAt(t, pt);
    const r = radiusAt(t);
    nVec.copy(frames.normals[i]);
    bVec.copy(frames.binormals[i]);

    for (let j = 0; j <= radialSegments; j++) {
      const u = j / radialSegments;
      const theta = u * Math.PI * 2;
      const sin = Math.sin(theta);
      const cos = -Math.cos(theta);

      // Add subtle scalloped ruffle at the flared infundibulum rim.
      const rimMask = smoothstep(0.84, 1.0, t);
      const ruffle = rimMask * Math.sin(theta * 7) * 0.032;
      const radius = r + ruffle;

      const vx = pt.x + radius * (cos * nVec.x + sin * bVec.x);
      const vy = pt.y + radius * (cos * nVec.y + sin * bVec.y);
      const vz = pt.z + radius * (cos * nVec.z + sin * bVec.z);

      positions.push(vx, vy, vz);
      uvs.push(t, u);
    }
  }

  const rowStride = radialSegments + 1;
  for (let i = 0; i < tubularSegments; i++) {
    for (let j = 0; j < radialSegments; j++) {
      const a = i * rowStride + j;
      const b = a + 1;
      const c = a + rowStride;
      const d = c + 1;
      indices.push(a, c, d);
      indices.push(a, d, b);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Generates a delicate sculpted almond-shaped ovary with soft porcelain undulations.
 */
export function createOvaryGeometry(): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(1, 36, 28);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const v = new THREE.Vector3();

  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    // Gentle organic follicular undulation — subtle & refined.
    const ripple =
      Math.sin(v.x * 5.2 + v.y * 2.4) * Math.cos(v.z * 4.7 - v.x * 1.8) * 0.045 +
      Math.sin(v.y * 6.0 - v.z * 3.5) * 0.025;
    const scale = 1.0 + ripple;
    // Almond proportions (wider along X, slightly tapered toward one pole).
    const taper = 1.0 - 0.14 * v.x;
    pos.setXYZ(i, v.x * 0.44 * scale, v.y * 0.25 * taper * scale, v.z * 0.22 * taper * scale);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Generates delicate translucent broad ligament veil spanning between
 * the lateral uterus, arching fallopian tube, and ovary.
 */
export function createBroadLigamentGeometry(
  side: 1 | -1,
  tubeCurve: THREE.CatmullRomCurve3,
  segmentsU = 28,
  segmentsV = 12,
): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const topPt = new THREE.Vector3();
  const botPt = new THREE.Vector3();
  const p = new THREE.Vector3();

  for (let iu = 0; iu <= segmentsU; iu++) {
    const u = iu / segmentsU;
    // Follow the fallopian tube from near cornu (0.04) to near ampulla (0.86).
    const tCurve = THREE.MathUtils.lerp(0.04, 0.86, u);
    tubeCurve.getPointAt(tCurve, topPt);

    // Lower attachment sweeps softly from the lateral uterus waist toward the ovary base.
    botPt.set(
      side * THREE.MathUtils.lerp(0.46, 1.98, Math.pow(u, 0.9)),
      THREE.MathUtils.lerp(-0.18, 0.28, smoothstep(0.0, 0.85, u)),
      THREE.MathUtils.lerp(-0.08, -0.26, u),
    );

    for (let iv = 0; iv <= segmentsV; iv++) {
      const v = iv / segmentsV;
      p.lerpVectors(topPt, botPt, v);
      // Graceful billowing curvature so the membrane catches soft rim light.
      p.z -= Math.sin(v * Math.PI) * 0.14 * (0.45 + 0.55 * Math.sin(u * Math.PI));
      positions.push(p.x, p.y, p.z);
      uvs.push(u, v);
    }
  }

  const rowStride = segmentsV + 1;
  for (let iu = 0; iu < segmentsU; iu++) {
    for (let iv = 0; iv < segmentsV; iv++) {
      const a = iu * rowStride + iv;
      const b = a + 1;
      const c = a + rowStride;
      const d = c + 1;
      indices.push(a, c, d);
      indices.push(a, d, b);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Generates a delicate procedural organic bump & roughness canvas texture
 * so the porcelain-tissue PBR surface feels tactile and sculpted.
 */
export function createOrganicSurfaceTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, size, size);

    // Subtle silky fibrous muscle grain + micro cellular softness.
    for (let y = 0; y < size; y++) {
      const wave = Math.sin((y / size) * Math.PI * 16) * 8;
      ctx.fillStyle = `rgba(${128 + wave}, ${128 + wave}, ${128 + wave}, 0.25)`;
      ctx.fillRect(0, y, size, 1);
    }

    for (let i = 0; i < 650; i++) {
      const x = Math.random() * size;
      const y = Math.random() * size;
      const r = 2 + Math.random() * 14;
      const lum = Math.random() > 0.5 ? 168 : 96;
      const grad = ctx.createRadialGradient(x, y, 0, x, y, r);
      grad.addColorStop(0, `rgba(${lum}, ${lum}, ${lum}, 0.08)`);
      grad.addColorStop(1, `rgba(${lum}, ${lum}, ${lum}, 0)`);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.needsUpdate = true;
  return tex;
}
