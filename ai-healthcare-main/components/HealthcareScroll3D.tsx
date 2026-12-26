"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

/** Edit these values to adjust angle, framing, scroll spin, lighting, and metallic PBR finishes. */
export const DNA_ANIMATION_CONFIG = {
  modelPath: "/models/dna.glb",
  targetHeight: 9.0,
  canvasOpacity: 0.65,
  placement: {
    desktopOffsetXRatio: -0.15,
    desktopShiftX: 0.8, // +0.4 right so helix clears "Illustrative interface" caption
    mobileOffsetXRatio: 0.14,
  },
  tilt: {
    x: 0.25,
    z: 0.52, // ~-35.5 deg: sweeps diagonally from top-right down toward bottom-left
  },
  rotation: {
    startY: 0,
    endY: Math.PI * 1.5,
    idleSpeedRadPerSec: 0.14,
  },
  camera: {
    fov: 36,
    start: { x: 0, y: 0.15, z: 6.2 },
    end: { x: 0, y: -0.2, z: 5.75 },
  },
  scroll: {
    triggerSelector: "#landing-page-root",
    start: "top top",
    end: "bottom bottom",
    scrub: 1,
  },
  renderer: {
    toneMappingExposure: 0.72,
  },
  lighting: {
    ambientIntensity: 0.05,
    keyColor: 0xe2f1ec,
    keyIntensity: 1.4,
    keyPosition: { x: 6, y: 8, z: 6 }, // Cool soft-white top-right key
    rimColor: 0x94a3b8,
    rimIntensity: 0.9,
    rimPosition: { x: -6, y: 4, z: -5 }, // Subtle behind-left rim
  },
  materials: {
    backbone: {
      color: 0x6e8f85,
      metalness: 0.9,
      roughness: 0.28,
      envMapIntensity: 0.55,
    },
    rungs: {
      color: 0x334155,
      metalness: 0.85,
      roughness: 0.32,
      envMapIntensity: 0.4,
    },
  },
} as const;

function boostMetallicMaterial(mat: THREE.Material): void {
  if (!(mat instanceof THREE.MeshStandardMaterial)) return;

  const isBackbone =
    mat.name === "Material.001" || mat.color.r > mat.color.b + 0.15;
  const preset = isBackbone
    ? DNA_ANIMATION_CONFIG.materials.backbone
    : DNA_ANIMATION_CONFIG.materials.rungs;

  mat.color.setHex(preset.color);
  mat.metalness = preset.metalness;
  mat.roughness = preset.roughness;
  mat.envMapIntensity = preset.envMapIntensity;
  mat.side = THREE.DoubleSide;
  mat.needsUpdate = true;
}

