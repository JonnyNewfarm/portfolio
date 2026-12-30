"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useTexture } from "@react-three/drei";
import { useEffect, useMemo, useRef, type MutableRefObject } from "react";
import * as THREE from "three";
import type { Project } from "@/sanity/getProjects";
import {
  CARD_WIDTH,
  STACK,
  TARGET_Z,
  EDGE_BEND_STRENGTH,
  bendVertex,
  imageFragment,
  smoothstep,
  worldAt,
  scaleForWidth,
  type HitMap,
  type PointerMap,
  type ProgressRef,
  type TitleMap,
} from "./projectShared";

export default function ImageCard({
  projects,
  index,
  selected,
  hovered,
  hits,
  pointers,
  progress,
  target,
  handoff,
  titles,
  closing,
}: {
  projects: Project[];
  index: number;
  selected: number | null;
  hovered: string | null;
  hits: HitMap;
  pointers: PointerMap;
  progress: ProgressRef;
  target: MutableRefObject<HTMLDivElement | null>;
  handoff: ProgressRef;
  titles: TitleMap;
  closing: MutableRefObject<boolean>;
}) {
  const id = `cover-${index}`;
  const texture = useTexture(projects[index].images[0]);
  const { camera, size, gl } = useThree();

  const group = useRef<THREE.Group>(null);
  const photo = useRef<THREE.Mesh>(null);
  const titlePoint = useRef(new THREE.Vector3());

  const movingHit = useRef<THREE.Mesh>(null);
  const idleHit = useRef<THREE.Mesh>(null);

  const pointerSmooth = useRef(new THREE.Vector2());
  const velocity = useRef(new THREE.Vector2());
  const previous = useRef(new THREE.Vector3());

  const hoverValue = useRef(0);
  const initialized = useRef(false);
  const wasSelected = useRef(false);

  const startPos = useRef(new THREE.Vector3());
  const startRot = useRef(new THREE.Euler());
  const startScale = useRef(1);

  const closeStartProgress = useRef<number | null>(null);
  const closeStartPos = useRef(new THREE.Vector3());
  const closeStartRot = useRef(new THREE.Euler());
  const closeStartScale = useRef(1);

  const hoverLockedAfterClose = useRef(false);

  const spacing = STACK[1].x - STACK[0].x;

  const config = STACK[index] ?? {
    ...STACK[1],
    x: STACK[0].x + index * spacing,
  };

  const mobile = size.width < 430;
  const desktopScale = size.width >= 768 ? 1.3 : 1;
  const extraWidth = CARD_WIDTH * (desktopScale - 1);

  const homeX = mobile
    ? -1.25 + index * 2.2
    : config.x + extraWidth * (index + 0.5);

  const restYaw = 0;

  const image = texture.image as
    { width?: number; height?: number } | undefined;

  const aspect =
    image?.width && image?.height ? image.width / image.height : 2 / 3;

  const width = mobile ? 3.45 : CARD_WIDTH * desktopScale;
  const height = size.width >= 768 ? width / 0.8 : width / aspect;

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uHover: { value: 0 },
      uWorldScale: { value: 1 },
      uEdgeBend: { value: 0 },
      uOpacity: { value: 1 },
      uPointer: { value: new THREE.Vector2() },
      uMotion: { value: new THREE.Vector2() },
      uImageSize: { value: new THREE.Vector2(width, height) },
      uTexture: { value: texture },
    }),
    [texture, width, height],
  );

  useEffect(() => {
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = Math.min(8, gl.capabilities.getMaxAnisotropy());
    texture.needsUpdate = true;
  }, [texture, gl]);

  useEffect(() => {
    hits.current.set(id, {
      moving: movingHit.current,
      idle: idleHit.current,
    });

    pointers.current.set(id, new THREE.Vector2());

    return () => {
      hits.current.delete(id);
      pointers.current.delete(id);
    };
  }, [id, hits, pointers]);

  useEffect(() => {
    const unlockHover = (event: PointerEvent) => {
      if (event.movementX !== 0 || event.movementY !== 0) {
        hoverLockedAfterClose.current = false;
      }
    };

    window.addEventListener("pointermove", unlockHover, {
      passive: true,
    });

    return () => {
      window.removeEventListener("pointermove", unlockHover);
    };
  }, []);

  useFrame((state, rawDt) => {
    const root = group.current;

    if (!root) return;

    const dt = Math.min(rawDt, 0.05);
    const isSelected = selected === index;
    const title = titles.current.get(index);

    // INITIAL POSITION

    if (!initialized.current) {
      root.position.set(homeX, config.y, config.z);
      root.rotation.set(0, restYaw, config.roll);

      previous.current.copy(root.position);
      initialized.current = true;
    }

    // OPENING STATE

    if (isSelected && !wasSelected.current) {
      closeStartProgress.current = null;
      hoverLockedAfterClose.current = false;

      startPos.current.copy(root.position);
      startRot.current.copy(root.rotation);
      startScale.current = root.scale.x;
    }

    // RESET AFTER CLOSING

    if (!isSelected && wasSelected.current) {
      root.position.set(homeX, config.y, config.z);
      root.rotation.set(0, restYaw, config.roll);
      root.scale.setScalar(1);

      previous.current.copy(root.position);

      hoverValue.current = 0;
      pointerSmooth.current.set(0, 0);
      velocity.current.set(0, 0);

      hoverLockedAfterClose.current = true;
      closeStartProgress.current = null;
    }

    wasSelected.current = isSelected;

    // HOVER

    const isHovered =
      selected === null && hovered === id && !hoverLockedAfterClose.current;

    hoverValue.current = THREE.MathUtils.damp(
      hoverValue.current,
      isHovered ? 1 : 0,
      5,
      dt,
    );

    const h = hoverValue.current;

    const lift = THREE.MathUtils.smoothstep(h, 0, 0.62);
    const turn = THREE.MathUtils.smoothstep(h, 0.65, 0.98);

    const pointer = pointers.current.get(id);

    pointerSmooth.current.x = THREE.MathUtils.damp(
      pointerSmooth.current.x,
      isHovered ? (pointer?.x ?? 0) : 0,
      6,
      dt,
    );

    pointerSmooth.current.y = THREE.MathUtils.damp(
      pointerSmooth.current.y,
      isHovered ? (pointer?.y ?? 0) : 0,
      6,
      dt,
    );

    // SELECTED PROJECT

    if (isSelected) {
      const rect = target.current?.getBoundingClientRect();

      if (rect && rect.width && rect.height) {
        const pos = worldAt(
          camera,
          size,
          rect.left + rect.width / 2,
          rect.top + rect.height / 2,
          TARGET_Z,
        );

        const scale = scaleForWidth(
          camera,
          size.height,
          TARGET_Z,
          width,
          rect.width,
        );

        const t = smoothstep(progress.current.value);

        // CLOSING

        if (closing.current || closeStartProgress.current !== null) {
          if (closeStartProgress.current === null) {
            closeStartProgress.current = progress.current.value;

            closeStartPos.current.copy(startPos.current).lerp(pos, t);

            closeStartScale.current = THREE.MathUtils.lerp(
              startScale.current,
              scale,
              t,
            );

            closeStartRot.current.set(
              THREE.MathUtils.lerp(startRot.current.x, 0, t),
              THREE.MathUtils.lerp(startRot.current.y, 0, t),
              0,
            );
          }

          const start = closeStartProgress.current;

          const returnT =
            start > 0.0001 ? smoothstep(progress.current.value / start) : 0;

          root.position
            .set(homeX, config.y, config.z)
            .lerp(closeStartPos.current, returnT);

          root.scale.setScalar(
            THREE.MathUtils.lerp(1, closeStartScale.current, returnT),
          );

          root.rotation.set(
            THREE.MathUtils.lerp(0, closeStartRot.current.x, returnT),
            THREE.MathUtils.lerp(restYaw, closeStartRot.current.y, returnT),
            THREE.MathUtils.lerp(config.roll, closeStartRot.current.z, returnT),
          );
        } else {
          // OPENING

          root.position.copy(startPos.current).lerp(pos, t);

          root.scale.setScalar(
            THREE.MathUtils.lerp(startScale.current, scale, t),
          );

          root.rotation.set(
            THREE.MathUtils.lerp(startRot.current.x, 0, t),
            THREE.MathUtils.lerp(startRot.current.y, 0, t),
            0,
          );
        }

        root.visible = handoff.current.value < 0.999;
      }
    } else {
      // IDLE / HOVER

      root.visible = true;

      root.position.x = THREE.MathUtils.damp(
        root.position.x,
        homeX + pointerSmooth.current.x * 0.045 * turn,
        8.5,
        dt,
      );

      root.rotation.z = THREE.MathUtils.damp(
        root.rotation.z,
        config.roll * (1 - turn),
        8,
        dt,
      );

      root.position.y = THREE.MathUtils.damp(
        root.position.y,
        config.y + 0.025 * lift + pointerSmooth.current.y * 0.04 * turn,
        8.5,
        dt,
      );

      root.position.z = THREE.MathUtils.damp(root.position.z, config.z, 8, dt);

      root.rotation.y = THREE.MathUtils.damp(
        root.rotation.y,
        restYaw * (1 - turn),
        8,
        dt,
      );

      root.rotation.x = THREE.MathUtils.damp(
        root.rotation.x,
        -pointerSmooth.current.y * 0.02 * turn,
        8,
        dt,
      );

      root.scale.setScalar(
        THREE.MathUtils.damp(root.scale.x, 1 + lift * 0.04, 9, dt),
      );
    }

    // FINAL CLOSE POSITION

    if (
      isSelected &&
      (closing.current || closeStartProgress.current !== null) &&
      progress.current.value <= 0.0001
    ) {
      root.position.set(homeX, config.y, config.z);
      root.rotation.set(0, restYaw, config.roll);
      root.scale.setScalar(1);

      previous.current.copy(root.position);

      velocity.current.set(0, 0);
      pointerSmooth.current.set(0, 0);
      hoverValue.current = 0;
    }

    // VELOCITY

    const vx = (root.position.x - previous.current.x) / Math.max(dt, 0.001);

    const vy = (root.position.y - previous.current.y) / Math.max(dt, 0.001);

    previous.current.copy(root.position);

    velocity.current.x = THREE.MathUtils.damp(
      velocity.current.x,
      THREE.MathUtils.clamp(vx * 0.065, -1, 1),
      9,
      dt,
    );

    velocity.current.y = THREE.MathUtils.damp(
      velocity.current.y,
      THREE.MathUtils.clamp(vy * 0.065, -1, 1),
      9,
      dt,
    );

    // SHADER

    uniforms.uTime.value = isSelected ? state.clock.elapsedTime : 0;

    uniforms.uHover.value = isSelected ? 0 : h;

    uniforms.uOpacity.value = isSelected ? 1 - handoff.current.value : 1;

    uniforms.uPointer.value.copy(pointerSmooth.current);

    const settle = isSelected
      ? Math.sin(Math.PI * THREE.MathUtils.clamp(progress.current.value, 0, 1))
      : 1;

    uniforms.uMotion.value
      .copy(velocity.current)
      .multiplyScalar(Math.max(0, settle));

    uniforms.uEdgeBend.value = isSelected
      ? Math.max(0, settle) * EDGE_BEND_STRENGTH
      : (Math.abs(velocity.current.x) + Math.abs(velocity.current.y)) *
        0.13 *
        h;

    // RENDER ORDER

    if (photo.current) {
      photo.current.renderOrder = isSelected
        ? 300
        : h > 0.01
          ? 200
          : index + 10;
    }

    // HITBOXES

    if (movingHit.current) {
      movingHit.current.visible = selected === null;
    }

    if (idleHit.current) {
      idleHit.current.visible = selected === null;
    }

    // PROJECT NUMBER AND TITLE

    if (title) {
      const point = titlePoint.current.set(-width / 2, height / 2, 0);

      root.localToWorld(point);
      point.project(camera);

      const topX = (point.x + 1) * size.width * 0.5;
      const topY = (1 - point.y) * size.height * 0.5;

      title.style.left = `${topX}px`;
      title.style.top = `${topY}px`;

      // Project the bottom-left corner separately so the title follows
      // the card even when it scales or rotates on hover.
      point.set(-width / 2, -height / 2, 0);
      root.localToWorld(point);
      point.project(camera);

      const bottomX = (point.x + 1) * size.width * 0.5;
      const bottomY = (1 - point.y) * size.height * 0.5;

      title.style.setProperty("--project-title-x", `${bottomX - topX}px`);
      title.style.setProperty("--project-title-y", `${bottomY - topY}px`);

      title.style.visibility = root.visible ? "visible" : "hidden";
    }
  });

  return (
    <>
      <group ref={group}>
        <mesh ref={photo} raycast={() => {}}>
          <planeGeometry args={[width, height, 64, 88]} />

          <shaderMaterial
            uniforms={uniforms}
            vertexShader={bendVertex}
            fragmentShader={imageFragment}
            transparent
            depthTest={false}
            depthWrite={false}
            toneMapped={false}
            side={THREE.DoubleSide}
          />
        </mesh>

        <mesh ref={movingHit} position={[0, 0, 0.035]}>
          <planeGeometry args={[width * 1.2, height * 1.15]} />

          <meshBasicMaterial
            transparent
            opacity={0}
            colorWrite={false}
            depthTest={false}
            depthWrite={false}
            side={THREE.DoubleSide}
          />
        </mesh>
      </group>

      <mesh
        ref={idleHit}
        position={[homeX, config.y, config.z]}
        rotation={[0, restYaw, config.roll]}
      >
        <planeGeometry args={[width, height]} />

        <meshBasicMaterial
          transparent
          opacity={0}
          colorWrite={false}
          depthTest={false}
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </mesh>
    </>
  );
}
