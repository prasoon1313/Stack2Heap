"use client";

import * as React from "react";

interface LusionCanvasProps {
  scrollProgressRef: React.MutableRefObject<number>;
  scaleFactorRef: React.MutableRefObject<number>;
  reducedMotion: boolean;
}

const VERT_SRC = `#version 300 es
in vec2 a_pos;
out vec2 v_uv;
void main() {
  v_uv = a_pos * 0.5 + 0.5;
  gl_Position = vec4(a_pos, 0.0, 1.0);
}`;

const FRAG_SRC = `#version 300 es
precision highp float;
in vec2 v_uv;
out vec4 fragColor;

uniform float u_time;
uniform vec2 u_res;
uniform vec2 u_mouse;
uniform float u_scroll;
uniform float u_scale;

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
  mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
  for (int i = 0; i < 4; i++) {
    v += a * noise(p);
    p = rot * p * 2.05;
    a *= 0.5;
  }
  return v;
}

void main() {
  vec2 uv = (gl_FragCoord.xy - 0.5 * u_res) / min(u_res.x, u_res.y);
  vec2 m = (u_mouse - 0.5) * vec2(u_res.x / min(u_res.x, u_res.y), u_res.y / min(u_res.x, u_res.y));

  float t = u_time * 0.22;
  float distToMouse = length(uv - m);
  vec2 warp = (uv - m) * exp(-distToMouse * 2.8) * 0.28;

  // Domain-warped Lusion liquid plasma
  vec2 p = uv * 1.45 - warp;
  float q = fbm(p + vec2(t * 0.7, -t * 0.4 + u_scroll * 2.0));
  float r = fbm(p + 2.2 * q + vec2(1.7, 9.2) - t * 0.5);
  float f = fbm(p + r * 1.35);

  // Palette shifts across chapters: Cobalt Obsidian -> Amber Singularity -> Crimson/Violet AI -> Cyan Portal
  vec3 obsidian = vec3(0.008, 0.004, 0.095);
  vec3 cobalt = vec3(0.06, 0.21, 0.88);
  vec3 cyan = vec3(0.08, 0.80, 0.96);
  vec3 violet = vec3(0.45, 0.16, 0.88);
  vec3 amber = vec3(0.95, 0.48, 0.09);
  vec3 crimson = vec3(0.86, 0.14, 0.34);

  float holeWeight = smoothstep(0.08, 0.28, u_scroll) * (1.0 - smoothstep(0.35, 0.52, u_scroll));
  float crimsonWeight = smoothstep(0.55, 0.72, u_scroll) * (1.0 - smoothstep(0.82, 0.96, u_scroll));

  vec3 col = mix(obsidian, cobalt, clamp(f * 1.25, 0.0, 1.0));
  col = mix(col, violet, smoothstep(0.42, 0.85, q) * 0.65);
  col = mix(col, cyan, smoothstep(0.62, 0.96, r) * 0.52);
  col = mix(col, amber * 0.78, holeWeight * smoothstep(0.52, 0.9, f) * (0.45 + 0.35 * u_scale));
  col = mix(col, crimson * 0.72, crimsonWeight * smoothstep(0.50, 0.88, q));

  // Mouse caustic highlight
  col += vec3(0.18, 0.55, 1.0) * exp(-distToMouse * 4.5) * 0.26;

  // Gravitational event horizon silhouette in Stage 1-2
  float holeDist = length(uv - vec2(0.12, 0.0));
  float ring = exp(-abs(holeDist - 0.32) * 14.0) * holeWeight;
  float core = smoothstep(0.27, 0.14, holeDist) * holeWeight;
  col += vec3(1.0, 0.62, 0.18) * ring * 0.95;
  col += vec3(0.16, 0.78, 1.0) * exp(-abs(holeDist - 0.36) * 10.0) * holeWeight * 0.5;
  col *= (1.0 - core * 0.94);

  // Subtle vignette
  float vig = smoothstep(1.35, 0.28, length(uv * vec2(0.85, 1.0)));
  col *= (0.42 + 0.58 * vig);

  fragColor = vec4(col, 1.0);
}`;

interface Vec3 {
  x: number;
  y: number;
  z: number;
}

const MATH_TOKENS = [
  "O(log n)",
  "O(n)",
  "∑ f(i)",
  "∇·A",
  "malloc()",
  "root->next",
  "dp[i]",
  "0x7FF",
  "BFS()",
  "λ",
  "0101",
  "mid=(l+r)/2",
];

