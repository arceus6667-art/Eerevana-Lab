import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

/**
 * Interactive 3D WebGL Research Core for Eerevna Labs:
 * - Faceted crystalline icosahedron core with physical-style metallic sheen
 * - Outer geodesic wireframe shell
 * - Three tilted 3D orbital torus rings with orbiting telemetry nodes
 * - 3D constellation particle cloud
 * - Pointer-reactive parallax + click-drag 3D spin
 */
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
    const height = container.clientHeight || 440;
    const isMobile = width < 500;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    camera.position.set(0, 0.15, 6.4);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2),
    );
    renderer.setSize(width, height);
    renderer.setClearColor(0x000000, 0);
    container.appendChild(renderer.domElement);

    // Three-point + rim studio lighting for crisp 3D depth
    const ambientLight = new THREE.AmbientLight(0xdbeafe, 0.75);
    scene.add(ambientLight);

    const keyLight = new THREE.DirectionalLight(0x22d3ee, 2.6);
    keyLight.position.set(4.5, 5.5, 5.5);
    scene.add(keyLight);

    const rimLight = new THREE.PointLight(0x34d399, 14, 18);
    rimLight.position.set(-4.2, -2.8, 3.2);
    scene.add(rimLight);

    const accentLight = new THREE.PointLight(0x3b82f6, 12, 18);
    accentLight.position.set(3.8, -3.5, -2.5);
    scene.add(accentLight);

    const rootGroup = new THREE.Group();
    scene.add(rootGroup);

    // 1. Central Faceted 3D Crystal Core
    const coreGeo = new THREE.IcosahedronGeometry(1.05, 0);
    const coreMat = new THREE.MeshStandardMaterial({
      color: 0x0ea5e9,
      emissive: 0x083344,
      emissiveIntensity: 0.65,
      metalness: 0.72,
      roughness: 0.18,
      flatShading: true,
    });
    const coreMesh = new THREE.Mesh(coreGeo, coreMat);
    rootGroup.add(coreMesh);

    // 2. Inner Glowing Octahedron Heart
    const heartGeo = new THREE.OctahedronGeometry(0.55, 0);
    const heartMat = new THREE.MeshBasicMaterial({
      color: 0x67e8f9,
      wireframe: true,
      transparent: true,
      opacity: 0.85,
    });
    const heartMesh = new THREE.Mesh(heartGeo, heartMat);
    rootGroup.add(heartMesh);

    // 3. Outer Geodesic Wireframe Cage
    const cageGeo = new THREE.IcosahedronGeometry(1.42, 1);
    const cageEdges = new THREE.EdgesGeometry(cageGeo);
    const cageMat = new THREE.LineBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.38,
    });
    const cageMesh = new THREE.LineSegments(cageEdges, cageMat);
    rootGroup.add(cageMesh);

    // 4. Three Tilted 3D Orbital Rings + Orbiting Satellites
    const orbitConfigs = [
      { radius: 1.92, tube: 0.018, color: 0x22d3ee, rx: 1.15, ry: 0.35, speed: 0.55, satColor: 0x67e8f9 },
      { radius: 2.22, tube: 0.014, color: 0x34d399, rx: -0.92, ry: 0.78, speed: -0.42, satColor: 0x6ee7b7 },
      { radius: 2.52, tube: 0.012, color: 0x3b82f6, rx: 0.45, ry: -1.1, speed: 0.31, satColor: 0x93c5fd },
    ];

    const orbitPivots: { pivot: THREE.Group; speed: number; radius: number; sat: THREE.Mesh }[] = [];
    const disposableGeos: THREE.BufferGeometry[] = [coreGeo, heartGeo, cageGeo, cageEdges];
    const disposableMats: THREE.Material[] = [coreMat, heartMat, cageMat];

    orbitConfigs.forEach((cfg, idx) => {
      const pivot = new THREE.Group();
      pivot.rotation.set(cfg.rx, cfg.ry, idx * 0.4);

      const torusGeo = new THREE.TorusGeometry(cfg.radius, cfg.tube, 16, 96);
      const torusMat = new THREE.MeshStandardMaterial({
        color: cfg.color,
        emissive: cfg.color,
        emissiveIntensity: 0.45,
        metalness: 0.5,
        roughness: 0.25,
        transparent: true,
        opacity: 0.72,
      });
      const torus = new THREE.Mesh(torusGeo, torusMat);
      pivot.add(torus);

      const satGeo = new THREE.SphereGeometry(0.085, 16, 16);
      const satMat = new THREE.MeshStandardMaterial({
        color: cfg.satColor,
        emissive: cfg.satColor,
        emissiveIntensity: 0.9,
        roughness: 0.15,
      });
      const sat = new THREE.Mesh(satGeo, satMat);
      sat.position.set(cfg.radius, 0, 0);
      pivot.add(sat);

      rootGroup.add(pivot);
      orbitPivots.push({ pivot, speed: cfg.speed, radius: cfg.radius, sat });
      disposableGeos.push(torusGeo, satGeo);
      disposableMats.push(torusMat, satMat);
    });

    // 5. 3D Constellation Starfield Cloud
    const PARTICLE_COUNT = isMobile ? 90 : 160;
    const positions = new Float32Array(PARTICLE_COUNT * 3);
    const colors = new Float32Array(PARTICLE_COUNT * 3);
    const cCyan = new THREE.Color('#22D3EE');
    const cMint = new THREE.Color('#34D399');
    const cWhite = new THREE.Color('#F8FAFC');

    for (let i = 0; i < PARTICLE_COUNT; i++) {
      // Fibonacci sphere distribution in 3D space
      const phi = Math.acos(1 - (2 * (i + 0.5)) / PARTICLE_COUNT);
      const theta = Math.PI * (1 + Math.sqrt(5)) * i;
      const r = 2.65 + (i % 5) * 0.28;
      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
      positions[i * 3 + 2] = r * Math.cos(phi);

      const c = i % 3 === 0 ? cCyan : i % 4 === 0 ? cMint : cWhite;
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }

    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    starGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    const starMat = new THREE.PointsMaterial({
      size: isMobile ? 0.06 : 0.055,
      vertexColors: true,
      transparent: true,
      opacity: 0.8,
      sizeAttenuation: true,
    });
    const stars = new THREE.Points(starGeo, starMat);
    rootGroup.add(stars);
    disposableGeos.push(starGeo);
    disposableMats.push(starMat);

    // Interactive pointer parallax + drag-to-rotate
    let targetRotX = 0.12;
    let targetRotY = 0;
    let isDragging = false;
    let lastX = 0;
    let lastY = 0;
    let dragOffsetX = 0;
    let dragOffsetY = 0;

    const onPointerDown = (e: PointerEvent) => {
      isDragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
    };
    const onPointerUp = () => {
      isDragging = false;
    };
    const onPointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      if (isDragging) {
        const dx = e.clientX - lastX;
        const dy = e.clientY - lastY;
        dragOffsetY += dx * 0.008;
        dragOffsetX += dy * 0.008;
        lastX = e.clientX;
        lastY = e.clientY;
      } else {
        targetRotY = ((e.clientX - rect.left) / rect.width - 0.5) * 0.65;
        targetRotX = ((e.clientY - rect.top) / rect.height - 0.5) * 0.45;
      }
    };

    container.addEventListener('pointerdown', onPointerDown, { passive: true });
    window.addEventListener('pointerup', onPointerUp, { passive: true });
    container.addEventListener('pointermove', onPointerMove, { passive: true });

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || 520;
      const h = container.clientHeight || 440;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    let rafId = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();

      // Smooth float + rotation
      rootGroup.position.y = Math.sin(t * 1.1) * 0.12;
      rootGroup.rotation.y += (targetRotY + dragOffsetY + t * 0.14 - rootGroup.rotation.y) * 0.06;
      rootGroup.rotation.x += (targetRotX + dragOffsetX - rootGroup.rotation.x) * 0.06;

      coreMesh.rotation.y = t * 0.32;
      coreMesh.rotation.x = t * 0.18;
      heartMesh.rotation.y = -t * 0.55;
      cageMesh.rotation.y = -t * 0.16;
      cageMesh.rotation.z = t * 0.1;

      orbitPivots.forEach((item, idx) => {
        const angle = t * item.speed + idx * 2.1;
        item.sat.position.set(
          Math.cos(angle) * item.radius,
          Math.sin(angle) * item.radius,
          0,
        );
        item.pivot.rotation.z += 0.0022 * (idx % 2 === 0 ? 1 : -1);
      });

      stars.rotation.y = t * 0.04;

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(rafId);
      container.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
      container.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('resize', onResize);
      disposableGeos.forEach((g) => g.dispose());
      disposableMats.forEach((m) => m.dispose());
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [reducedMotion]);

  if (reducedMotion || webglUnavailable) {
    return (
      <div
        aria-label="Eerevna Labs 3D Research Emblem"
        className="relative flex h-[380px] w-full items-center justify-center overflow-hidden rounded-2xl bg-[#070B19] sm:h-[430px]"
      >
        <svg viewBox="0 0 260 260" className="h-64 w-64" fill="none" aria-hidden="true">
          <defs>
            <linearGradient id="eerevna-grad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#22D3EE" />
              <stop offset="100%" stopColor="#34D399" />
            </linearGradient>
          </defs>
          <ellipse cx="130" cy="130" rx="108" ry="44" transform="rotate(-24 130 130)" stroke="#22D3EE" strokeOpacity="0.55" strokeWidth="1.5" />
          <ellipse cx="130" cy="130" rx="108" ry="44" transform="rotate(34 130 130)" stroke="#34D399" strokeOpacity="0.5" strokeWidth="1.5" />
          <polygon points="130,52 194,90 194,170 130,208 66,170 66,90" stroke="url(#eerevna-grad)" strokeWidth="2" fill="#0EA5E9" fillOpacity="0.14" />
          <circle cx="130" cy="130" r="28" fill="#22D3EE" fillOpacity="0.25" stroke="#67E8F9" strokeWidth="1.5" />
        </svg>
      </div>
    );
  }

  return (
    <div className="relative h-[380px] w-full select-none overflow-hidden rounded-2xl sm:h-[440px]">
      <div
        ref={mountRef}
        aria-label="Interactive 3D Eerevna Labs Research Core — drag to rotate"
        className="h-full w-full cursor-grab active:cursor-grabbing"
      />
      <div className="pointer-events-none absolute bottom-3 left-3 right-3 flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.18em] text-cyan-200/70">
        <span>3D Interactive Core</span>
        <span>Drag to orbit</span>
      </div>
    </div>
  );
}
