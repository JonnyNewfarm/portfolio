"use client";

import { Suspense, useEffect, useMemo, useRef, type RefObject } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useTexture } from "@react-three/drei";
import * as THREE from "three";

type Props = {
  areaRef: RefObject<HTMLDivElement | null>;
};

// Only the two confirmed existing image paths. Add more project images here.
const IMAGES = ["/services_1.jpg", "/services_2.jpg"];
const POOL_SIZE = 8;
const IMAGE_WIDTH = 255;
const SPAWN_DISTANCE = 76;
const MIN_SPAWN_INTERVAL = 55;
const LIFE = 1.05;
const FADE_IN = 0.16;
const FADE_OUT = 0.46;
const DISTORTION = 0.085;

const vertexShader = `
  uniform vec2 uVelocity;
  uniform float uWarp;
  varying vec2 vUv;
  void main() {
    vUv = uv;
    vec3 p = position;
    float bend = sin(uv.x * 3.14159265) * sin(uv.y * 3.14159265);
    p.xy -= uVelocity * bend * uWarp;
    p.z += bend * uWarp * 0.35;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`;

const fragmentShader = `
  uniform sampler2D uImage;
  uniform float uOpacity;
  uniform vec2 uVelocity;
  uniform float uWarp;
  varying vec2 vUv;
  void main() {
    vec2 uv = vUv;
    uv += uVelocity * sin(uv.y * 3.14159265) * uWarp * 0.14;
    vec4 color = texture2D(uImage, clamp(uv, 0.0, 1.0));
    gl_FragColor = vec4(color.rgb, color.a * uOpacity);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

type TrailItem = {
  born: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  image: number;
  rotation: number;
  size: number;
  order: number;
};

function emptyItem(): TrailItem {
  return {
    born: -Infinity,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    image: 0,
    rotation: 0,
    size: 1,
    order: 0,
  };
}

function aspectOf(texture: THREE.Texture) {
  const image = texture.image as
    { width?: number; height?: number } | undefined;
  return image?.width && image?.height ? image.width / image.height : 1;
}

function TrailScene({ areaRef }: Props) {
  const textures = useTexture(IMAGES);
  const { invalidate, viewport } = useThree();
  const meshes = useRef<
    (THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial> | null)[]
  >([]);
  const items = useRef<TrailItem[]>(
    Array.from({ length: POOL_SIZE }, emptyItem),
  );
  const sequence = useRef(0);

  const uniforms = useMemo(
    () =>
      Array.from({ length: POOL_SIZE }, () => ({
        uImage: { value: textures[0] },
        uOpacity: { value: 0 },
        uVelocity: { value: new THREE.Vector2() },
        uWarp: { value: 0 },
      })),
    [textures],
  );

  useEffect(() => {
    textures.forEach((texture) => {
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.needsUpdate = true;
    });
    invalidate();
  }, [textures, invalidate]);

  useEffect(() => {
    const area = areaRef.current;
    if (!area) return;
    let last: { x: number; y: number; time: number } | null = null;
    let spawn: { x: number; y: number; time: number } | null = null;

    const onMove = (event: PointerEvent) => {
      if (event.pointerType !== "mouse" && event.pointerType !== "pen") return;
      const rect = area.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;
      if (x < 0 || y < 0 || x > rect.width || y > rect.height) return;
      const now = performance.now();
      const dt = last ? Math.max(8, now - last.time) : 16;
      const vx = last
        ? THREE.MathUtils.clamp((x - last.x) / dt / 1.7, -1, 1)
        : 0;
      const vy = last
        ? THREE.MathUtils.clamp((y - last.y) / dt / 1.7, -1, 1)
        : 0;
      last = { x, y, time: now };
      if (
        spawn &&
        (Math.hypot(x - spawn.x, y - spawn.y) < SPAWN_DISTANCE ||
          now - spawn.time < MIN_SPAWN_INTERVAL)
      )
        return;
      spawn = { x, y, time: now };

      const order = sequence.current++;
      // Reuse an expired slot, otherwise recycle the oldest card.
      let slot = items.current.findIndex(
        (item) => now - item.born >= LIFE * 1000,
      );
      if (slot < 0) {
        slot = items.current.reduce(
          (oldest, item, index, all) =>
            item.born < all[oldest].born ? index : oldest,
          0,
        );
      }
      items.current[slot] = {
        born: now,
        x: x / rect.width,
        y: y / rect.height,
        vx,
        vy,
        image: order % textures.length,
        rotation: THREE.MathUtils.clamp(
          vx * -0.075 + (order % 2 ? 0.018 : -0.018),
          -0.095,
          0.095,
        ),
        size: 0.9 + (order % 3) * 0.075,
        order,
      };
      invalidate();
    };

    const resetPointer = () => {
      last = null;
      spawn = null;
    };
    area.addEventListener("pointermove", onMove, { passive: true });
    area.addEventListener("pointerleave", resetPointer);
    return () => {
      area.removeEventListener("pointermove", onMove);
      area.removeEventListener("pointerleave", resetPointer);
    };
  }, [areaRef, textures, invalidate]);

  useFrame(() => {
    const now = performance.now();
    let alive = false;
    items.current.forEach((item, index) => {
      const mesh = meshes.current[index];
      if (!mesh) return;
      const age = (now - item.born) / 1000;
      if (age >= LIFE || !Number.isFinite(age)) {
        mesh.visible = false;
        return;
      }
      alive = true;
      mesh.visible = true;
      mesh.renderOrder = item.order;
      const texture = textures[item.image];
      const aspect = aspectOf(texture);
      const width = Math.min(
        IMAGE_WIDTH * item.size,
        viewport.width * 0.62,
        viewport.height * 0.76 * aspect,
      );
      const height = width / aspect;
      const enter = THREE.MathUtils.smoothstep(age, 0, FADE_IN);
      const exit = THREE.MathUtils.smoothstep(age, LIFE - FADE_OUT, LIFE);
      const scale = 0.87 + enter * 0.13 - exit * 0.09;
      const follow = 1 - Math.exp(-age * 10);
      const drift = exit * 10;
      // Keep the full image inside its own canvas, away from all text.
      const padX = Math.min(viewport.width / 2, width * 0.57 + 5);
      const padY = Math.min(viewport.height / 2, height * 0.57 + 5);
      const px = THREE.MathUtils.clamp(
        item.x * viewport.width - item.vx * (1 - follow) * 28 + item.vx * drift,
        padX,
        viewport.width - padX,
      );
      const py = THREE.MathUtils.clamp(
        item.y * viewport.height -
          item.vy * (1 - follow) * 28 +
          item.vy * drift,
        padY,
        viewport.height - padY,
      );
      mesh.position.set(px - viewport.width / 2, viewport.height / 2 - py, 0);
      mesh.scale.set(width * scale, height * scale, 1);
      mesh.rotation.z = item.rotation * (1 - enter * 0.42);
      const u = mesh.material.uniforms;
      u.uImage.value = texture;
      u.uOpacity.value = enter * (1 - exit);
      u.uVelocity.value.set(item.vx, -item.vy);
      u.uWarp.value = DISTORTION * Math.exp(-age * 6);
    });
    // No continuous rendering when the pointer is idle and the trail is gone.
    if (alive) invalidate();
  });

  return (
    <>
      {uniforms.map((u, index) => (
        <mesh
          key={index}
          ref={(mesh) => {
            meshes.current[index] = mesh;
          }}
          visible={false}
          frustumCulled={false}
        >
          <planeGeometry args={[1, 1, 24, 12]} />
          <shaderMaterial
            uniforms={u}
            vertexShader={vertexShader}
            fragmentShader={fragmentShader}
            transparent
            depthTest={false}
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>
      ))}
    </>
  );
}

export default function ServicesImageTrail({ areaRef }: Props) {
  return (
    <div
      className="pointer-events-none absolute inset-0 overflow-hidden"
      aria-hidden="true"
    >
      <Canvas
        flat
        orthographic
        camera={{ position: [0, 0, 10], zoom: 1, near: 0.1, far: 100 }}
        dpr={[1, 1.5]}
        frameloop="demand"
        gl={{ alpha: true, antialias: true }}
        onCreated={({ gl }) => gl.setClearColor(0x000000, 0)}
        style={{ pointerEvents: "none", background: "transparent" }}
      >
        <Suspense fallback={null}>
          <TrailScene areaRef={areaRef} />
        </Suspense>
      </Canvas>
    </div>
  );
}