function rotatePoint(p: Vec3, rx: number, ry: number): Vec3 {
  const cosY = Math.cos(ry);
  const sinY = Math.sin(ry);
  const x1 = p.x * cosY - p.z * sinY;
  const z1 = p.z * cosY + p.x * sinY;
  const cosX = Math.cos(rx);
  const sinX = Math.sin(rx);
  const y2 = p.y * cosX - z1 * sinX;
  const z2 = z1 * cosX + p.y * sinX;
  return { x: x1, y: y2, z: z2 };
}

export function LusionCanvas({
  scrollProgressRef,
  scaleFactorRef,
  reducedMotion,
}: LusionCanvasProps) {
  const glCanvasRef = React.useRef<HTMLCanvasElement | null>(null);
  const overlayCanvasRef = React.useRef<HTMLCanvasElement | null>(null);
  const mouseRef = React.useRef({ x: 0.5, y: 0.5, tx: 0.5, ty: 0.5 });

  React.useEffect(() => {
    const onMove = (e: PointerEvent) => {
      mouseRef.current.tx = e.clientX / Math.max(1, window.innerWidth);
      mouseRef.current.ty = 1 - e.clientY / Math.max(1, window.innerHeight);
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, []);

  React.useEffect(() => {
    const glCanvas = glCanvasRef.current;
    const ovCanvas = overlayCanvasRef.current;
    if (!glCanvas || !ovCanvas) return;

    // 1. Setup WebGL2 Fluid/Singularity Shader
    const gl = glCanvas.getContext("webgl2", {
      alpha: false,
      antialias: false,
      powerPreference: "high-performance",
    });

    let program: WebGLProgram | null = null;
    let uTime: WebGLUniformLocation | null = null;
    let uRes: WebGLUniformLocation | null = null;
    let uMouse: WebGLUniformLocation | null = null;
    let uScroll: WebGLUniformLocation | null = null;
    let uScale: WebGLUniformLocation | null = null;

    if (gl) {
      const compile = (type: number, src: string) => {
        const sh = gl.createShader(type);
        if (!sh) return null;
        gl.shaderSource(sh, src);
        gl.compileShader(sh);
        if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
          gl.deleteShader(sh);
          return null;
        }
        return sh;
      };

      const vs = compile(gl.VERTEX_SHADER, VERT_SRC);
      const fs = compile(gl.FRAGMENT_SHADER, FRAG_SRC);
      if (vs && fs) {
        const prog = gl.createProgram();
        if (prog) {
          gl.attachShader(prog, vs);
          gl.attachShader(prog, fs);
          gl.linkProgram(prog);
          if (gl.getProgramParameter(prog, gl.LINK_STATUS)) {
            program = prog;
            gl.useProgram(program);
            const buf = gl.createBuffer();
            gl.bindBuffer(gl.ARRAY_BUFFER, buf);
            gl.bufferData(
              gl.ARRAY_BUFFER,
              new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
              gl.STATIC_DRAW
            );
            const loc = gl.getAttribLocation(program, "a_pos");
            gl.enableVertexAttribArray(loc);
            gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
            uTime = gl.getUniformLocation(program, "u_time");
            uRes = gl.getUniformLocation(program, "u_res");
            uMouse = gl.getUniformLocation(program, "u_mouse");
            uScroll = gl.getUniformLocation(program, "u_scroll");
            uScale = gl.getUniformLocation(program, "u_scale");
          }
        }
      }
    }

    const ctx2d = ovCanvas.getContext("2d");

    // 2. Deterministic 3D Polyhedra, Neural Nodes & Accretion Particles
    const phi = (1 + Math.sqrt(5)) / 2;
    const icoVerts: Vec3[] = [
      [-1, phi, 0],
      [1, phi, 0],
      [-1, -phi, 0],
      [1, -phi, 0],
      [0, -1, phi],
      [0, 1, phi],
      [0, -1, -phi],
      [0, 1, -phi],
      [phi, 0, -1],
      [phi, 0, 1],
      [-phi, 0, -1],
      [-phi, 0, 1],
    ].map(([x, y, z]) => {
      const len = Math.hypot(x, y, z);
      return { x: x / len, y: y / len, z: z / len };
    });

    const icoEdges: [number, number][] = [];
    for (let i = 0; i < icoVerts.length; i++) {
      for (let j = i + 1; j < icoVerts.length; j++) {
        const d = Math.hypot(
          icoVerts[i].x - icoVerts[j].x,
          icoVerts[i].y - icoVerts[j].y,
          icoVerts[i].z - icoVerts[j].z
        );
        if (d < 1.15) icoEdges.push([i, j]);
      }
    }

    const particles = Array.from({ length: 96 }, (_, i) => ({
      angle: (i / 96) * Math.PI * 2,
      radius: 0.25 + ((i * 37) % 100) / 115,
      speed: 0.35 + ((i * 19) % 40) / 55,
      yOffset: (((i * 53) % 100) / 100 - 0.5) * 1.4,
      size: 1.4 + (i % 3) * 0.9,
      token: i % 8 === 0 ? MATH_TOKENS[(i / 8) % MATH_TOKENS.length] : null,
      hue: i % 3 === 0 ? "#38bdf8" : i % 3 === 1 ? "#a78bfa" : "#fbbf24",
    }));

    const neuralNodes = Array.from({ length: 28 }, (_, i) => {
      const theta = i * 2.39996;
      const r = 0.25 + (i / 28) * 0.72;
      return {
        x: Math.cos(theta) * r * 1.25,
        y: (Math.sin(i * 1.7) * 0.65),
        z: Math.sin(theta) * r * 0.9,
      };
    });

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = window.innerWidth;
      const h = window.innerHeight;
      // Render WebGL shader at 0.75x DPR for rock-solid 60fps
      const glScale = Math.min(dpr, 1.5);
      glCanvas.width = Math.floor(w * glScale);
      glCanvas.height = Math.floor(h * glScale);
      ovCanvas.width = Math.floor(w * dpr);
      ovCanvas.height = Math.floor(h * dpr);
      if (gl) gl.viewport(0, 0, glCanvas.width, glCanvas.height);
    };

    resize();
    window.addEventListener("resize", resize);

    let rafId = 0;
    const t0 = performance.now();
    let smoothScroll = scrollProgressRef.current;

    const frame = (now: number) => {
      const elapsed = reducedMotion ? 0 : (now - t0) / 1000;
      const m = mouseRef.current;
      m.x += (m.tx - m.x) * 0.08;
      m.y += (m.ty - m.y) * 0.08;
      smoothScroll += (scrollProgressRef.current - smoothScroll) * 0.1;
      const scaleVal = scaleFactorRef.current;

      if (gl && program) {
        gl.useProgram(program);
        gl.uniform1f(uTime, elapsed);
        gl.uniform2f(uRes, glCanvas.width, glCanvas.height);
        gl.uniform2f(uMouse, m.x, m.y);
        gl.uniform1f(uScroll, smoothScroll);
        gl.uniform1f(uScale, scaleVal);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }

      if (ctx2d) {
        const w = ovCanvas.width;
        const h = ovCanvas.height;
        const minDim = Math.min(w, h);
        const cx = w * 0.5 + (m.x - 0.5) * w * 0.06;
        const cy = h * 0.5 - (m.y - 0.5) * h * 0.06;

        ctx2d.clearRect(0, 0, w, h);

        // Chapter weights
        const heroW = 1 - Math.min(1, smoothScroll / 0.25);
        const vortexW =
          smoothScroll < 0.22
            ? smoothScroll / 0.22
            : 1 - Math.min(1, Math.max(0, (smoothScroll - 0.36) / 0.16));
        const neuralW =
          smoothScroll < 0.42
            ? 0
            : smoothScroll < 0.72
            ? Math.min(1, (smoothScroll - 0.42) / 0.14)
            : 1 - Math.min(1, (smoothScroll - 0.72) / 0.18);
        const spiralW = Math.max(0, (smoothScroll - 0.72) / 0.28);

        // 1. Hero 3D Geometric Polyhedron (rotating wireframe + inner core)
        if (heroW > 0.02) {
          const rx = elapsed * 0.32 + (m.y - 0.5) * 0.7;
          const ry = elapsed * 0.45 + (m.x - 0.5) * 0.9;
          const rad = minDim * (0.28 + smoothScroll * 0.4);
          const fov = minDim * 1.4;
          const projected = icoVerts.map((v) => {
            const r = rotatePoint(v, rx, ry);
            const z = r.z * rad + fov * 0.9;
            const k = fov / Math.max(60, z);
            return {
              x: cx + w * 0.14 * (1 - smoothScroll) + r.x * rad * k,
              y: cy + r.y * rad * k,
            };
          });

          ctx2d.save();
          ctx2d.globalAlpha = heroW * 0.42;
          ctx2d.strokeStyle = "#38bdf8";
          ctx2d.lineWidth = Math.max(1, minDim * 0.002);
          ctx2d.beginPath();
          for (const [a, b] of icoEdges) {
            ctx2d.moveTo(projected[a].x, projected[a].y);
            ctx2d.lineTo(projected[b].x, projected[b].y);
          }
          ctx2d.stroke();

          ctx2d.fillStyle = "#c4b5fd";
          for (const pt of projected) {
            ctx2d.beginPath();
            ctx2d.arc(pt.x, pt.y, Math.max(2, minDim * 0.004), 0, Math.PI * 2);
            ctx2d.fill();
          }
          ctx2d.restore();
        }

        // 2. Orbiting Code Tokens & Gravitational Accretion Stream
        ctx2d.save();
        ctx2d.font = `600 ${Math.max(11, Math.round(minDim * 0.017))}px ui-monospace, SFMono-Regular, monospace`;
        for (let i = 0; i < particles.length; i++) {
          const p = particles[i];
          const ang =
            p.angle +
            elapsed * p.speed * (0.5 + vortexW * (0.7 + scaleVal * 1.2));
          const orbitTilt = 0.38 + vortexW * 0.42;
          const rx = Math.cos(ang) * p.radius * minDim * (0.48 - vortexW * 0.08);
          const ry =
            Math.sin(ang) * p.radius * minDim * 0.48 * orbitTilt +
            p.yOffset * minDim * 0.25 * (1 - vortexW * 0.7);
          const px = cx + (vortexW * w * 0.08) + rx;
          const py = cy + ry;

          ctx2d.globalAlpha = 0.35 + vortexW * 0.55;
          ctx2d.fillStyle = p.hue;
          ctx2d.beginPath();
          ctx2d.arc(px, py, p.size * (minDim / 750), 0, Math.PI * 2);
          ctx2d.fill();

          if (p.token && (heroW > 0.1 || vortexW > 0.1)) {
            ctx2d.globalAlpha = (heroW * 0.45 + vortexW * 0.6) * 0.85;
            ctx2d.fillStyle = i % 2 === 0 ? "#bae6fd" : "#fde68a";
            ctx2d.fillText(p.token, px + 8, py + 4);
          }
        }
        ctx2d.restore();

        // 3. Neural Graph Mesh (Stage 2–3)
        if (neuralW > 0.02) {
          const rx = elapsed * 0.18 + (m.y - 0.5) * 0.6;
          const ry = elapsed * 0.24 + (m.x - 0.5) * 0.8;
          const scale = minDim * 0.42;
          const pts = neuralNodes.map((n) => {
            const r = rotatePoint(n, rx, ry);
            const persp = 1.4 / (1.8 + r.z * 0.5);
            return {
              x: cx + r.x * scale * persp,
              y: cy + r.y * scale * persp,
              z: r.z,
            };
          });

          ctx2d.save();
          ctx2d.strokeStyle = "rgba(56, 189, 248, 0.32)";
          ctx2d.lineWidth = Math.max(1, minDim * 0.0018);
          ctx2d.globalAlpha = neuralW * 0.65;
          ctx2d.beginPath();
          for (let i = 0; i < pts.length; i++) {
            for (let j = i + 1; j < pts.length; j++) {
              const d = Math.hypot(pts[i].x - pts[j].x, pts[i].y - pts[j].y);
              if (d < minDim * 0.24) {
                ctx2d.moveTo(pts[i].x, pts[i].y);
                ctx2d.lineTo(pts[j].x, pts[j].y);
              }
            }
          }
          ctx2d.stroke();

          for (let i = 0; i < pts.length; i++) {
            ctx2d.fillStyle = i % 4 === 0 ? "#f43f5e" : "#38bdf8";
            ctx2d.beginPath();
            ctx2d.arc(pts[i].x, pts[i].y, Math.max(2.5, minDim * 0.0055), 0, Math.PI * 2);
            ctx2d.fill();
          }
          ctx2d.restore();
        }

        // 4. Final Chapter Binary Spiral Helix ("You are not a line of code" portal)
        if (spiralW > 0.02) {
          ctx2d.save();
          ctx2d.globalAlpha = spiralW * 0.72;
          ctx2d.font = `700 ${Math.max(10, Math.round(minDim * 0.015))}px ui-monospace, SFMono-Regular, monospace`;
          const count = 42;
          for (let i = 0; i < count; i++) {
            const p = i / count;
            const ang = p * Math.PI * 4.5 + elapsed * 0.9;
            const rad = minDim * (0.14 + Math.sin(p * Math.PI) * 0.22);
            const px = cx + Math.cos(ang) * rad;
            const py = h * (0.15 + p * 0.7);
            ctx2d.fillStyle = i % 2 === 0 ? "#38bdf8" : "#a78bfa";
            ctx2d.fillText(i % 2 === 0 ? "0110" : "1001", px, py);
          }
          ctx2d.restore();
        }
      }

      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
    };
  }, [reducedMotion, scaleFactorRef, scrollProgressRef]);

  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#020022]">
      <canvas
        ref={glCanvasRef}
        className="absolute inset-0 h-full w-full"
        aria-hidden="true"
      />
      <canvas
        ref={overlayCanvasRef}
        className="absolute inset-0 h-full w-full"
        aria-hidden="true"
      />
    </div>
  );
}
