export type CosmicPreset = 'hero' | 'rail';

export interface CosmicWebGLOptions {
  preset: CosmicPreset;
  interactionElement?: HTMLElement | null;
  themeAware?: boolean;
}

export interface CosmicWebGLInstance {
  destroy: () => void;
}

const VERTEX_SHADER = `
  precision mediump float;

  attribute vec3 aPos;
  attribute vec3 aParam;
  attribute vec2 aStyle;

  uniform float uTime;
  uniform float uDpr;
  uniform float uAspect;
  uniform float uIsRail;
  uniform float uIsLight;
  uniform vec2 uMouse;
  uniform float uMouseStrength;

  varying vec3 vColor;
  varying float vAlpha;
  varying float vBokeh;
  varying float vStar;

  vec3 paletteDark(float idx) {
    if (idx < 0.28) return vec3(0.24, 0.58, 1.00); // Deep electric sapphire
    if (idx < 0.62) return vec3(0.56, 0.88, 1.00); // Crisp ice-cyan
    if (idx < 0.88) return vec3(0.95, 0.98, 1.00); // Pure starlight white
    return vec3(1.00, 0.78, 0.36);                 // Subtle warm gold starlight
  }

  vec3 paletteLight(float idx) {
    if (idx < 0.30) return vec3(0.11, 0.31, 0.72); // Deep cobalt
    if (idx < 0.65) return vec3(0.05, 0.42, 0.62); // Observatory ink-cyan
    if (idx < 0.88) return vec3(0.18, 0.24, 0.38); // Deep slate indigo
    return vec3(0.75, 0.38, 0.05);                 // Warm burnt amber
  }

  void main() {
    float speed = aParam.x;
    float filament = aParam.y;
    float kind = aParam.z;
    float z = aPos.z;

    float px = aPos.x;
    float py = aPos.y;
    bool isBeacon = kind > 0.996;
    float depth01 = z;
    float perspScale = 1.0;

    if (uIsRail > 0.5) {
      bool isGalaxyStar = (kind < 0.84) || isBeacon;

      if (isGalaxyStar) {
        // 3D differentially rotating tilted spiral galaxy (bottom-left to top-right)
        float r = aPos.x;
        float theta0 = aPos.y;
        float zLocal = aPos.z;

        float omega = (0.14 + speed * 0.06) / (r + 0.28);
        float angle = theta0 - uTime * omega;
        vec3 p0 = vec3(r * cos(angle), r * sin(angle), zLocal);

        // Tilt around local X axis (inclination ~64 deg, subtly steered by cursor Y)
        float inc = 1.12 + uMouse.y * uMouseStrength * 0.14;
        float ci = cos(inc);
        float si = sin(inc);
        float x1 = p0.x;
        float y1 = p0.y * ci - p0.z * si;
        float z1 = p0.y * si + p0.z * ci;

        // Rotate in screen plane (position angle ~55 deg -> bottom-left to top-right)
        float pa = 0.96 + uMouse.x * uMouseStrength * 0.08;
        float cp = cos(pa);
        float sp = sin(pa);
        float vx = x1 * cp - y1 * sp;
        float vy = x1 * sp + y1 * cp;

        // 3D perspective projection & isotropic aspect scaling
        float camDist = 2.65;
        perspScale = camDist / max(0.85, camDist - z1);
        float rNorm = uAspect < 0.75 ? 1.55 : 0.78;
        px = vx * perspScale * rNorm;
        py = vy * perspScale * rNorm * uAspect;

        depth01 = clamp((z1 + 1.05) * 0.48, 0.0, 1.0);
      } else {
        // Deep-field background stars behind the tilted galaxy
        px += uMouse.x * uMouseStrength * 0.020 * (z - 0.3);
        py += uMouse.y * uMouseStrength * 0.016 * (z - 0.3);
        depth01 = 0.35 + 0.45 * z;
      }
    } else {
      // Continuous 3D flowing streamlines + cosmic web filaments (including beacon stars)
      float flow = uTime * (0.032 + speed * 0.044) * (0.45 + 0.55 * z);
      px = mod(px + 1.25 + flow, 2.5) - 1.25;

      float waveA = sin(px * 2.35 + filament * 6.2831 + uTime * 0.28);
      float waveB = cos(px * 4.25 - filament * 3.7 + uTime * 0.20);
      float curl = waveA * 0.105 + waveB * 0.042;

      if (kind < 0.82) {
        py += curl * (0.68 + 0.42 * z);
      } else if (kind < 0.96) {
        py += curl * 0.85 + sin(uTime * 0.48 + filament * 12.0) * 0.012;
      } else {
        py += curl * 0.72 + waveB * 0.025;
      }

      // Subtle 3D camera parallax from cursor position
      float depthFactor = (z - 0.35);
      px += uMouse.x * uMouseStrength * 0.040 * depthFactor;
      py += uMouse.y * uMouseStrength * 0.030 * depthFactor;
    }

    // Interactive streamline deflection + wake swirl near cursor
    vec2 aspectScale = vec2(uAspect, 1.0);
    vec2 diff = (vec2(px, py) - uMouse) * aspectScale;
    float dist = length(diff);
    float radius = uIsRail > 0.5 ? 0.52 : 0.48;
    float wake = 0.0;

    if (dist < radius && dist > 0.0001 && uMouseStrength > 0.001) {
      float t = 1.0 - dist / radius;
      float fall = t * t * uMouseStrength;
      vec2 dir = diff / dist;
      vec2 tang = vec2(-dir.y, dir.x);
      float push = (uIsRail > 0.5 ? 0.075 : 0.13) * fall * (0.45 + 0.65 * depth01);
      float swirl = (uIsRail > 0.5 ? 0.045 : 0.072) * fall * (speed - 0.45);
      vec2 offset = (dir * push + tang * swirl) / aspectScale;
      px += offset.x;
      py += offset.y;
      wake = fall;
    }

    gl_Position = vec4(px, py, 0.0, 1.0);

    // Point size scaled by depth, perspective, DPR, and wake interaction
    float baseSize = aStyle.x;
    float themeScale = uIsLight > 0.5 ? 1.18 : 1.0;
    float size = baseSize * themeScale * perspScale * (isBeacon ? (0.86 + 0.30 * depth01) : (0.58 + 0.72 * depth01)) * (1.0 + wake * (isBeacon ? 0.22 : 0.48)) * uDpr;
    gl_PointSize = clamp(size, 1.1, (isBeacon ? 38.0 : 14.0) * uDpr);

    // Color & luminance
    vec3 col = uIsLight > 0.5 ? paletteLight(aStyle.y) : paletteDark(aStyle.y);
    float twinkle = isBeacon
      ? (0.85 + 0.15 * sin(uTime * (1.6 + speed * 1.2) + filament * 19.0))
      : (0.82 + 0.18 * sin(uTime * (1.3 + speed * 1.4) + filament * 25.0));

    float alphaBase = isBeacon
      ? 0.96
      : (uIsRail > 0.5
          ? (kind >= 0.84 ? 0.48 : (kind >= 0.70 ? 0.54 : 0.72))
          : (kind >= 0.96 ? 0.50 : (kind >= 0.82 ? 0.82 : 0.66)));
    float depthAlpha = isBeacon ? (0.65 + 0.35 * depth01) : (0.38 + 0.62 * depth01);

    if (uIsRail < 0.5 && !isBeacon) {
      // Gently calm the far-left headline edge while keeping streamlines crisp
      float rightBias = smoothstep(-1.15, 0.45, px) * 0.38 + 0.62;
      alphaBase *= rightBias;
    }

    vAlpha = clamp(alphaBase * depthAlpha * twinkle + wake * 0.36, 0.0, 1.0);
    vColor = col;
    vBokeh = (uIsRail < 0.5 && !isBeacon && kind >= 0.96) ? 1.0 : 0.0;
    vStar = isBeacon ? 1.0 : 0.0;
  }
`;

