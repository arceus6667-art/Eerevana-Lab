import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { useTheme } from '../../context/ThemeContext.tsx';
import { BRAND_ASSETS } from '../../lib/assets.ts';

/**
 * Interactive 3D Sapphire & Gold Neural Constellation Stage:
 * - Faceted sapphire geodesic shell echoing the official Eerevna Labs brain emblem
 * - Connected luminous champagne-gold neural constellation nodes
 * - Two tilted burnished-gold orbital rings with precision satellite nodes
 * - Official final Eerevna Labs logo suspended cleanly at the focal center
 * - Pointer-reactive parallax + click-drag 3D orbit
 */
export function ParticleLogoCanvas() {
  const { isDark } = useTheme();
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
    camera.position.set(0, 0, 6.4);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2),
    );
    renderer.setSize(width, height);
    renderer.setClearColor(0x000000, 0);
    container.appendChild(renderer.domElement);

    // Warm champagne-gold + cerulean studio lighting
    scene.add(new THREE.AmbientLight(0xf5e5b8, 0.7));

    const keyLight = new THREE.DirectionalLight(0xdfbd69, 2.2);
    keyLight.position.set(4.5, 5.5, 5.5);
    scene.add(keyLight);

    const sapphireRim = new THREE.PointLight(0x2864ab, 16, 20);
    sapphireRim.position.set(-4.2, -2.5, 3.4);
    scene.add(sapphireRim);

    const warmAccent = new THREE.PointLight(0xc9a24b, 12, 18);
    warmAccent.position.set(3.8, -3.2, -2.5);
    scene.add(warmAccent);

    const rootGroup = new THREE.Group();
    scene.add(rootGroup);

    const disposableGeos: THREE.BufferGeometry[] = [];
    const disposableMats: THREE.Material[] = [];

    // 1. Subtle Faceted Sapphire Geodesic Aura behind the logo
    const shellGeo = new THREE.IcosahedronGeometry(2.08, 1);
    const shellEdges = new THREE.EdgesGeometry(shellGeo);
    const shellMat = new THREE.LineBasicMaterial({
      color: 0xc9a24b,
      transparent: true,
      opacity: 0.2,
    });
    const shellWire = new THREE.LineSegments(shellEdges, shellMat);
    rootGroup.add(shellWire);
    disposableGeos.push(shellGeo, shellEdges);
    disposableMats.push(shellMat);

    // 2. Two Tilted Burnished-Gold Orbital Rings with Satellites
    const orbitConfigs = [
      {
        radius: 2.38,
        tube: 0.014,
        color: 0xdfbd69,
        rx: 1.18,
        ry: 0.36,
        speed: 0.42,
        satColor: 0xf5e5b8,
      },
      {
        radius: 2.66,
        tube: 0.011,
        color: 0x2864ab,
        rx: -0.96,
        ry: 0.72,
        speed: -0.32,
        satColor: 0xdfbd69,
      },
    ];

    const orbitPivots: {
      pivot: THREE.Group;
      speed: number;
      radius: number;
      sat: THREE.Mesh;
    }[] = [];

    orbitConfigs.forEach((cfg, idx) => {
      const pivot = new THREE.Group();
      pivot.rotation.set(cfg.rx, cfg.ry, idx * 0.45);

      const torusGeo = new THREE.TorusGeometry(cfg.radius, cfg.tube, 16, 112);
      const torusMat = new THREE.MeshStandardMaterial({
        color: cfg.color,
        emissive: cfg.color,
        emissiveIntensity: 0.35,
        metalness: 0.78,
        roughness: 0.24,
        transparent: true,
        opacity: 0.65,
      });
      pivot.add(new THREE.Mesh(torusGeo, torusMat));

      const satGeo = new THREE.SphereGeometry(0.068, 16, 16);
      const satMat = new THREE.MeshStandardMaterial({
        color: cfg.satColor,
        emissive: cfg.satColor,
        emissiveIntensity: 0.95,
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

    // 3. 3D Gold & Sapphire Neural Constellation Cloud
    const NODE_COUNT = isMobile ? 54 : 88;
    const positions = new Float32Array(NODE_COUNT * 3);
    const colors = new Float32Array(NODE_COUNT * 3);
    const cGold = new THREE.Color('#EBD18D');
    const cWarmGold = new THREE.Color('#C9A24B');
    const cSapphire = new THREE.Color('#60A5FA');

    for (let i = 0; i < NODE_COUNT; i++) {
      const phi = Math.acos(1 - (2 * (i + 0.5)) / NODE_COUNT);
      const theta = Math.PI * (1 + Math.sqrt(5)) * i;
      const r = 2.15 + (i % 5) * 0.24;
      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
      positions[i * 3 + 2] = r * Math.cos(phi);

      const c = i % 3 === 0 ? cGold : i % 4 === 0 ? cSapphire : cWarmGold;
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }

    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    starGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    const starMat = new THREE.PointsMaterial({
      size: isMobile ? 0.068 : 0.062,
      vertexColors: true,
      transparent: true,
      opacity: 0.88,
      sizeAttenuation: true,
    });
    const stars = new THREE.Points(starGeo, starMat);
    rootGroup.add(stars);
    disposableGeos.push(starGeo);
    disposableMats.push(starMat);

    // Subtle connecting gold synaptic lines between nearby outer nodes
    const lineCoords: number[] = [];
    const maxDistSq = 1.45 * 1.45;
    for (let i = 0; i < NODE_COUNT; i++) {
      let links = 0;
      for (let j = i + 1; j < NODE_COUNT && links < 2; j++) {
        const dx = positions[i * 3] - positions[j * 3];
        const dy = positions[i * 3 + 1] - positions[j * 3 + 1];
        const dz = positions[i * 3 + 2] - positions[j * 3 + 2];
        if (dx * dx + dy * dy + dz * dz < maxDistSq) {
          lineCoords.push(
            positions[i * 3],
            positions[i * 3 + 1],
            positions[i * 3 + 2],
            positions[j * 3],
            positions[j * 3 + 1],
            positions[j * 3 + 2],
          );
          links++;
        }
      }
    }
    const lineGeo = new THREE.BufferGeometry();
    lineGeo.setAttribute(
      'position',
      new THREE.Float32BufferAttribute(lineCoords, 3),
    );
    const lineMat = new THREE.LineBasicMaterial({
      color: 0xdfbd69,
      transparent: true,
      opacity: 0.22,
    });
    const lines = new THREE.LineSegments(lineGeo, lineMat);
    rootGroup.add(lines);
    disposableGeos.push(lineGeo);
    disposableMats.push(lineMat);

    // Interactive pointer parallax + drag-to-orbit
    let targetRotX = 0.08;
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
        targetRotY = ((e.clientX - rect.left) / rect.width - 0.5) * 0.48;
        targetRotX = ((e.clientY - rect.top) / rect.height - 0.5) * 0.34;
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

      rootGroup.rotation.y +=
        (targetRotY + dragOffsetY + t * 0.09 - rootGroup.rotation.y) * 0.05;
      rootGroup.rotation.x += (targetRotX + dragOffsetX - rootGroup.rotation.x) * 0.05;
      shellWire.rotation.y = -t * 0.08;
      shellWire.rotation.z = t * 0.05;

      orbitPivots.forEach((item, idx) => {
        const angle = t * item.speed + idx * 2.1;
        item.sat.position.set(
          Math.cos(angle) * item.radius,
          Math.sin(angle) * item.radius,
          0,
        );
        item.pivot.rotation.z += 0.0018 * (idx % 2 === 0 ? 1 : -1);
      });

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

  return (
    <div
      className={
        isDark
          ? 'relative flex h-[380px] w-full select-none items-center justify-center overflow-hidden rounded-2xl bg-[radial-gradient(circle_at_center,rgba(29,79,145,0.45)_0%,rgba(6,17,41,0.98)_72%)] transition-colors duration-300 sm:h-[440px]'
          : 'relative flex h-[380px] w-full select-none items-center justify-center overflow-hidden rounded-2xl bg-[radial-gradient(circle_at_center,rgba(201,162,75,0.16)_0%,rgba(243,239,230,0.85)_55%,rgba(255,255,255,0.98)_100%)] transition-colors duration-300 sm:h-[440px]'
      }
    >
      {!reducedMotion && !webglUnavailable && (
        <div
          ref={mountRef}
          aria-label="Interactive 3D Sapphire and Gold Constellation — drag to rotate"
          className="absolute inset-0 h-full w-full cursor-grab active:cursor-grabbing"
        />
      )}

      {/* Official Final Eerevna Labs Emblem suspended at center */}
      <div className="pointer-events-none relative z-10 flex flex-col items-center justify-center">
        <div className="animate-float-slow relative flex items-center justify-center">
          <div
            aria-hidden="true"
            className={
              isDark
                ? 'absolute h-52 w-52 rounded-full bg-[#DFBD69]/18 blur-3xl sm:h-60 sm:w-60'
                : 'absolute h-52 w-52 rounded-full bg-[#1D4F91]/12 blur-3xl sm:h-60 sm:w-60'
            }
          />
          <img
            src={BRAND_ASSETS.logo}
            alt="Eerevna Labs Official Logo"
            className={
              isDark
                ? 'relative h-56 w-56 object-contain drop-shadow-[0_18px_36px_rgba(6,17,41,0.85)] sm:h-64 sm:w-64'
                : 'relative h-56 w-56 object-contain drop-shadow-[0_16px_28px_rgba(11,31,75,0.22)] sm:h-64 sm:w-64'
            }
          />
        </div>
      </div>

      <div
        className={
          isDark
            ? 'pointer-events-none absolute bottom-3 left-4 right-4 z-10 flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.2em] text-[#DFBD69]/85'
            : 'pointer-events-none absolute bottom-3 left-4 right-4 z-10 flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.2em] text-[#9A7426]'
        }
      >
        <span>Eerevna Labs</span>
        <span>
          {reducedMotion || webglUnavailable ? 'eerevna.world' : 'Drag to orbit'}
        </span>
      </div>
    </div>
  );
}
