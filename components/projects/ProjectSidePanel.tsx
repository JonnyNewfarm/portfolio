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
import Lenis from "lenis";
import type { Project } from "@/sanity/getProjects";
import type { ProgressRef } from "./projectShared";

type Slots = RefObject<Map<number, HTMLDivElement>>;
type DivRef = RefObject<HTMLDivElement | null>;

// Times are fractions of the existing galleryReveal timeline.
const IMAGE_REVEAL_DELAY = 0.08;
const IMAGE_REVEAL_STAGGER = 0.13;
const IMAGE_REVEAL_DURATION = 0.66;
const IMAGE_TRAVEL_X = 190;
const IMAGE_WAVE_LAG = 0.2;
const IMAGE_BEND_X = 34;
const IMAGE_SEGMENTS_X = 32;
const IMAGE_SEGMENTS_Y = 20;

function easeTravel(t: number) {
  return t * t * (3 - 2 * t);
}

// DOM placeholders supply the layout. Only the actual planes animate.
function PanelPlane({
  src,
  index,
  slots,
  galleryReveal,
}: {
  src: string;
  index: number;
  slots: Slots;
  galleryReveal: ProgressRef;
}) {
  const texture = useTexture(src);
  const mesh =
    useRef<THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>>(null);
  const { gl, invalidate } = useThree();
  const lastShape = useRef({ progress: -1, width: 0, height: 0 });

  useLayoutEffect(() => {
    const image = texture.image as
      { width?: number; height?: number } | undefined;
    const slot = slots.current?.get(index);
    if (slot && image?.width && image?.height) {
      slot.style.aspectRatio = `${image.width} / ${image.height}`;
    }
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = Math.min(4, gl.capabilities.getMaxAnisotropy());
    texture.needsUpdate = true;
    invalidate();
  }, [texture, index, slots, gl, invalidate]);

  useFrame(({ size }) => {
    const node = mesh.current;
    const slot = slots.current?.get(index);
    if (!node || !slot) return;
    const canvas = gl.domElement.getBoundingClientRect();
    const rect = slot.getBoundingClientRect();

    const delay =
      IMAGE_REVEAL_DELAY + Math.min(index, 2) * IMAGE_REVEAL_STAGGER;
    const p = THREE.MathUtils.clamp(
      (galleryReveal.current.value - delay) / IMAGE_REVEAL_DURATION,
      0,
      1,
    );
    const width = rect.width;
    const height = rect.height;
    if (width <= 0 || height <= 0) {
      node.visible = false;
      return;
    }

    const left = rect.left - canvas.left;
    const top = rect.top - canvas.top;
    const travelX = Math.min(IMAGE_TRAVEL_X, width * 0.22);
    // Allow for the displaced geometry at the viewport edges.
    const padX = p < 1 ? travelX + IMAGE_BEND_X : 0;
    node.visible =
      top < size.height &&
      top + height > 0 &&
      left - padX < size.width &&
      left + width + padX > 0;
    if (!node.visible) return;

    // The mesh stays anchored to its DOM slot. Its vertices move instead.
    node.position.set(
      left + width / 2 - size.width / 2,
      size.height / 2 - top - height / 2,
      0,
    );
    node.scale.set(width, height, 1);

    const previous = lastShape.current;
    if (
      previous.progress === p &&
      (p === 1 || (previous.width === width && previous.height === height))
    )
      return;

    const positions = node.geometry.getAttribute(
      "position",
    ) as THREE.BufferAttribute;
    const uv = node.geometry.getAttribute("uv") as THREE.BufferAttribute;

    for (let i = 0; i < positions.count; i++) {
      const u = uv.getX(i);
      const v = uv.getY(i);
      // Each column follows the leading edge a little later. The delay
      // is resolved within the same animation; there is no extra timeline.
      const local = THREE.MathUtils.clamp(
        (p - u * IMAGE_WAVE_LAG) / (1 - IMAGE_WAVE_LAG),
        0,
        1,
      );
      const eased = easeTravel(local);
      const envelope = Math.sin(Math.PI * local);
      const profile = Math.sin(Math.PI * v);
      const curlX = IMAGE_BEND_X * envelope * profile * (0.35 + 0.65 * u);

      // Express movement in CSS pixels, then convert to unit-plane space.
      // UVs stay untouched; at rest the original rectangle is restored.
      const x = u - 0.5 + (travelX * (1 - eased) + curlX) / width;
      // Keep every horizontal row at its original height. No sag or twist.
      positions.setXYZ(i, p === 1 ? u - 0.5 : x, v - 0.5, 0);
    }
    positions.needsUpdate = true;
    lastShape.current = { progress: p, width, height };
  });

  return (
    <mesh ref={mesh} visible={false} frustumCulled={false}>
      <planeGeometry args={[1, 1, IMAGE_SEGMENTS_X, IMAGE_SEGMENTS_Y]} />
      <meshBasicMaterial map={texture} toneMapped={false} />
    </mesh>
  );
}