const FRAGMENT_SHADER = `
  precision mediump float;

  uniform float uIsLight;

  varying vec3 vColor;
  varying float vAlpha;
  varying float vBokeh;
  varying float vStar;

  void main() {
    vec2 uv = gl_PointCoord - vec2(0.5);
    float r2 = dot(uv, uv);

    if (vStar > 0.5) {
      // Bright cosmic beacon star with crisp 4-point diffraction spikes + faint diagonals
      float r = sqrt(r2) * 2.0;
      float core = exp(-r * r * 64.0) * 1.45;
      float innerGlow = exp(-r * r * 14.0) * 0.65;
      float outerHalo = exp(-r * r * 4.5) * 0.22;

      float maskH = smoothstep(0.5, 0.34, abs(uv.x));
      float maskV = smoothstep(0.5, 0.34, abs(uv.y));
      float spikeH = exp(-abs(uv.y) * 58.0) * exp(-abs(uv.x) * 5.8) * maskH;
      float spikeV = exp(-abs(uv.x) * 58.0) * exp(-abs(uv.y) * 5.8) * maskV;

      vec2 uvDiag = vec2(uv.x + uv.y, uv.x - uv.y) * 0.7071;
      float maskR = smoothstep(0.5, 0.32, length(uv));
      float diag1 = exp(-abs(uvDiag.y) * 82.0) * exp(-abs(uvDiag.x) * 13.0) * maskR;
      float diag2 = exp(-abs(uvDiag.x) * 82.0) * exp(-abs(uvDiag.y) * 13.0) * maskR;

      float rays = (spikeH + spikeV) * 0.90 + (diag1 + diag2) * 0.22;
      float total = clamp((core + innerGlow + outerHalo + rays) * vAlpha, 0.0, 1.0);
      if (total < 0.004) discard;

      vec3 tinted = mix(vColor, vec3(1.0), clamp(core * 0.78 + rays * 0.48, 0.0, 1.0));
      if (uIsLight > 0.5) {
        float outA = clamp(total * 0.88, 0.0, 0.96);
        gl_FragColor = vec4(vColor * outA, outA);
      } else {
        gl_FragColor = vec4(tinted * total, total);
      }
      return;
    }

    if (r2 > 0.25) discard;
    float r = sqrt(r2) * 2.0;
    float shape;

    if (vBokeh > 0.5) {
      // Restrained soft foreground star (no huge fuzzy circles)
      float soft = smoothstep(1.0, 0.20, r) * 0.48;
      float core = exp(-r * r * 16.0) * 0.58;
      shape = soft + core;
    } else {
      // Crisp astronomical pinprick star
      float halo = exp(-r * r * 7.5) * 0.45;
      float core = exp(-r * r * 28.0) * 1.00;
      shape = halo + core;
    }

    float a = clamp(shape * vAlpha, 0.0, 1.0);
    if (uIsLight > 0.5) {
      float outA = clamp(a * 0.80, 0.0, 0.92);
      gl_FragColor = vec4(vColor * outA, outA);
    } else {
      gl_FragColor = vec4(vColor * a, a);
    }
  }
`;

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function compileShader(
  gl: WebGLRenderingContext,
  type: number,
  source: string,
): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

