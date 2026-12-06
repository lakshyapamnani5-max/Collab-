import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { SITE_CONFIG } from '../config/site';
import { CollabLogoMark } from './CollabLogoMark';

const LOGO_ASPECT = 1312 / 1199;

function detectWebGL(): { supported: boolean; isSoftwareGl: boolean } {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return { supported: false, isSoftwareGl: false };
  }
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return { supported: false, isSoftwareGl: false };
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    const isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    return { supported: true, isSoftwareGl };
  } catch {
    return { supported: false, isSoftwareGl: false };
  }
}

function createSoftHaloTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(size / 2, size / 2, 10, size / 2, size / 2, size / 2);
    grad.addColorStop(0, 'rgba(163, 72, 245, 0.34)');
    grad.addColorStop(0.38, 'rgba(121, 40, 232, 0.16)');
    grad.addColorStop(0.7, 'rgba(195, 76, 255, 0.04)');
    grad.addColorStop(1, 'rgba(8, 6, 16, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

interface CollabLogo3DProps {
  className?: string;
}

/**
 * Subtle Three.js 3D interpretation of the exact supplied COLLAB logo.
 * Preserves the original PNG art without redrawing, distorting, or recolouring it:
 * - Crisp front face renders the exact original logo texture in sRGB
 * - Subtle dark-violet depth stack behind it creates restrained sculptural thickness
 *   visible during gentle floating and slight sway rotation
 * - Soft violet/magenta studio lighting against a dark environment, zero surrounding clutter
 * - Automatically falls back to the static original PNG when WebGL is unavailable,
 *   while loading, or when prefers-reduced-motion is enabled.
 */
export default function CollabLogo3D({ className = '' }: CollabLogo3DProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const pointerRef = useRef({ x: 0, y: 0 });
  const [fallbackMode, setFallbackMode] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) {
      setFallbackMode(true);
      return;
    }

    const { supported, isSoftwareGl } = detectWebGL();
    if (!supported) {
      setFallbackMode(true);
      return;
    }

    const mount = containerRef.current;
    if (!mount) return;

    let disposed = false;
    let frameId = 0;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setFallbackMode(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.04;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setClearColor(0x000000, 0);

    const width = mount.clientWidth || 480;
    const height = mount.clientHeight || 480;
    renderer.setSize(width, height);
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();

    // Subtle procedural studio environment for physical sheen along edges
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(32, width / height, 0.1, 50);
    camera.position.set(0, 0, 5.4);

    // Restrained purple/violet studio lighting rig
    const hemiLight = new THREE.HemisphereLight(0xd9c2ff, 0x0d0818, 0.9);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xffffff, 1.05);
    keyLight.position.set(2.4, 2.8, 4.2);
    scene.add(keyLight);

    const violetRim = new THREE.PointLight(0xa348f5, 3.6, 12);
    violetRim.position.set(-2.6, 1.2, 2.2);
    scene.add(violetRim);

    const magentaFill = new THREE.PointLight(0xc34cff, 2.4, 12);
    magentaFill.position.set(2.6, -1.6, 1.8);
    scene.add(magentaFill);

    // Master logo group (no surrounding objects — pure focus on original COLLAB mark)
    const logoGroup = new THREE.Group();
    scene.add(logoGroup);

    const disposables: Array<{ dispose: () => void }> = [];

    // Soft radial violet ambient aura right behind the mark
    const haloTexture = createSoftHaloTexture();
    disposables.push(haloTexture);
    const haloGeo = new THREE.PlaneGeometry(4.6, 4.6);
    const haloMat = new THREE.MeshBasicMaterial({
      map: haloTexture,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      opacity: 0.9,
    });
    disposables.push(haloGeo, haloMat);
    const haloMesh = new THREE.Mesh(haloGeo, haloMat);
    haloMesh.position.set(0, 0, -0.35);
    logoGroup.add(haloMesh);

    const planeHeight = 3.9;
    const planeWidth = planeHeight * LOGO_ASPECT;
    const logoGeo = new THREE.PlaneGeometry(planeWidth, planeHeight);
    disposables.push(logoGeo);

    const textureLoader = new THREE.TextureLoader();
    textureLoader.load(
      SITE_CONFIG.logoUrl,
      (logoTex) => {
        if (disposed) {
          logoTex.dispose();
          return;
        }

        logoTex.colorSpace = THREE.SRGBColorSpace;
        logoTex.anisotropy = renderer.capabilities.getMaxAnisotropy();
        logoTex.minFilter = THREE.LinearMipmapLinearFilter;
        logoTex.magFilter = THREE.LinearFilter;
        disposables.push(logoTex);

        // Subtle rear extruded relief layers to create crisp 3D depth on slight rotation
        const depthSlices = 8;
        const depthSpan = 0.085;
        for (let i = depthSlices; i >= 1; i--) {
          const t = i / depthSlices;
          const sliceMat = new THREE.MeshStandardMaterial({
            map: logoTex,
            color: new THREE.Color('#3b1578').lerp(new THREE.Color('#6a22cc'), 1 - t),
            emissive: new THREE.Color('#7928E8'),
            emissiveMap: logoTex,
            emissiveIntensity: 0.14 * (1 - t * 0.65),
            roughness: 0.42,
            metalness: 0.25,
            transparent: true,
            alphaTest: 0.18,
            opacity: 0.92,
            depthWrite: true,
          });
          disposables.push(sliceMat);
          const sliceMesh = new THREE.Mesh(logoGeo, sliceMat);
          sliceMesh.position.z = -t * depthSpan;
          logoGroup.add(sliceMesh);
        }

        // Exact original front face — preserves authentic supplied colors & gradients
        const frontMat = new THREE.MeshStandardMaterial({
          map: logoTex,
          emissive: new THREE.Color('#ffffff'),
          emissiveMap: logoTex,
          emissiveIntensity: 0.42,
          roughness: 0.26,
          metalness: 0.12,
          transparent: true,
          alphaTest: 0.04,
          side: THREE.FrontSide,
        });
        disposables.push(frontMat);

        const frontMesh = new THREE.Mesh(logoGeo, frontMat);
        frontMesh.position.z = 0.004;
        logoGroup.add(frontMesh);

        // Subtle rear specular face for edge completeness
        const backMat = new THREE.MeshStandardMaterial({
          map: logoTex,
          color: new THREE.Color('#4d1c9c'),
          roughness: 0.5,
          metalness: 0.2,
          transparent: true,
          alphaTest: 0.15,
          side: THREE.BackSide,
        });
        disposables.push(backMat);
        const backMesh = new THREE.Mesh(logoGeo, backMat);
        backMesh.position.z = -depthSpan - 0.004;
        logoGroup.add(backMesh);

        if (!isSoftwareGl) {
          renderer.compile(scene, camera);
        }

        setReady(true);
      },
      undefined,
      () => {
        if (!disposed) {
          setFallbackMode(true);
        }
      }
    );

    const handlePointerMove = (event: PointerEvent) => {
      const rect = mount.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      const nx = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = -(((event.clientY - rect.top) / rect.height) * 2 - 1);
      pointerRef.current.x = THREE.MathUtils.clamp(nx, -1, 1);
      pointerRef.current.y = THREE.MathUtils.clamp(ny, -1, 1);
    };

    const handlePointerLeave = () => {
      pointerRef.current.x = 0;
      pointerRef.current.y = 0;
    };

    mount.addEventListener('pointermove', handlePointerMove, { passive: true });
    mount.addEventListener('pointerleave', handlePointerLeave, { passive: true });

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(1, Math.floor(entry.contentRect.width));
        const h = Math.max(1, Math.floor(entry.contentRect.height));
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      }
    });
    resizeObserver.observe(mount);

    const clock = new THREE.Clock();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext();
      if (typeof WebGL2RenderingContext !== 'undefined' && gl instanceof WebGL2RenderingContext) {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) return;
          const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
          if (state === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 5);
      } else {
        frameId = window.setTimeout(cb, 90);
      }
    }

    const tick = () => {
      if (disposed) return;
      const delta = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.getElapsedTime();

      // Gentle floating movement
      logoGroup.position.y = Math.sin(elapsed * 0.95) * 0.11;

      // Very slight natural sway + restrained cursor tilt
      const targetRotY = Math.sin(elapsed * 0.55) * 0.14 + pointerRef.current.x * 0.14;
      const targetRotX = Math.cos(elapsed * 0.45) * 0.06 - pointerRef.current.y * 0.1;

      logoGroup.rotation.y = THREE.MathUtils.damp(logoGroup.rotation.y, targetRotY, 3.2, delta);
      logoGroup.rotation.x = THREE.MathUtils.damp(logoGroup.rotation.x, targetRotX, 3.2, delta);

      // Subtle breathing of ambient purple rim lighting
      violetRim.intensity = 3.4 + Math.sin(elapsed * 0.8) * 0.45;
      magentaFill.intensity = 2.2 + Math.cos(elapsed * 0.7) * 0.35;

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = window.requestAnimationFrame(tick);
      }
    };

    tick();

    return () => {
      disposed = true;
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      resizeObserver.disconnect();
      mount.removeEventListener('pointermove', handlePointerMove);
      mount.removeEventListener('pointerleave', handlePointerLeave);

      disposables.forEach((item) => item.dispose());
      envTarget.dispose();
      renderer.dispose();

      if (renderer.domElement.parentNode === mount) {
        mount.removeChild(renderer.domElement);
      }
    };
  }, []);

  if (fallbackMode) {
    return (
      <div className={`relative flex items-center justify-center ${className}`}>
        <CollabLogoMark size="hero" priority />
      </div>
    );
  }

  return (
    <div
      className={`relative flex items-center justify-center w-full h-[420px] xl:h-[500px] ${className}`}
      aria-label="COLLAB glowing 3D logo"
    >
      {/* Static original logo stays visible until WebGL scene finishes first texture upload */}
      <div
        className={`absolute inset-0 flex items-center justify-center transition-opacity duration-500 pointer-events-none ${
          ready ? 'opacity-0' : 'opacity-100'
        }`}
      >
        <CollabLogoMark size="hero" priority />
      </div>

      {/* Dedicated WebGL canvas container */}
      <div
        ref={containerRef}
        className={`w-full h-full transition-opacity duration-700 ${
          ready ? 'opacity-100' : 'opacity-0'
        }`}
      />
    </div>
  );
}
