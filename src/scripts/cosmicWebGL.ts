export type CosmicPreset = 'hero' | 'rail';

export interface CosmicWebGLOptions {
  preset: CosmicPreset;
  interactionElement?: HTMLElement | null;
  themeAware?: boolean;
}

export interface CosmicWebGLInstance {
  destroy: () => void;
  setThemeAwareEnabled?: (enabled: boolean) => void;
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
    if (idx < 0.22) return vec3(0.24, 0.52, 0.98); // Electric cobalt
    if (idx < 0.56) return vec3(0.56, 0.83, 0.96); // Ice cyan (#8fd3f4)
    if (idx < 0.82) return vec3(0.95, 0.96, 0.99); // Starlight white
    if (idx < 0.93) return vec3(0.98, 0.75, 0.22); // Warm amber bokeh
    return vec3(0.98, 0.45, 0.56);                 // Cosmic filament rose
  }

  vec3 paletteLight(float idx) {
    if (idx < 0.35) return vec3(0.05, 0.37, 0.54); // Observatory ink blue
    if (idx < 0.68) return vec3(0.22, 0.30, 0.48); // Deep slate indigo
    if (idx < 0.85) return vec3(0.43, 0.16, 0.85); // Subtle violet
    return vec3(0.71, 0.33, 0.04);                 // Muted amber
  }

  void main() {
    float speed = aParam.x;
    float filament = aParam.y;
    float kind = aParam.z;
    float z = aPos.z;

    float px = aPos.x;
    float py = aPos.y;

    if (uIsRail > 0.5) {
      // Gentle vertical-diagonal drift for the sticky left cosmic rail
      float flow = uTime * (0.025 + speed * 0.032) * (0.45 + 0.55 * z);
      py = mod(py + 1.15 - flow, 2.3) - 1.15;
      px += sin(py * 3.1 + filament * 6.2831 + uTime * 0.22) * (0.05 + 0.06 * (1.0 - kind));
      py += cos(px * 4.2 + filament * 4.0 + uTime * 0.18) * 0.025;
    } else {
      // 3D flowing streamlines + cosmic web filaments for homepage hero
      float flow = uTime * (0.028 + speed * 0.042) * (0.4 + 0.6 * z);
      px = mod(px + 1.25 + flow, 2.5) - 1.25;

      float waveA = sin(px * 2.25 + filament * 6.2831 + uTime * 0.28);
      float waveB = cos(px * 4.10 - filament * 3.7 + uTime * 0.19);
      float curl = waveA * 0.11 + waveB * 0.048;

      if (kind < 0.68) {
        // Laminar filament streamlines
        py += curl * (0.65 + 0.45 * z);
      } else if (kind < 0.84) {
        // Cosmic web halo nodes (clustered knots)
        py += curl * 0.85 + sin(uTime * 0.45 + filament * 12.0) * 0.016;
      } else {
        // Deep-field bokeh dust
        py += waveB * 0.04;
      }
    }

    // Subtle 3D camera parallax from cursor position
    float depthFactor = (z - 0.35);
    px += uMouse.x * uMouseStrength * (uIsRail > 0.5 ? 0.025 : 0.04) * depthFactor;
    py += uMouse.y * uMouseStrength * (uIsRail > 0.5 ? 0.02 : 0.03) * depthFactor;

    // Interactive streamline deflection + wake swirl near cursor
    vec2 aspectScale = vec2(uAspect, 1.0);
    vec2 diff = (vec2(px, py) - uMouse) * aspectScale;
    float dist = length(diff);
    float radius = uIsRail > 0.5 ? 0.58 : 0.48;
    float wake = 0.0;

    if (dist < radius && dist > 0.0001 && uMouseStrength > 0.001) {
      float t = 1.0 - dist / radius;
      float fall = t * t * uMouseStrength;
      vec2 dir = diff / dist;
      vec2 tang = vec2(-dir.y, dir.x);
      float push = (uIsRail > 0.5 ? 0.11 : 0.13) * fall * (0.45 + 0.65 * z);
      float swirl = (uIsRail > 0.5 ? 0.055 : 0.07) * fall * (speed - 0.45);
      vec2 offset = (dir * push + tang * swirl) / aspectScale;
      px += offset.x;
      py += offset.y;
      wake = fall;
    }

    gl_Position = vec4(px, py, 0.0, 1.0);

    // Point size scaled by depth, DPR, and wake interaction
    float baseSize = aStyle.x;
    float size = baseSize * (0.62 + 0.88 * z) * (1.0 + wake * 0.55) * uDpr;
    gl_PointSize = clamp(size, 1.25, 44.0);

    // Color & luminance
    vec3 col = uIsLight > 0.5 ? paletteLight(aStyle.y) : paletteDark(aStyle.y);
    float twinkle = 0.82 + 0.18 * sin(uTime * (1.2 + speed * 1.4) + filament * 25.0);

    float alphaBase = kind > 0.84 ? 0.34 : (kind > 0.68 ? 0.62 : 0.46);
    float depthAlpha = 0.38 + 0.62 * z;

    if (uIsRail < 0.5 && uIsLight < 0.5) {
      // Gently bias hero richness toward mid/right so left headline stays crisp
      float rightBias = smoothstep(-1.15, 0.75, px) * 0.45 + 0.55;
      alphaBase *= rightBias;
    }

    vAlpha = clamp(alphaBase * depthAlpha * twinkle + wake * 0.42, 0.0, 0.95);
    vColor = col;
    vBokeh = kind > 0.84 ? 1.0 : 0.0;
    vStar = (kind >= 0.68 && kind <= 0.84 && aStyle.x > 3.6) ? 1.0 : 0.0;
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
    if (r2 > 0.25) discard;

    float r = sqrt(r2) * 2.0; // 0 at center, 1 at edge
    float shape;

    if (vBokeh > 0.5) {
      // Soft out-of-focus bokeh orb with subtle luminous rim
      float disc = smoothstep(1.0, 0.25, r);
      float ring = exp(-pow((r - 0.55) * 4.5, 2.0)) * 0.22;
      shape = disc * 0.65 + ring;
    } else {
      // Luminous cosmic particle with crisp core + soft halo
      float halo = exp(-r * r * 5.2) * 0.55;
      float core = exp(-r * r * 22.0) * 0.85;
      shape = halo + core;

      if (vStar > 0.5) {
        // Subtle 4-point diffraction glint on bright halo nodes
        float spikeX = exp(-abs(uv.y) * 28.0) * exp(-abs(uv.x) * 6.5);
        float spikeY = exp(-abs(uv.x) * 28.0) * exp(-abs(uv.y) * 6.5);
        shape += (spikeX + spikeY) * 0.32;
      }
    }

    float a = clamp(shape * vAlpha, 0.0, 1.0);
    if (uIsLight > 0.5) {
      gl_FragColor = vec4(vColor, a * 0.38);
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

function buildParticleData(preset: CosmicPreset, count: number): Float32Array {
  const stride = 8;
  const data = new Float32Array(count * stride);
  const rand = mulberry32(preset === 'hero' ? 20260417 : 13703599);

  const filamentCount = preset === 'hero' ? 7 : 4;

  for (let i = 0; i < count; i++) {
    const offset = i * stride;
    const kind = rand();
    const z = Math.pow(rand(), 0.85);

    let x = 0;
    let y = 0;
    let filament = rand();
    let baseSize = 2.4;
    let colorIdx = rand();

    if (kind < 0.68) {
      // Flowing streamline filaments
      const fIdx = i % filamentCount;
      filament = fIdx / filamentCount;
      const laneCenter =
        preset === 'hero'
          ? (filament - 0.45) * 1.35
          : (filament - 0.5) * 1.45;
      const spread = (rand() - 0.5) * (0.14 + 0.16 * (1 - z));

      if (preset === 'hero') {
        x = (rand() - 0.5) * 2.5;
        y = laneCenter + spread;
      } else {
        x = laneCenter + spread;
        y = (rand() - 0.5) * 2.3;
      }
      baseSize = 1.9 + rand() * 2.2;
      // Bias streamlines toward cobalt/cyan/white
      if (colorIdx > 0.85) colorIdx *= 0.82;
    } else if (kind < 0.84) {
      // Cosmic web halo nodes along filament intersections
      const fIdx = i % filamentCount;
      filament = fIdx / filamentCount;
      const laneCenter =
        preset === 'hero'
          ? (filament - 0.45) * 1.3
          : (filament - 0.5) * 1.4;
      const knotJitter = (rand() - 0.5) * 0.08;
      if (preset === 'hero') {
        x = (rand() - 0.5) * 2.35;
        y = laneCenter + knotJitter;
      } else {
        x = laneCenter + knotJitter;
        y = (rand() - 0.5) * 2.1;
      }
      baseSize = 2.8 + rand() * 2.8;
      // Occasional bright starlight & amber nodes
      colorIdx = rand() < 0.45 ? 0.68 : rand();
    } else {
      // Deep-field bokeh dust
      x = (rand() - 0.5) * (preset === 'hero' ? 2.45 : 2.1);
      y = (rand() - 0.5) * 2.15;
      baseSize = 5.5 + rand() * 8.5;
      // Bokeh orbs carry warm amber and ice-cyan highlights
      colorIdx = rand() < 0.48 ? 0.87 : 0.35;
    }

    const speed = 0.25 + rand() * 0.85;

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
        ? 1800
        : 4000
      : isMobile
        ? 650
        : 1350;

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
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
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