function buildRailGalaxyData(count: number): Float32Array {
  const stride = 8;
  const data = new Float32Array(count * stride);
  const rand = mulberry32(13703599);

  const beaconCount = 4;
  const regularCount = Math.max(0, count - beaconCount);
  const armOffsets = [0, Math.PI, Math.PI * 0.5, Math.PI * 1.5];

  for (let i = 0; i < count; i++) {
    const offset = i * stride;
    const isBeacon = i >= regularCount;

    if (isBeacon) {
      const bIdx = i - regularCount;
      const armIdx = bIdx % 2; // Place beacons along the two prominent spiral arms
      const r = 0.34 + rand() * 0.62;
      const theta = armOffsets[armIdx] + 2.85 * Math.log(r + 0.14) + (rand() - 0.5) * 0.18;
      const zLocal = (rand() - 0.5) * 0.035;
      const speed = 0.45 + rand() * 0.45;
      const baseSize = 10 + rand() * 6;
      const colorRoll = rand();
      const colorIdx = colorRoll < 0.45 ? 0.42 : colorRoll < 0.80 ? 0.72 : 0.94;

      data[offset] = r;
      data[offset + 1] = theta;
      data[offset + 2] = zLocal;
      data[offset + 3] = speed;
      data[offset + 4] = armIdx / 4;
      data[offset + 5] = 0.999;
      data[offset + 6] = baseSize;
      data[offset + 7] = colorIdx;
      continue;
    }

    const kind = rand() * 0.995;
    let x = 0;
    let y = 0;
    let z = 0;
    let filament = rand();
    let baseSize = 1.4;
    let colorIdx = rand();
    const speed = 0.30 + rand() * 0.75;

    if (kind < 0.70) {
      // Logarithmic spiral disc stars (2 primary arms weighted 70%, 2 secondary 30%)
      const isPrimary = rand() < 0.72;
      const armIdx = isPrimary ? (rand() < 0.5 ? 0 : 1) : (rand() < 0.5 ? 2 : 3);
      const r = Math.pow(rand(), 0.72) * 1.12 + 0.06;
      const scatterTightness = isPrimary ? 0.36 : 0.58;
      const angularScatter = (rand() + rand() - 1.0) * (scatterTightness + 0.42 * r);
      const theta = armOffsets[armIdx] + 2.85 * Math.log(r + 0.14) + angularScatter;
      const zLocal = (rand() - 0.5) * 0.11 * (1.0 - 0.55 * Math.min(1, r / 1.2));

      x = r;
      y = theta;
      z = zLocal;
      filament = armIdx / 4;
      baseSize = (isPrimary ? 1.25 : 1.05) + rand() * 1.5;

      // Young blue/cyan OB stars in spiral arms, occasional warm gold
      const cRoll = rand();
      colorIdx = cRoll < 0.34 ? 0.18 : cRoll < 0.72 ? 0.48 : cRoll < 0.92 ? 0.76 : 0.94;
    } else if (kind < 0.84) {
      // Compact 3D spheroidal galactic bulge / core
      const r = Math.pow(rand(), 1.6) * 0.30;
      const theta = rand() * Math.PI * 2;
      const zLocal = (rand() - 0.5) * 0.16 * (1.0 - r / 0.35);

      x = r;
      y = theta;
      z = zLocal;
      filament = rand();
      baseSize = 1.3 + rand() * 1.5;
      // Warmer golden-white core population
      colorIdx = 0.76 + rand() * 0.22;
    } else {
      // Deep-field background stars across the full rail height
      x = (rand() - 0.5) * 2.1;
      y = (rand() - 0.5) * 2.1;
      z = 0.10 + rand() * 0.60;
      baseSize = 1.0 + rand() * 1.25;
      colorIdx = rand() < 0.7 ? 0.72 : rand();
    }

    data[offset] = x;
    data[offset + 1] = y;
    data[offset + 2] = z;
    data[offset + 3] = speed;
    data[offset + 4] = filament;
    data[offset + 5] = kind;
    data[offset + 6] = baseSize;
    data[offset + 7] = colorIdx;
  }

  return data;
}

