import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

/**
 * Generates deterministic 3D target coordinates forming the Eerevna Labs
 * geometric identity: concentric astronomical orbital rings bridged by a
 * stylized hexagonal research prism & central E-axis lattice.
 */
function buildEmblemTargets(count: number): Float32Array {
  const targets = new Float32Array(count * 3);
  const outerRingCount = Math.floor(count * 0.34);
  const innerRingCount = Math.floor(count * 0.24);
  const hexNodesCount = Math.floor(count * 0.22);

  for (let i = 0; i < count; i++) {
    let x = 0;
    let y = 0;
    let z = 0;

    if (i < outerRingCount) {
      const t = (i / outerRingCount) * Math.PI * 2;
      const r = 2.05;
      x = Math.cos(t) * r;
      y = Math.sin(t) * r * 0.78;
      z = Math.sin(t * 2) * 0.35;
    } else if (i < outerRingCount + innerRingCount) {
      const k = i - outerRingCount;
      const t = (k / innerRingCount) * Math.PI * 2;
      const r = 1.28;
      x = Math.cos(t) * r;
      y = Math.sin(t) * r;
      z = Math.cos(t * 3) * 0.28;
    } else if (i < outerRingCount + innerRingCount + hexNodesCount) {
      // Stylized geometric 'E' spine + three precision research bars inside the core
      const k = i - outerRingCount - innerRingCount;
      const frac = k / Math.max(1, hexNodesCount - 1);
      if (frac < 0.36) {
        const p = frac / 0.36;
        x = -0.45;
        y = -0.62 + p * 1.24;
        z = 0.08;
      } else if (frac < 0.58) {
        const p = (frac - 0.36) / 0.22;
        x = -0.45 + p * 0.92;
        y = 0.62;
        z = 0.08;
      } else if (frac < 0.78) {
        const p = (frac - 0.58) / 0.2;
        x = -0.45 + p * 0.74;
        y = 0.0;
        z = 0.12;
      } else {
        const p = (frac - 0.78) / 0.22;
        x = -0.45 + p * 0.92;
        y = -0.62;
        z = 0.08;
      }
    } else {
      // Inclined meridian research arc
      const k = i - outerRingCount - innerRingCount - hexNodesCount;
      const rem = count - (outerRingCount + innerRingCount + hexNodesCount);
      const t = (k / Math.max(1, rem)) * Math.PI * 2;
      const r = 1.72;
      x = Math.cos(t) * r * 0.68 - Math.sin(t) * 0.5;
      y = Math.sin(t) * r * 0.95;
      z = Math.cos(t) * 0.65;
    }

    targets[i * 3] = x;
    targets[i * 3 + 1] = y;
    targets[i * 3 + 2] = z;
  }

  return targets;
}

