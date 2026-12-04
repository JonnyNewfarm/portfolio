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

// Fractions of the shared 0.72s gallery reveal timeline.
const IMAGE_FADE_STAGGER = 0.14;
const IMAGE_FADE_DURATION = 0.58;
const IMAGE_START_SCALE = 0.9;

// DOM placeholders supply the layout. Planes fade and scale around their centers.
function PanelPlane({
  src,
  index,
  cycleSize,
  slots,
  galleryReveal,
}: {
  src: string;
  index: number;
  cycleSize: number;
  slots: Slots;
  galleryReveal: ProgressRef;
}) {
  const texture = useTexture(src);
  const mesh =
    useRef<THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>>(null);
  const loopMesh =
    useRef<THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>>(null);
  const { gl, invalidate } = useThree();

  useLayoutEffect(() => {
    const image = texture.image as
      { width?: number; height?: number } | undefined;
    if (image?.width && image?.height) {
      const ratio = `${image.width} / ${image.height}`;
      const first = slots.current?.get(index);
      const repeat = slots.current?.get(index + cycleSize);
      if (first) first.style.aspectRatio = ratio;
      if (repeat) repeat.style.aspectRatio = ratio;
    }
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = Math.min(4, gl.capabilities.getMaxAnisotropy());
    texture.needsUpdate = true;
    invalidate();
  }, [texture, index, cycleSize, slots, gl, invalidate]);

  useFrame(({ size }) => {
    const canvas = gl.domElement.getBoundingClientRect();
    const delay = Math.min(index, 3) * IMAGE_FADE_STAGGER;
    const p = THREE.MathUtils.clamp(
      (galleryReveal.current.value - delay) / IMAGE_FADE_DURATION,
      0,
      1,
    );
    const fade = p * p * (3 - 2 * p);
    const scaleEase = 1 - Math.pow(1 - p, 3);
    const scale = THREE.MathUtils.lerp(IMAGE_START_SCALE, 1, scaleEase);

    const position = (node: typeof mesh.current, slotIndex: number) => {
      const slot = slots.current?.get(slotIndex);
      if (!node) return;
      if (!slot) {
        node.visible = false;
        return;
      }
      const rect = slot.getBoundingClientRect();
      const width = rect.width;
      const height = rect.height;
      const left = rect.left - canvas.left;
      const top = rect.top - canvas.top;
      node.visible =
        width > 0 &&
        height > 0 &&
        top < size.height &&
        top + height > 0 &&
        left < size.width &&
        left + width > 0;
      if (!node.visible) return;

      node.position.set(
        left + width / 2 - size.width / 2,
        size.height / 2 - top - height / 2,
        0,
      );
      node.scale.set(width * scale, height * scale, 1);
      node.material.opacity = fade;
    };

    position(mesh.current, index);
    position(loopMesh.current, index + cycleSize);
  });

  return (
    <>
      <mesh ref={mesh} visible={false} frustumCulled={false}>
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial
          map={texture}
          toneMapped={false}
          transparent
          opacity={0}
          depthWrite={false}
        />
      </mesh>
      <mesh ref={loopMesh} visible={false} frustumCulled={false}>
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial
          map={texture}
          toneMapped={false}
          transparent
          opacity={0}
          depthWrite={false}
        />
      </mesh>
    </>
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
  const infinite = sources.length > 0;
  const titleId = `split-project-title-${project.slug}`;
  const intro = typeof project.intro === "string" ? project.intro.trim() : "";
  const description =
    typeof project.description === "string" ? project.description.trim() : "";
  const summary = (intro || description).split(/\n\s*\n/)[0];

  // The repeated tail is exactly one scroll viewport high. Consequently
  // Lenis' scroll limit equals the length of one complete content cycle.
  useLayoutEffect(() => {
    const wrapper = scroll.current;
    const inner = content.current;
    if (!wrapper || !inner || !infinite) return;
    const measure = () => {
      inner.style.setProperty("--loop-viewport", `${wrapper.clientHeight}px`);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(wrapper);
    return () => observer.disconnect();
  }, [infinite]);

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
      infinite,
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
  }, [infinite]);

  return (
    <aside
      ref={panelRef}
      data-project-split-panel
      data-lenis-prevent
      className="fixed inset-y-0 right-0 w-[59%] overflow-hidden"
      style={{
        zIndex: 10004,
        opacity: 0,
        visibility: "hidden",
        backgroundColor: "transparent",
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
          overflowAnchor: "none",
          touchAction: "pan-y",
          WebkitOverflowScrolling: "touch",
        }}
      >
        <div
          ref={content}
          className="relative w-full"
          style={{ overflowAnchor: "none" }}
        >
          {(infinite ? [0, 1] : [0]).map((cycle) => (
            <div
              key={cycle}
              aria-hidden={cycle === 1 ? true : undefined}
              style={
                cycle === 1
                  ? {
                      height: "var(--loop-viewport, 100svh)",
                      overflow: "hidden",
                    }
                  : undefined
              }
            >
              <div
                className="flow-root w-full px-[1.2vw] pb-[12svh] pt-[3.2svh]"
                style={
                  infinite
                    ? {
                        minHeight: "var(--loop-viewport, 100svh)",
                      }
                    : undefined
                }
              >
                {cycle === 0 && (
                  <h2 id={titleId} className="sr-only">
                    {project.title}
                  </h2>
                )}

                {summary && (
                  <p
                    data-split-summary={cycle === 0 ? "" : undefined}
                    className="mb-[3.2svh] max-w-[48ch] text-[clamp(18px,1.45vw,25px)] font-medium leading-[1.2] tracking-[-0.025em] normal-case"
                  >
                    {summary}
                  </p>
                )}

                <div className="flex w-full flex-col gap-[1svh]">
                  {sources.map((src, index) => {
                    const slotIndex = index + cycle * sources.length;
                    return (
                      <div key={`${src}-${index}`} className="w-full shrink-0">
                        <div
                          ref={(node) => {
                            if (node) slots.current.set(slotIndex, node);
                            else slots.current.delete(slotIndex);
                          }}
                          role="img"
                          aria-label={`${project.title} — project image ${index + 2}`}
                          className="w-full"
                          style={{ aspectRatio: "3 / 2" }}
                        />
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          ))}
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
                  cycleSize={sources.length}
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