function buildParticleData(preset: CosmicPreset, count: number): Float32Array {
  if (preset === 'rail') {
    return buildRailGalaxyData(count);
  }

  const stride = 8;
  const data = new Float32Array(count * stride);
  const rand = mulberry32(20260417);

  const filamentCount = 7;
  const beaconCount = 10;
  const regularCount = Math.max(0, count - beaconCount);

  for (let i = 0; i < count; i++) {
    const offset = i * stride;
    const isBeacon = i >= regularCount;

    if (isBeacon) {
      const bIdx = i - regularCount;
      const fIdx = bIdx % filamentCount;
      const filament = fIdx / filamentCount;
      const laneCenter =
        preset === 'hero'
          ? (filament - 0.45) * 1.32
          : (filament - 0.5) * 1.40;
      const x =
        preset === 'hero'
          ? (rand() - 0.5) * 2.2
          : (rand() - 0.5) * 1.7;
      const y =
        preset === 'hero'
          ? laneCenter + (rand() - 0.5) * 0.16
          : (rand() - 0.5) * 1.85;
      const z = 0.70 + rand() * 0.30;
      const speed = 0.42 + rand() * 0.55;
      const baseSize =
        preset === 'hero'
          ? 13 + rand() * 9
          : 10 + rand() * 6;
      // Pure ice-cyan, starlight white, or warm gold (never pink)
      const colorRoll = rand();
      const colorIdx =
        colorRoll < 0.45 ? 0.42 : colorRoll < 0.80 ? 0.72 : 0.94;

      data[offset] = x;
      data[offset + 1] = y;
      data[offset + 2] = z;
      data[offset + 3] = speed;
      data[offset + 4] = filament;
      data[offset + 5] = 0.999;
      data[offset + 6] = baseSize;
      data[offset + 7] = colorIdx;
      continue;
    }

    const kind = rand() * 0.995;
    const z = Math.pow(rand(), 0.85);

    let x = 0;
    let y = 0;
    let filament = rand();
    let baseSize = 1.6;
    let colorIdx = rand();

    if (kind < 0.82) {
      // Fine flowing streamline pinprick stars
      const fIdx = i % filamentCount;
      filament = fIdx / filamentCount;
      const laneCenter =
        preset === 'hero'
          ? (filament - 0.45) * 1.38
          : (filament - 0.5) * 1.48;
      const spread = (rand() - 0.5) * (0.07 + 0.08 * (1 - z));

      if (preset === 'hero') {
        x = (rand() - 0.5) * 2.5;
        y = laneCenter + spread;
      } else {
        x = laneCenter + spread;
        y = (rand() - 0.5) * 2.3;
      }
      baseSize = 1.15 + rand() * 1.45;
      if (colorIdx > 0.88) colorIdx *= 0.86;
    } else if (kind < 0.96) {
      // Cosmic web knot stars along filament intersections
      const fIdx = i % filamentCount;
      filament = fIdx / filamentCount;
      const laneCenter =
        preset === 'hero'
          ? (filament - 0.45) * 1.32
          : (filament - 0.5) * 1.42;
      const knotJitter = (rand() - 0.5) * 0.055;
      if (preset === 'hero') {
        x = (rand() - 0.5) * 2.35;
        y = laneCenter + knotJitter;
      } else {
        x = laneCenter + knotJitter;
        y = (rand() - 0.5) * 2.1;
      }
      baseSize = 1.9 + rand() * 1.6;
      colorIdx = rand() < 0.5 ? 0.72 : rand();
    } else {
      // Very sparse, restrained soft foreground stars
      x = (rand() - 0.5) * (preset === 'hero' ? 2.4 : 2.0);
      y = (rand() - 0.5) * 2.1;
      baseSize = 3.6 + rand() * 2.4;
      colorIdx = rand() < 0.45 ? 0.93 : 0.42;
    }

    const speed = 0.28 + rand() * 0.82;

    data[offset] = x;
    data[offset + 1] = y;
    data[offset + 2] = z;
    data[offset + 3] = speed;
    data[offset + 4] = filament;
    data[offset + 5] = kind;
    data[offset + 6] = baseSize;
    data[offset + 7] = colorIdx;
  }

  return data;
}