export default function HealthcareScroll3D() {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    gsap.registerPlugin(ScrollTrigger);

    const width = container.clientWidth || window.innerWidth || 1280;
    const height = container.clientHeight || window.innerHeight || 720;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      DNA_ANIMATION_CONFIG.camera.fov,
      width / height,
      0.1,
      100,
    );
    camera.position.set(
      DNA_ANIMATION_CONFIG.camera.start.x,
      DNA_ANIMATION_CONFIG.camera.start.y,
      DNA_ANIMATION_CONFIG.camera.start.z,
    );

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
      });
    } catch {
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.setClearColor(0x000000, 0);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure =
      DNA_ANIMATION_CONFIG.renderer.toneMappingExposure;
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmrem.dispose();

    const ambientLight = new THREE.AmbientLight(
      0xffffff,
      DNA_ANIMATION_CONFIG.lighting.ambientIntensity,
    );
    const keyLight = new THREE.DirectionalLight(
      DNA_ANIMATION_CONFIG.lighting.keyColor,
      DNA_ANIMATION_CONFIG.lighting.keyIntensity,
    );
    keyLight.position.set(
      DNA_ANIMATION_CONFIG.lighting.keyPosition.x,
      DNA_ANIMATION_CONFIG.lighting.keyPosition.y,
      DNA_ANIMATION_CONFIG.lighting.keyPosition.z,
    );
    const rimLight = new THREE.DirectionalLight(
      DNA_ANIMATION_CONFIG.lighting.rimColor,
      DNA_ANIMATION_CONFIG.lighting.rimIntensity,
    );
    rimLight.position.set(
      DNA_ANIMATION_CONFIG.lighting.rimPosition.x,
      DNA_ANIMATION_CONFIG.lighting.rimPosition.y,
      DNA_ANIMATION_CONFIG.lighting.rimPosition.z,
    );
    scene.add(ambientLight, keyLight, rimLight);

    const tiltGroup = new THREE.Group();
    tiltGroup.rotation.set(
      DNA_ANIMATION_CONFIG.tilt.x,
      0,
      DNA_ANIMATION_CONFIG.tilt.z,
    );
    const spinGroup = new THREE.Group();
    spinGroup.rotation.y = DNA_ANIMATION_CONFIG.rotation.startY;
    const idleSpinGroup = new THREE.Group();
    spinGroup.add(idleSpinGroup);
    tiltGroup.add(spinGroup);
    scene.add(tiltGroup);

    const updatePlacement = () => {
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      const aspect = w / Math.max(h, 1);
      const visibleHeight =
        2 *
        Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) *
        camera.position.z;
      const visibleWidth = visibleHeight * aspect;
      tiltGroup.position.x =
        w >= 768
          ? visibleWidth * DNA_ANIMATION_CONFIG.placement.desktopOffsetXRatio +
          DNA_ANIMATION_CONFIG.placement.desktopShiftX
          : visibleWidth * DNA_ANIMATION_CONFIG.placement.mobileOffsetXRatio;
    };

    const renderScene = () => {
      updatePlacement();
      camera.lookAt(0, 0, 0);
      renderer.render(scene, camera);
    };
    renderScene();

    const resizeObserver = new ResizeObserver(() => {
      const nextWidth = container.clientWidth;
      const nextHeight = container.clientHeight;
      if (!nextWidth || !nextHeight) return;
      camera.aspect = nextWidth / nextHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(nextWidth, nextHeight);
      renderScene();
    });
    resizeObserver.observe(container);

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    const triggerEl =
      document.querySelector<HTMLElement>(
        DNA_ANIMATION_CONFIG.scroll.triggerSelector,
      ) ?? document.documentElement;

    const loadedDisposables: Array<{ dispose: () => void }> = [];

    const ctx = gsap.context(() => {
      if (prefersReducedMotion) {
        spinGroup.rotation.y = Math.PI * 0.35;
        renderScene();
        return;
      }

      const timeline = gsap.timeline({
        scrollTrigger: {
          trigger: triggerEl,
          start: DNA_ANIMATION_CONFIG.scroll.start,
          end: DNA_ANIMATION_CONFIG.scroll.end,
          scrub: DNA_ANIMATION_CONFIG.scroll.scrub,
          onUpdate: renderScene,
        },
      });

      timeline
        .to(
          camera.position,
          {
            x: DNA_ANIMATION_CONFIG.camera.end.x,
            y: DNA_ANIMATION_CONFIG.camera.end.y,
            z: DNA_ANIMATION_CONFIG.camera.end.z,
            ease: "none",
          },
          0,
        )
        .to(
          spinGroup.rotation,
          { y: DNA_ANIMATION_CONFIG.rotation.endY, ease: "none" },
          0,
        );
    }, container);

    let disposed = false;
    const onIdleTick = (_time: number, deltaMs: number) => {
      if (disposed || prefersReducedMotion) return;
      const dtSec = Math.min(deltaMs, 50) * 0.001;
      idleSpinGroup.rotation.y +=
        dtSec * DNA_ANIMATION_CONFIG.rotation.idleSpeedRadPerSec;
      renderScene();
    };
    if (!prefersReducedMotion) {
      gsap.ticker.add(onIdleTick);
    }

    const loader = new GLTFLoader();
    loader.load(
      DNA_ANIMATION_CONFIG.modelPath,
      (gltf) => {
        if (disposed) {
          gltf.scene.traverse((obj) => {
            if (obj instanceof THREE.Mesh) {
              obj.geometry?.dispose();
              const mats = Array.isArray(obj.material)
                ? obj.material
                : [obj.material];
              mats.forEach((m) => m?.dispose());
            }
          });
          return;
        }

        const uprightRoot =
          gltf.scene.getObjectByName("GLTF_SceneRootNode") ?? gltf.scene;
        const modelPivot = new THREE.Group();
        for (const child of [...uprightRoot.children]) {
          modelPivot.add(child);
        }

        modelPivot.traverse((obj) => {
          if (obj instanceof THREE.Mesh) {
            if (obj.geometry) loadedDisposables.push(obj.geometry);
            const mats = Array.isArray(obj.material)
              ? obj.material
              : [obj.material];
            for (const mat of mats) {
              if (!mat) continue;
              loadedDisposables.push(mat);
              boostMetallicMaterial(mat);
            }
          }
        });

        const box = new THREE.Box3().setFromObject(modelPivot);
        const size = box.getSize(new THREE.Vector3());
        const center = box.getCenter(new THREE.Vector3());
        const maxDim = Math.max(size.x, size.y, size.z) || 1;
        const scale = DNA_ANIMATION_CONFIG.targetHeight / maxDim;

        modelPivot.scale.setScalar(scale);
        modelPivot.position.sub(center.multiplyScalar(scale));

        idleSpinGroup.add(modelPivot);
        ScrollTrigger.refresh();
        renderScene();
      },
      undefined,
      () => { },
    );

    return () => {
      disposed = true;
      gsap.ticker.remove(onIdleTick);
      ctx.revert();
      resizeObserver.disconnect();
      envTarget.dispose();
      for (const item of loadedDisposables) {
        item.dispose();
      }
      renderer.dispose();
      container.innerHTML = "";
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
      style={{
        opacity: DNA_ANIMATION_CONFIG.canvasOpacity,
        filter: "blur(0.6px)",
        maskImage:
          "radial-gradient(circle at 88% 45%, black 35%, transparent 78%)",
        WebkitMaskImage:
          "radial-gradient(circle at 88% 45%, black 35%, transparent 78%)",
      }}
    >
      <div
        ref={containerRef}
        className="h-full w-full"
        style={{
          maskImage: "linear-gradient(to bottom, black 60%, transparent 100%)",
          WebkitMaskImage:
            "linear-gradient(to bottom, black 60%, transparent 100%)",
        }}
      />
    </div>
  );
}