export function ParticleLogoCanvas() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [webglUnavailable, setWebglUnavailable] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    if (reducedMotion) return;
    const container = mountRef.current;
    if (!container) return;

    // Detect software WebGL cleanly from GPU renderer string (never UA)
    let isSoftwareGl = false;
    let hasWebgl = true;
    try {
      const probe = document.createElement('canvas').getContext('webgl2');
      if (!probe) {
        const probe1 = document.createElement('canvas').getContext('webgl');
        if (!probe1) {
          hasWebgl = false;
        } else {
          isSoftwareGl = true;
          probe1.getExtension('WEBGL_lose_context')?.loseContext();
        }
      } else {
        const ext = probe.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
        const gpu = String(probe.getParameter(param));
        probe.getExtension('WEBGL_lose_context')?.loseContext();
        isSoftwareGl =
          /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      }
    } catch {
      hasWebgl = false;
    }

    if (!hasWebgl) {
      setWebglUnavailable(true);
      return;
    }

    const width = container.clientWidth || 520;
    const height = container.clientHeight || 420;
    const isMobile = width < 500;
    const PARTICLE_COUNT = isMobile ? 96 : 148;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    camera.position.set(0, 0, 6.2);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2),
    );
    renderer.setSize(width, height);
    renderer.setClearColor(0x000000, 0);
    container.appendChild(renderer.domElement);

    const group = new THREE.Group();
    scene.add(group);

    // Particle start positions (dispersed field) and emblem targets
    const targets = buildEmblemTargets(PARTICLE_COUNT);
    const positions = new Float32Array(PARTICLE_COUNT * 3);
    const starts = new Float32Array(PARTICLE_COUNT * 3);
    const colors = new Float32Array(PARTICLE_COUNT * 3);

    const colorCyan = new THREE.Color('#38BDF8');
    const colorViolet = new THREE.Color('#9583C7');
    const colorIvory = new THREE.Color('#F8F7F2');

    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const angle = (i * 2.39996) % (Math.PI * 2);
      const spread = 3.2 + (i % 7) * 0.42;
      const sx = Math.cos(angle) * spread;
      const sy = Math.sin(angle) * spread * 0.72;
      const sz = ((i % 9) - 4) * 0.45;

      starts[i * 3] = sx;
      starts[i * 3 + 1] = sy;
      starts[i * 3 + 2] = sz;
      positions[i * 3] = sx;
      positions[i * 3 + 1] = sy;
      positions[i * 3 + 2] = sz;

      const c =
        i % 5 === 0 ? colorCyan : i % 3 === 0 ? colorViolet : colorIvory;
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }

    const pointGeo = new THREE.BufferGeometry();
    const posAttr = new THREE.BufferAttribute(positions, 3);
    pointGeo.setAttribute('position', posAttr);
    pointGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const pointMat = new THREE.PointsMaterial({
      size: isMobile ? 0.095 : 0.085,
      vertexColors: true,
      transparent: true,
      opacity: 0.92,
      sizeAttenuation: true,
    });
    const pointsMesh = new THREE.Points(pointGeo, pointMat);
    group.add(pointsMesh);

    // Build deterministic interconnected research graph edges between neighboring targets
    const edgeIndices: number[] = [];
    const maxDistSq = 0.72 * 0.72;
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      let links = 0;
      for (let j = i + 1; j < PARTICLE_COUNT && links < 3; j++) {
        const dx = targets[i * 3] - targets[j * 3];
        const dy = targets[i * 3 + 1] - targets[j * 3 + 1];
        const dz = targets[i * 3 + 2] - targets[j * 3 + 2];
        if (dx * dx + dy * dy + dz * dz < maxDistSq) {
          edgeIndices.push(i, j);
          links++;
        }
      }
    }

    const linePositions = new Float32Array(edgeIndices.length * 3);
    const lineGeo = new THREE.BufferGeometry();
    const linePosAttr = new THREE.BufferAttribute(linePositions, 3);
    lineGeo.setAttribute('position', linePosAttr);
    const lineMat = new THREE.LineBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.22,
    });
    const linesMesh = new THREE.LineSegments(lineGeo, lineMat);
    group.add(linesMesh);

    // Subtle geometric calibration orbit ring
    const ringGeo = new THREE.RingGeometry(2.26, 2.275, 96);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x7c6ba8,
      transparent: true,
      opacity: 0.35,
      side: THREE.DoubleSide,
    });
    const outerCalibrationRing = new THREE.Mesh(ringGeo, ringMat);
    group.add(outerCalibrationRing);

    let pointerX = 0;
    let pointerY = 0;
    const onPointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      pointerX = ((e.clientX - rect.left) / rect.width - 0.5) * 0.35;
      pointerY = ((e.clientY - rect.top) / rect.height - 0.5) * 0.28;
    };
    container.addEventListener('pointermove', onPointerMove, { passive: true });

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || 520;
      const h = container.clientHeight || 420;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (typeof gl.fenceSync !== 'function') {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function tick() {
      if (disposed) return;
      const dt = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.getElapsedTime();

      // Smooth 2.4-second settle into the Eerevna Labs research emblem
      const rawProgress = Math.min(elapsed / 2.4, 1);
      const easeOutCubic = 1 - Math.pow(1 - rawProgress, 3);

      for (let i = 0; i < PARTICLE_COUNT; i++) {
        const ix = i * 3;
        const drift =
          rawProgress >= 1
            ? Math.sin(elapsed * 0.7 + i * 0.37) * 0.025
            : 0;
        positions[ix] =
          starts[ix] + (targets[ix] - starts[ix]) * easeOutCubic + drift;
        positions[ix + 1] =
          starts[ix + 1] +
          (targets[ix + 1] - starts[ix + 1]) * easeOutCubic +
          drift * 0.7;
        positions[ix + 2] =
          starts[ix + 2] + (targets[ix + 2] - starts[ix + 2]) * easeOutCubic;
      }
      posAttr.needsUpdate = true;

      for (let e = 0; e < edgeIndices.length; e += 2) {
        const a = edgeIndices[e] * 3;
        const b = edgeIndices[e + 1] * 3;
        const out = e * 3;
        linePositions[out] = positions[a];
        linePositions[out + 1] = positions[a + 1];
        linePositions[out + 2] = positions[a + 2];
        linePositions[out + 3] = positions[b];
        linePositions[out + 4] = positions[b + 1];
        linePositions[out + 5] = positions[b + 2];
      }
      linePosAttr.needsUpdate = true;
      lineMat.opacity = 0.06 + easeOutCubic * 0.24;

      // Calm damped orbital equilibrium
      const targetRotY = Math.sin(elapsed * 0.25) * 0.16 + pointerX;
      const targetRotX = Math.cos(elapsed * 0.2) * 0.08 + pointerY;
      group.rotation.y = THREE.MathUtils.damp(
        group.rotation.y,
        targetRotY,
        3.2,
        dt,
      );
      group.rotation.x = THREE.MathUtils.damp(
        group.rotation.x,
        targetRotX,
        3.2,
        dt,
      );
      outerCalibrationRing.rotation.z = elapsed * 0.04;

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', onResize);
      container.removeEventListener('pointermove', onPointerMove);
      pointGeo.dispose();
      pointMat.dispose();
      lineGeo.dispose();
      lineMat.dispose();
      ringGeo.dispose();
      ringMat.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [reducedMotion]);

  if (reducedMotion || webglUnavailable) {
    return (
      <div
        className="relative flex h-[340px] w-full items-center justify-center md:h-[430px]"
        aria-label="Eerevna Labs geometric research constellation emblem"
      >
        <svg
          viewBox="0 0 360 360"
          className="h-72 w-72 md:h-88 md:w-88"
          fill="none"
          aria-hidden="true"
        >
          <circle
            cx="180"
            cy="180"
            r="148"
            stroke="#7C6BA8"
            strokeOpacity="0.45"
            strokeWidth="1"
          />
          <ellipse
            cx="180"
            cy="180"
            rx="132"
            ry="102"
            stroke="#38BDF8"
            strokeOpacity="0.55"
            strokeWidth="1"
          />
          <circle
            cx="180"
            cy="180"
            r="84"
            stroke="#F8F7F2"
            strokeOpacity="0.3"
            strokeWidth="1"
            strokeDasharray="4 6"
          />
          <path
            d="M150 132 H214 M150 180 H202 M150 228 H214 M150 132 V228"
            stroke="#F8F7F2"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          {[
            [150, 132],
            [214, 132],
            [150, 180],
            [202, 180],
            [150, 228],
            [214, 228],
            [48, 180],
            [312, 180],
            [180, 78],
            [180, 282],
          ].map(([cx, cy], idx) => (
            <circle
              key={idx}
              cx={cx}
              cy={cy}
              r="3.5"
              fill={idx % 2 === 0 ? '#38BDF8' : '#F8F7F2'}
            />
          ))}
        </svg>
      </div>
    );
  }

  return (
    <div className="relative h-[340px] w-full md:h-[430px]">
      <div
        ref={mountRef}
        className="h-full w-full"
        aria-label="Animated Eerevna Labs interconnected particle research emblem"
      />
      <div className="pointer-events-none absolute inset-x-0 bottom-3 flex items-center justify-center">
        <span className="font-mono text-[11px] tracking-widest text-[#94A3B8]">
          EEREVNA LABS · INTERDISCIPLINARY RESEARCH CONSTELLATION
        </span>
      </div>
    </div>
  );
}