export function mountCosmicWebGL(
  canvas: HTMLCanvasElement,
  options: CosmicWebGLOptions,
): CosmicWebGLInstance | null {
  const glOpts: WebGLContextAttributes = {
    alpha: true,
    antialias: false,
    depth: false,
    stencil: false,
    premultipliedAlpha: true,
    powerPreference: 'low-power',
  };

  const gl =
    (canvas.getContext('webgl', glOpts) as WebGLRenderingContext | null) ||
    (canvas.getContext('experimental-webgl', glOpts) as WebGLRenderingContext | null);

  if (!gl) {
    return null;
  }

  const vs = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER);
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
  if (!vs || !fs) {
    if (vs) gl.deleteShader(vs);
    if (fs) gl.deleteShader(fs);
    return null;
  }

  const program = gl.createProgram();
  if (!program) {
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    return null;
  }

  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);

  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    return null;
  }

  const isMobile = window.matchMedia('(max-width: 60rem)').matches;
  const particleCount =
    options.preset === 'hero'
      ? isMobile
        ? 1400
        : 3000
      : isMobile
        ? 580
        : 1250;

  const vertexData = buildParticleData(options.preset, particleCount);
  const buffer = gl.createBuffer();
  if (!buffer) {
    gl.deleteProgram(program);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    return null;
  }

  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, vertexData, gl.STATIC_DRAW);

  const aPos = gl.getAttribLocation(program, 'aPos');
  const aParam = gl.getAttribLocation(program, 'aParam');
  const aStyle = gl.getAttribLocation(program, 'aStyle');

  const uTime = gl.getUniformLocation(program, 'uTime');
  const uDpr = gl.getUniformLocation(program, 'uDpr');
  const uAspect = gl.getUniformLocation(program, 'uAspect');
  const uIsRail = gl.getUniformLocation(program, 'uIsRail');
  const uIsLight = gl.getUniformLocation(program, 'uIsLight');
  const uMouse = gl.getUniformLocation(program, 'uMouse');
  const uMouseStrength = gl.getUniformLocation(program, 'uMouseStrength');

  const strideBytes = 8 * Float32Array.BYTES_PER_ELEMENT;

  gl.useProgram(program);
  if (aPos >= 0) {
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 3, gl.FLOAT, false, strideBytes, 0);
  }
  if (aParam >= 0) {
    gl.enableVertexAttribArray(aParam);
    gl.vertexAttribPointer(
      aParam,
      3,
      gl.FLOAT,
      false,
      strideBytes,
      3 * Float32Array.BYTES_PER_ELEMENT,
    );
  }
  if (aStyle >= 0) {
    gl.enableVertexAttribArray(aStyle);
    gl.vertexAttribPointer(
      aStyle,
      2,
      gl.FLOAT,
      false,
      strideBytes,
      6 * Float32Array.BYTES_PER_ELEMENT,
    );
  }

  let dpr = Math.min(window.devicePixelRatio || 1, 2);
  let aspect = 1;
  let isLight = Boolean(
    options.themeAware && document.documentElement.dataset.theme !== 'dark',
  );
  let isVisible = true;
  let isHidden = document.hidden;
  let destroyed = false;
  let rafId = 0;

  const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  let reducedMotion = reducedMotionQuery.matches;

  let targetMouseX = 0;
  let targetMouseY = 0;
  let mouseX = 0;
  let mouseY = 0;
  let targetStrength = 0;
  let mouseStrength = 0;

  const updateBlendMode = () => {
    gl.enable(gl.BLEND);
    if (isLight) {
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    } else {
      gl.blendFunc(gl.ONE, gl.ONE);
    }
  };

  const resize = () => {
    if (destroyed) return;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = canvas.getBoundingClientRect();
    const width = Math.max(1, Math.round(rect.width * dpr));
    const height = Math.max(1, Math.round(rect.height * dpr));
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    aspect = rect.height > 0 ? rect.width / rect.height : 1;
    gl.viewport(0, 0, canvas.width, canvas.height);
  };

  const startTime = performance.now();

  const renderFrame = (now: number) => {
    if (destroyed) return;

    mouseX += (targetMouseX - mouseX) * 0.085;
    mouseY += (targetMouseY - mouseY) * 0.085;
    mouseStrength += (targetStrength - mouseStrength) * 0.075;

    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);

    gl.useProgram(program);
    updateBlendMode();

    const elapsed = reducedMotion ? 2.4 : (now - startTime) * 0.001;
    if (uTime) gl.uniform1f(uTime, elapsed);
    if (uDpr) gl.uniform1f(uDpr, dpr);
    if (uAspect) gl.uniform1f(uAspect, aspect);
    if (uIsRail) gl.uniform1f(uIsRail, options.preset === 'rail' ? 1.0 : 0.0);
    if (uIsLight) gl.uniform1f(uIsLight, isLight ? 1.0 : 0.0);
    if (uMouse) gl.uniform2f(uMouse, mouseX, mouseY);
    if (uMouseStrength) gl.uniform1f(uMouseStrength, mouseStrength);

    gl.drawArrays(gl.POINTS, 0, particleCount);

    if (!reducedMotion && isVisible && !isHidden) {
      rafId = window.requestAnimationFrame(renderFrame);
    } else {
      rafId = 0;
    }
  };

  const ensureLoop = () => {
    if (destroyed) return;
    if (reducedMotion) {
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
      renderFrame(performance.now());
      return;
    }
    if (isVisible && !isHidden && !rafId) {
      rafId = window.requestAnimationFrame(renderFrame);
    } else if ((!isVisible || isHidden) && rafId) {
      window.cancelAnimationFrame(rafId);
      rafId = 0;
    }
  };

  const interactionTarget = options.interactionElement ?? canvas.parentElement ?? window;

  const onPointerMove = (ev: Event) => {
    const pe = ev as PointerEvent;
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const nx = ((pe.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = -(((pe.clientY - rect.top) / rect.height) * 2 - 1);
    targetMouseX = Math.max(-1.2, Math.min(1.2, nx));
    targetMouseY = Math.max(-1.2, Math.min(1.2, ny));
    targetStrength = 1;
    if (reducedMotion) renderFrame(performance.now());
  };

  const onPointerLeave = () => {
    targetStrength = 0;
  };

  interactionTarget.addEventListener('pointermove', onPointerMove, { passive: true });
  interactionTarget.addEventListener('pointerleave', onPointerLeave, { passive: true });

  const resizeObserver =
    typeof ResizeObserver === 'function'
      ? new ResizeObserver(() => {
          resize();
          if (reducedMotion) renderFrame(performance.now());
        })
      : null;
  resizeObserver?.observe(canvas);

  const intersectionObserver =
    typeof IntersectionObserver === 'function'
      ? new IntersectionObserver(
          (entries) => {
            const entry = entries[0];
            if (!entry) return;
            isVisible = entry.isIntersecting;
            ensureLoop();
          },
          { threshold: 0.01 },
        )
      : null;
  intersectionObserver?.observe(canvas);

  const onVisibilityChange = () => {
    isHidden = document.hidden;
    ensureLoop();
  };
  document.addEventListener('visibilitychange', onVisibilityChange);

  const onMotionChange = (e: MediaQueryListEvent) => {
    reducedMotion = e.matches;
    ensureLoop();
  };
  reducedMotionQuery.addEventListener('change', onMotionChange);

  let themeObserver: MutationObserver | null = null;
  if (options.themeAware && typeof MutationObserver === 'function') {
    themeObserver = new MutationObserver(() => {
      isLight = document.documentElement.dataset.theme !== 'dark';
      if (reducedMotion) renderFrame(performance.now());
    });
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme'],
    });
  }

  const onContextLost = (e: Event) => {
    e.preventDefault();
    if (rafId) {
      window.cancelAnimationFrame(rafId);
      rafId = 0;
    }
  };
  canvas.addEventListener('webglcontextlost', onContextLost);

  resize();
  ensureLoop();

  return {
    destroy: () => {
      if (destroyed) return;
      destroyed = true;
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
      resizeObserver?.disconnect();
      intersectionObserver?.disconnect();
      themeObserver?.disconnect();
      interactionTarget.removeEventListener('pointermove', onPointerMove);
      interactionTarget.removeEventListener('pointerleave', onPointerLeave);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      reducedMotionQuery.removeEventListener('change', onMotionChange);
      canvas.removeEventListener('webglcontextlost', onContextLost);
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    },
  };
}