function ScrollInvalidation({
  scroll,
  content,
  moving,
}: {
  scroll: DivRef;
  content: DivRef;
  moving: boolean;
}) {
  const invalidate = useThree((state) => state.invalidate);
  // Ensure the settled frame is drawn when Canvas returns to demand mode.
  useEffect(() => {
    invalidate();
  }, [moving, invalidate]);

  useEffect(() => {
    const scrollElement = scroll.current;
    const contentElement = content.current;
    if (!scrollElement || !contentElement) return;
    const update = () => invalidate();
    scrollElement.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    const observer =
      typeof ResizeObserver !== "undefined" ? new ResizeObserver(update) : null;
    observer?.observe(scrollElement);
    observer?.observe(contentElement);
    update();
    return () => {
      scrollElement.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
      observer?.disconnect();
    };
  }, [scroll, content, invalidate]);
  return null;
}

export default function ProjectSidePanel({
  project,
  panelRef,
  galleryReveal,
  moving,
}: {
  project: Project;
  panelRef: RefObject<HTMLElement | null>;
  galleryReveal: ProgressRef;
  moving: boolean;
}) {
  const scroll = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const slots = useRef(new Map<number, HTMLDivElement>());
  const sources = project.images.slice(1).filter(Boolean);
  const titleId = `split-project-title-${project.slug}`;
  const intro = typeof project.intro === "string" ? project.intro.trim() : "";
  const description =
    typeof project.description === "string" ? project.description.trim() : "";
  const summary = (intro || description).split(/\n\s*\n/)[0];

  useEffect(() => {
    const wrapper = scroll.current;
    const inner = content.current;
    if (!wrapper || !inner) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const lerp = 0.1;
    const lenis = new Lenis({
      wrapper,
      content: inner,
      eventsTarget: wrapper,
      autoRaf: true,
      smoothWheel: true,
      syncTouch: false,
      lerp,
      overscroll: false,
      virtualScroll: ({ event }) => {
        if (reducedMotion.matches) return false;
        if (event instanceof WheelEvent && event.ctrlKey) return false;
        return true;
      },
    });

    // Lenis handles wheel events inside the panel. Forward wheel events
    // over the fixed left column to the same instance, before root Lenis.
    const onWheel = (event: WheelEvent) => {
      if (event.target instanceof Node && wrapper.contains(event.target))
        return;
      if (event.ctrlKey || event.shiftKey || !event.deltaY || !event.cancelable)
        return;
      if (Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;

      event.preventDefault();
      event.stopPropagation();
      const unit =
        event.deltaMode === 1
          ? 16
          : event.deltaMode === 2
            ? wrapper.clientHeight
            : 1;

      lenis.scrollTo(lenis.targetScroll + event.deltaY * unit, {
        lerp,
        immediate: reducedMotion.matches,
        programmatic: false,
      });
    };

    window.addEventListener("wheel", onWheel, {
      capture: true,
      passive: false,
    });
    return () => {
      window.removeEventListener("wheel", onWheel, true);
      lenis.destroy();
    };
  }, []);

  return (
    <aside
      ref={panelRef}
      data-project-split-panel
      data-lenis-prevent
      className="fixed inset-y-0 right-0 w-[59%] overflow-hidden border-l border-current/15"
      style={{
        zIndex: 10004,
        clipPath: "inset(0% 0% 0% 100%)",
        backgroundColor: "var(--background)",
        color: "var(--foreground)",
      }}
    >
      <div
        ref={scroll}
        tabIndex={0}
        aria-label="Project content"
        className="absolute inset-0 overflow-x-hidden overflow-y-auto overscroll-contain outline-none [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        style={{
          overflowY: "auto",
          scrollBehavior: "auto",
          touchAction: "pan-y",
          WebkitOverflowScrolling: "touch",
        }}
      >
        <div
          ref={content}
          className="relative w-full px-[1.2vw] pb-[1.2vw] pt-[3.2svh]"
        >
          <h2 id={titleId} className="sr-only">
            {project.title}
          </h2>

          {summary && (
            <p
              data-split-summary
              className="mb-[3.2svh] max-w-[48ch] text-[clamp(16px,1.25vw,22px)] font-medium leading-[1.3] tracking-[-0.015em] uppercase"
            >
              {summary}
            </p>
          )}

          <div className="flex w-full flex-col gap-[1svh]">
            {sources.map((src, index) => (
              <div key={`${src}-${index}`} className="w-full shrink-0">
                <div
                  ref={(node) => {
                    if (node) slots.current.set(index, node);
                    else slots.current.delete(index);
                  }}
                  role="img"
                  aria-label={`${project.title} — project image ${index + 2}`}
                  className="w-full"
                  style={{ aspectRatio: "3 / 2" }}
                />
              </div>
            ))}
          </div>
        </div>
      </div>

      {sources.length > 0 && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-10"
        >
          <Canvas
            orthographic
            frameloop={moving ? "always" : "demand"}
            camera={{ position: [0, 0, 10], zoom: 1, near: 0.1, far: 100 }}
            dpr={[1.5, 2]}
            gl={{
              alpha: true,
              antialias: false,
              powerPreference: "high-performance",
            }}
            style={{ pointerEvents: "none" }}
          >
            <ScrollInvalidation
              scroll={scroll}
              content={content}
              moving={moving}
            />
            {sources.map((src, index) => (
              <Suspense key={`${src}-${index}`} fallback={null}>
                <PanelPlane
                  src={src}
                  index={index}
                  slots={slots}
                  galleryReveal={galleryReveal}
                />
              </Suspense>
            ))}
          </Canvas>
        </div>
      )}
    </aside>
  );
}
