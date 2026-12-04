"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useTexture } from "@react-three/drei";
import {
  Suspense,
  useEffect,
  useLayoutEffect,
  useRef,
  type RefObject,
} from "react";
import * as THREE from "three";
import type { Project } from "@/sanity/getProjects";
import type { ProgressRef } from "./projectShared";

type TargetRef = RefObject<HTMLDivElement | null>;

function CoverPlane({
  src,
  target,
  handoff,
  onReady,
}: {
  src: string;
  target: TargetRef;
  handoff: ProgressRef;
  onReady: () => void;
}) {
  const texture = useTexture(src);
  const mesh =
    useRef<THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>>(null);
  const ready = useRef(false);
  const { gl, invalidate } = useThree();

  useLayoutEffect(() => {
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = Math.min(4, gl.capabilities.getMaxAnisotropy());
    texture.needsUpdate = true;
    const image = texture.image as
      { width?: number; height?: number } | undefined;
    const aspect =
      image?.width && image?.height ? image.width / image.height : 1;
    const element = target.current;
    if (element) {
      element.style.aspectRatio = String(aspect);
      element.style.width = `min(25vw, ${aspect * 55}svh)`;
    }
    invalidate();
  }, [texture, gl, target, invalidate]);

  useFrame(({ size }) => {
    const node = mesh.current;
    const rect = target.current?.getBoundingClientRect();
    if (!node || !rect || !rect.width || !rect.height) return;

    node.position.set(
      rect.left + rect.width / 2 - size.width / 2,
      size.height / 2 - rect.top - rect.height / 2,
      0,
    );
    node.scale.set(rect.width, rect.height, 1);
    node.material.opacity = handoff.current.value;
    node.visible = handoff.current.value > 0.0001;

    // The DOM target is measured using the loaded image's true aspect ratio.
    if (!ready.current) {
      ready.current = true;
      onReady();
    }
  });

  return (
    <mesh ref={mesh} visible={false}>
      <planeGeometry args={[1, 1]} />
      <meshBasicMaterial
        map={texture}
        transparent
        opacity={0}
        toneMapped={false}
        depthWrite={false}
      />
    </mesh>
  );
}

export default function ProjectSplitCover({
  project,
  target,
  handoff,
  moving,
  onReady,
}: {
  project: Project;
  target: TargetRef;
  handoff: ProgressRef;
  moving: boolean;
  onReady: () => void;
}) {
  const src = project.images[0];
  const liveUrl = project.liveUrl?.trim();

  useEffect(() => {
    if (!src) onReady();
  }, [src, onReady]);

  return (
    <div className="pointer-events-none fixed inset-0 z-[10003]">
      {src && (
        <Canvas
          aria-hidden="true"
          orthographic
          frameloop={moving ? "always" : "demand"}
          camera={{ position: [0, 0, 10], zoom: 1, near: 0.1, far: 100 }}
          dpr={[1, 1.5]}
          gl={{
            alpha: true,
            antialias: false,
            powerPreference: "high-performance",
          }}
          style={{ pointerEvents: "none" }}
        >
          <Suspense fallback={null}>
            <CoverPlane
              src={src}
              target={target}
              handoff={handoff}
              onReady={onReady}
            />
          </Suspense>
        </Canvas>
      )}
      {/* This is the new destination for the existing hero ImageCard. */}
      <div className="absolute inset-y-0 left-0 w-[41%]">
        <div
          ref={target}
          className="absolute left-1/2 top-1/2 w-[25vw] -translate-x-1/2 -translate-y-1/2"
          style={{ aspectRatio: "1 / 1" }}
        />
        <div
          data-split-cover-meta
          style={{ color: "var(--foreground)" }}
          className="absolute inset-x-0 bottom-[3.2svh] flex items-end justify-between gap-4 overflow-hidden pl-[3.1vw] pr-[1.2vw] text-[clamp(15px,1.25vw,22px)] font-semibold uppercase leading-tight tracking-[-0.015em]"
        >
          <span>{project.title}</span>
          {liveUrl && (
            <a
              data-project-live-link
              href={liveUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="group pointer-events-auto inline-flex shrink-0 normal-case items-center gap-1 rounded-sm underline decoration-1 underline-offset-4 outline-none transition-opacity hover:opacity-55 focus-visible:outline focus-visible:outline-1 focus-visible:-outline-offset-1"
            >
              View live
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
                className="size-[0.85em] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                aria-hidden="true"
              >
                <path d="M5 19 19 5M9 5h10v10" />
              </svg>
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
