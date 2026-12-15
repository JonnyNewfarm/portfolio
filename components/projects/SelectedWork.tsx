"use client";

import { Canvas } from "@react-three/fiber";
import { useRouter } from "next/navigation";
import gsap from "gsap";
import { CustomEase } from "gsap/CustomEase";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import * as THREE from "three";
import type { Project } from "@/sanity/getProjects";
import type { Hit } from "./projectShared";
import { useHomeAnchor } from "./useHomeAnchor";
import { useInitialProjectSlug } from "./ProjectRouteContext";
import HomePointerEvents from "./HomePointerEvents";
import { SplitText } from "gsap/SplitText";
import ProjectScene from "./ProjectScene";
import ProjectSplitCover from "./ProjectSplitCover";
import ProjectSidePanel from "./ProjectSidePanel";
import SplitProjectCursor from "./SplitProjectCursor";

const HISTORY_KEY = "__portfolioProjectOpened";
const PANEL_DURATION = 0.32;
const PANEL_DELAY = 0.12;
const PANEL_EASE = "power2.inOut";

gsap.registerPlugin(CustomEase, SplitText);
const TITLE_EASE = CustomEase.create(
  "split-project-title-reveal",
  "0.22,1,0.36,1",
);
const TITLE_DELAYS = [100, 210, 35, 0, 155, 65, 115, 240];

// Same reveal timing and curves as the previous WebGL gallery.
const GALLERY_START = 0.24;
const GALLERY_DURATION = 0.72;
const IMAGE_FADE_STAGGER = 0.14;
const IMAGE_FADE_DURATION = 0.58;
const IMAGE_START_SCALE = 0.9;
const imageFadeEase = (p: number) => p * p * (3 - 2 * p);

type Phase = "home" | "opening" | "open" | "closing";

function getProjectIndex(pathname: string, projects: Project[]) {
  const match = pathname.match(/^\/projects\/([^/]+)\/?$/);
  if (!match) return -1;
  return projects.findIndex((project) => project.slug === match[1]);
}

function reducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export default function SelectedWork({ projects }: { projects: Project[] }) {
  const router = useRouter();
  const initialSlug = useInitialProjectSlug();
  const initialIndex = projects.findIndex(
    (project) => project.slug === initialSlug,
  );
  const initialSelected = initialIndex >= 0 ? initialIndex : null;
  const directProject = initialSelected !== null;

  const [selected, setSelected] = useState<number | null>(initialSelected);
  const [phase, setPhase] = useState<Phase>(directProject ? "open" : "home");
  const [hovered, setHovered] = useState<string | null>(null);
  const phaseRef = useRef<Phase>(directProject ? "open" : "home");
  const selectedRef = useRef<number | null>(initialSelected);
  const hoveredRef = useRef<string | null>(null);
  const pendingIndex = useRef<number | null>(null);
  const previousFocus = useRef<HTMLElement | null>(null);

  // Keep the existing ProjectScene API, but never move its home cards into the dialog.
  const progress = useRef({ value: 0 });
  const handoff = useRef({ value: 0 });
  const closing = useRef(false);
  const hits = useRef(new Map<string, Hit>());
  const cameras = useRef(new Map<number, THREE.Camera>());
  const pointers = useRef(new Map<string, THREE.Vector2>());
  const titleNodes = useRef(new Map<number, HTMLDivElement | null>());
  const firstTarget = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLElement>(null);
  const controlsRef = useRef<HTMLDivElement>(null);
  const backdropRef = useRef<HTMLDivElement>(null);
  const timelineRef = useRef<gsap.core.Timeline | null>(null);
  const dialogRef = useRef<HTMLDivElement>(null);

  const { ref: homeAnchor, rect: homeRect } = useHomeAnchor();

  // Warm only the first two gallery images per visible project in the
  // browser cache, without creating any Three.js textures for the gallery.
  useEffect(() => {
    if (selected !== null) return;

    const visibleProjects = projects;
    const sources = Array.from(
      new Set(
        [1, 2]
          .flatMap((index) => visibleProjects.map((p) => p.images[index]))
          .filter(Boolean),
      ),
    );
    const images: HTMLImageElement[] = [];
    let index = 0;
    let timer: number | undefined;

    const preloadNext = () => {
      if (phaseRef.current !== "home" || index >= sources.length) return;

      const image = new window.Image();
      image.decoding = "async";
      image.fetchPriority = "low";
      image.src = sources[index++];
      images.push(image);

      if (index < sources.length) {
        timer = window.setTimeout(preloadNext, 180);
      }
    };

    timer = window.setTimeout(preloadNext, 1600);

    return () => {
      if (timer !== undefined) window.clearTimeout(timer);
      images.length = 0;
    };
  }, [projects, selected]);

  const updatePhase = useCallback((next: Phase) => {
    phaseRef.current = next;
    setPhase(next);
  }, []);

  const onHover = useCallback((id: string | null) => {
    if (hoveredRef.current === id) return;
    hoveredRef.current = id;
    setHovered(id);
  }, []);

  const openImage = useCallback(
    (index: number, fromHistory = false) => {
      if (selectedRef.current !== null || !projects[index]) return;
      timelineRef.current?.kill();
      previousFocus.current =
        document.activeElement instanceof HTMLElement
          ? document.activeElement
          : null;
      closing.current = false;
      pendingIndex.current = null;
      onHover(null);
      selectedRef.current = index;
      updatePhase("opening");
      setSelected(index);

      if (!fromHistory) {
        const path = `/projects/${projects[index].slug}`;
        if (window.location.pathname !== path) {
          window.history.pushState({ [HISTORY_KEY]: true }, "", path);
        }
      }
    },
    [onHover, projects, updatePhase],
  );

  const closeImage = useCallback(
    (fromHistory = false) => {
      if (selectedRef.current === null || closing.current) return;
      timelineRef.current?.kill();
      closing.current = true;
      updatePhase("closing");
      onHover(null);

      let replaceHome = false;
      if (
        !fromHistory &&
        getProjectIndex(window.location.pathname, projects) !== -1
      ) {
        const state = window.history.state as Record<string, unknown> | null;
        if (state?.[HISTORY_KEY] === true) {
          window.history.back();
        } else {
          replaceHome = true;
        }
      }

      const instant = reducedMotion();
      const t = (value: number) => (instant ? 0 : value);
      const panel = panelRef.current;
      const backdrop = backdropRef.current;
      const dialog = dialogRef.current;
      const titleLetters = dialog?.querySelectorAll<HTMLElement>(
        "[data-split-title-letter]",
      );
      const tl = gsap.timeline({
        paused: true,
        onComplete: () => {
          const next = pendingIndex.current;
          pendingIndex.current = null;
          selectedRef.current = null;
          closing.current = false;
          setSelected(null);
          updatePhase("home");
          if (
            next !== null &&
            getProjectIndex(window.location.pathname, projects) === next
          ) {
            openImage(next, true);
            return;
          }
          if (replaceHome) router.replace("/");
          requestAnimationFrame(() => {
            if (selectedRef.current !== null) return;
            const trigger = previousFocus.current;
            if (trigger?.isConnected) trigger.focus({ preventScroll: true });
          });
        },
      });
      timelineRef.current = tl;

      // TITLE

      if (titleLetters?.length)
        tl.to(
          titleLetters,
          {
            yPercent: 115,
            duration: t(0.32),
            stagger: t(0.012),
            ease: "power2.in",
          },
          0,
        );

      // GALLERY — DARKEN WITHOUT OPACITY

      if (panel)
        tl.to(
          panel,
          {
            autoAlpha: 0,
            duration: t(0.3),
            ease: "sine.inOut",
          },
          t(0.08),
        );
      // TOP CONTROLS

      if (controlsRef.current)
        tl.to(
          controlsRef.current,
          {
            autoAlpha: 0,
            duration: t(0.35),
            ease: "power2.inOut",
          },
          t(0.08),
        );

      const closeStart = tl.duration();

      if (panel) tl.set(panel, { visibility: "hidden" }, closeStart);

      // BACKDROP

      if (backdrop)
        tl.to(
          backdrop,
          {
            autoAlpha: 0,
            duration: t(0.45),
            ease: "sine.inOut",
          },
          closeStart,
        );

      tl.play();
    },
    [onHover, openImage, projects, router, updatePhase],
  );

  // Prepare the title and existing panel before paint.
  useLayoutEffect(() => {
    if (selected === null) return;
    const alreadyOpen = phaseRef.current === "open";
    const panel = panelRef.current;
    const dialog = dialogRef.current;
    const titleLetters = dialog?.querySelectorAll<HTMLElement>(
      "[data-split-title-letter]",
    );
    if (titleLetters?.length) {
      gsap.set(titleLetters, { yPercent: alreadyOpen ? 0 : 115 });
    }
    if (panel) {
      gsap.set(panel, {
        autoAlpha: alreadyOpen ? 1 : 0,
      });
      if (!alreadyOpen) {
        gsap.set(panel.querySelectorAll("[data-split-gallery-image]"), {
          opacity: 0,
          scale: IMAGE_START_SCALE,
          transformOrigin: "50% 50%",
        });
      }
    }
    if (backdropRef.current)
      gsap.set(backdropRef.current, { autoAlpha: alreadyOpen ? 1 : 0 });
    if (controlsRef.current) {
      gsap.set(controlsRef.current, {
        autoAlpha: alreadyOpen ? 1 : 0,
        y: 0,
      });
    }
  }, [selected]);

  useLayoutEffect(() => {
    if (selected === null || phaseRef.current !== "opening") return;
    const instant = reducedMotion();
    const t = (value: number) => (instant ? 0 : value);
    const panel = panelRef.current;
    const titleLetters = dialogRef.current?.querySelectorAll<HTMLElement>(
      "[data-split-title-letter]",
    );
    const tl = gsap.timeline({
      paused: true,
      onComplete: () => {
        if (!closing.current) {
          updatePhase("open");
        }
      },
    });
    timelineRef.current = tl;

    // The home cards stay behind the backdrop; only the DOM title moves.
    if (backdropRef.current)
      tl.to(
        backdropRef.current,
        {
          autoAlpha: 1,
          duration: t(0.34),
          ease: "power2.inOut",
          onComplete: () => {
            gsap.set("[data-split-home-card]", { filter: "none" });
          },
        },
        0,
      );
    if (titleLetters?.length)
      tl.to(
        titleLetters,
        {
          yPercent: 0,
          duration: t(1.1),
          ease: TITLE_EASE,
          stagger: (index: number) =>
            t(TITLE_DELAYS[index % TITLE_DELAYS.length] / 1000),
        },
        t(0.14),
      );
    if (panel)
      tl.to(
        panel,
        {
          autoAlpha: 1,
          duration: t(PANEL_DURATION),
          ease: PANEL_EASE,
        },
        t(PANEL_DELAY),
      );
    // Reveal DOM images with the original smoothstep fade and cubic scale.
    // Both copies of a gallery image use the same stagger for infinite scroll.
    panel
      ?.querySelectorAll<HTMLElement>("[data-split-gallery-image]")
      .forEach((image) => {
        const index = Number(image.dataset.splitGalleryImage);
        const start = t(
          GALLERY_START +
            GALLERY_DURATION * Math.min(index, 3) * IMAGE_FADE_STAGGER,
        );
        const duration = t(GALLERY_DURATION * IMAGE_FADE_DURATION);
        tl.to(
          image,
          {
            opacity: 1,
            duration,
            ease: imageFadeEase,
            clearProps: "opacity",
          },
          start,
        );
        tl.to(
          image,
          {
            scale: 1,
            duration,
            ease: "power2.out",
            clearProps: "transform",
          },
          start,
        );
      });
    const controls = controlsRef.current;
    const textSplits: SplitText[] = [];

    if (controls) {
      const meta = Array.from(
        controls.querySelectorAll<HTMLElement>("[data-split-meta]"),
      );

      const description = controls.querySelector<HTMLElement>(
        "[data-split-description]",
      );

      tl.set(controls, { autoAlpha: 1 }, t(0.19));

      // METADATA — MASKED TEXT REVEAL

      gsap.set(meta, {
        yPercent: 110,
      });

      tl.to(
        meta,
        {
          yPercent: 0,
          duration: t(0.85),
          ease: "power3.out",
          stagger: (index: number) => t(Math.floor(index / 3) * 0.075),
        },
        t(0.19),
      );

      // DESCRIPTION — LINE BY LINE

      if (description) {
        const split = SplitText.create(description, {
          type: "lines",
          mask: "lines",
        });

        textSplits.push(split);

        gsap.set(split.lines, {
          yPercent: 110,
        });

        tl.to(
          split.lines,
          {
            yPercent: 0,
            duration: t(0.9),
            stagger: t(0.075),
            ease: "power3.out",
          },
          t(0.32),
        );

        tl.call(() => split.revert());
      }
    }
    tl.play();

    return () => {
      if (timelineRef.current === tl) tl.kill();

      textSplits.forEach((split) => split.revert());
    };
  }, [selected, updatePhase]);

  useLayoutEffect(() => {
    return () => {
      timelineRef.current?.kill();
    };
  }, []);

  useLayoutEffect(() => {
    if (selected === null) return;
    // Also works if the direct project route has no home UI wrapper.
    const nodes = Array.from(
      document.querySelectorAll<HTMLElement>(
        '[data-project-home-ui], [data-home-reveal-root] [aria-label="Introduction"], [data-home-reveal-root] button[aria-label^="Portrait of"], body nav:not([data-project-split-panel] *), body header:not([data-project-split-panel] *)',
      ),
    );
    const previous = nodes.map((node) => ({ node, inert: node.inert }));
    nodes.forEach((node) => {
      node.inert = true;
    });
    return () => {
      previous.forEach(({ node, inert }) => {
        node.inert = inert;
      });
    };
  }, [selected]);

  useEffect(() => {
    if (phase === "open") dialogRef.current?.focus({ preventScroll: true });
  }, [phase]);

  const isProjectOpen = selected !== null;
  useEffect(() => {
    if (!isProjectOpen) return;
    const body = document.body;
    const html = document.documentElement;
    const oldBody = body.style.overflow;
    const oldHTML = html.style.overflow;
    body.style.overflow = "hidden";
    html.style.overflow = "hidden";
    return () => {
      body.style.overflow = oldBody;
      html.style.overflow = oldHTML;
    };
  }, [isProjectOpen]);

  useEffect(() => {
    const handlePopState = () => {
      const next = getProjectIndex(window.location.pathname, projects);
      if (closing.current) {
        pendingIndex.current = next >= 0 ? next : null;
        return;
      }
      if (next === -1) {
        if (selectedRef.current !== null) closeImage(true);
      } else if (selectedRef.current === null) {
        openImage(next, true);
      } else if (next !== selectedRef.current) {
        pendingIndex.current = next;
        closeImage(true);
      }
    };
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, [closeImage, openImage, projects]);

  useEffect(() => {
    const key = (event: KeyboardEvent) => {
      if (event.key === "Escape" && selectedRef.current !== null) {
        event.preventDefault();
        closeImage();
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [closeImage]);

  useEffect(
    () => () => {
      timelineRef.current?.kill();
    },
    [],
  );

  const activeProject = selected === null ? null : projects[selected];

  return (
    <>
      <style>{`
        [data-split-blur-dialog] { --foreground: #ece9e4; }
      `}</style>
      <section
        id="selected-work"
        aria-label="Selected work"
        className="pointer-events-none absolute left-[29px] top-[calc(50%_-_40px)] z-20 -translate-y-1/2"
      >
        <div
          data-selected-work-label
          className="
    pointer-events-none
    absolute
    -left-[7px]
    top-[calc(71%_-_108px)]
    -translate-y-full
    whitespace-nowrap
    text-[clamp(14px,1.3vw,22px)]
    font-semibold
    leading-none
    tracking-[-0.035em]
  "
        >
          Selected work
        </div>

        {/* Keep the original anchor size and coordinate system. */}
        <div
          ref={homeAnchor}
          aria-hidden="true"
          className="-ml-4 h-[190px] w-[min(90vw,520px)] md:h-[220px]"
        />
      </section>

      <HomePointerEvents
        selected={selected}
        hits={hits}
        cameras={cameras}
        pointers={pointers}
        hoveredRef={hoveredRef}
        onHover={onHover}
        onClickImage={openImage}
      />

      {homeRect &&
        projects.map((project, index) => {
          const dimmed =
            (phase === "home" &&
              hovered !== null &&
              hovered !== `cover-${index}`) ||
            (phase === "opening" && selected !== index);

          return (
            <div
              key={project.slug}
              aria-hidden="true"
              className="pointer-events-none fixed inset-0"
              style={{
                zIndex: hovered === `cover-${index}` ? 40 : 30 + index,
              }}
            >
              {/* Inner wrapper: HomeReveal can still animate the outer Canvas container. */}
              <div
                data-split-home-card={index}
                className="h-full w-full transition-[filter] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none"
                style={{
                  filter: dimmed ? "blur(1px) brightness(0.85)" : "none",
                  transitionDuration: phase === "home" ? "400ms" : "0ms",
                }}
              >
                <Canvas
                  style={{ pointerEvents: "none" }}
                  frameloop={phase === "open" ? "demand" : "always"}
                  camera={{
                    position: [0, 0, 8.5],
                    fov: 38,
                    near: 0.1,
                    far: 50,
                  }}
                  dpr={[1.25, 1.5]}
                  gl={{
                    alpha: true,
                    antialias: false,
                    powerPreference: "high-performance",
                  }}
                >
                  <ProjectScene
                    projects={projects}
                    anchor={homeRect}
                    index={index}
                    cameras={cameras}
                    selected={null}
                    hovered={selected === null ? hovered : null}
                    progress={progress}
                    target={firstTarget}
                    handoff={handoff}
                    hits={hits}
                    pointers={pointers}
                    titles={titleNodes}
                    closing={closing}
                  />
                </Canvas>
              </div>
            </div>
          );
        })}

      <div
        ref={backdropRef}
        data-lenis-prevent
        aria-hidden="true"
        className={`fixed inset-0 invisible opacity-0 ${selected === null ? "pointer-events-none" : "pointer-events-auto"}`}
        style={{
          zIndex: 10000,
          backgroundColor: "rgba(0, 0, 0, 0.96)",
          backdropFilter: "blur(12px)",
          WebkitBackdropFilter: "blur(12px)",
        }}
      />

      {activeProject && (
        <div
          ref={dialogRef}
          data-split-blur-dialog
          role="dialog"
          tabIndex={-1}
          className="outline-none"
          aria-modal="true"
          aria-labelledby={`split-project-title-${activeProject.slug}`}
          onKeyDown={(event) => {
            if (event.key !== "Tab") return;
            const focusable = Array.from(
              event.currentTarget.querySelectorAll<HTMLElement>(
                'button:not([disabled]), a[href], [tabindex="0"]',
              ),
            ).filter(
              (node) =>
                node.getClientRects().length > 0 &&
                getComputedStyle(node).visibility !== "hidden",
            );
            const first = focusable[0];
            const last = focusable[focusable.length - 1];
            if (!first || !last) {
              event.preventDefault();
              return;
            }
            if (document.activeElement === event.currentTarget) {
              event.preventDefault();
              (event.shiftKey ? last : first).focus();
            } else if (event.shiftKey && document.activeElement === first) {
              event.preventDefault();
              last.focus();
            } else if (!event.shiftKey && document.activeElement === last) {
              event.preventDefault();
              first.focus();
            }
          }}
        >
          <div
            ref={controlsRef}
            data-lenis-prevent
            className="
    fixed left-0 top-0 z-[10005]
    w-[41%] pl-5 pr-0 py-5
  "
            style={{
              color: "var(--foreground)",
              opacity: 0,
              visibility: "hidden",
            }}
          >
            {/* PROJECT DESCRIPTION */}
            {activeProject.description && (
              <div className=" w-[90%]">
                <p
                  data-split-description
                  className="
        text-[clamp(14px,1.1vw,18px)]
        font-normal leading-[1.4]
        tracking-[-0.015em]
      "
                >
                  {activeProject.description}
                </p>
              </div>
            )}
            {/* PROJECT INFO */}
            <div
              className="
      grid grid-cols-3 items-center gap-y-3
      text-[clamp(16px,1vw,23px)]
      font-semibold mt-10 leading-none tracking-[-0.015em]
    "
            >
              <span className="overflow-hidden">
                <span data-split-meta className="block">
                  (A)
                </span>
              </span>

              <span className="overflow-hidden">
                <span data-split-meta className="block">
                  Year
                </span>
              </span>

              <span className="justify-self-end overflow-hidden">
                <span data-split-meta className="block">
                  {activeProject.year}
                </span>
              </span>

              <span className="overflow-hidden">
                <span data-split-meta className="block">
                  (B)
                </span>
              </span>

              <span className="overflow-hidden">
                <span data-split-meta className="block">
                  Designer
                </span>
              </span>

              <span className="justify-self-end overflow-hidden whitespace-nowrap">
                <span data-split-meta className="block">
                  Jonas Nygaard
                </span>
              </span>

              {activeProject.dev?.trim() && (
                <>
                  <span className="overflow-hidden">
                    <span data-split-meta className="block">
                      (C)
                    </span>
                  </span>

                  <span className="overflow-hidden">
                    <span data-split-meta className="block">
                      Developer
                    </span>
                  </span>

                  <span className="justify-self-end overflow-hidden whitespace-nowrap">
                    <span data-split-meta className="block">
                      {activeProject.dev}
                    </span>
                  </span>
                </>
              )}
            </div>
          </div>
          <ProjectSplitCover
            key={`cover-${activeProject.slug}`}
            project={activeProject}
            target={firstTarget}
          />
          <ProjectSidePanel
            key={`panel-${activeProject.slug}`}
            project={activeProject}
            panelRef={panelRef}
          />
        </div>
      )}
      <SplitProjectCursor
        disabled={phase === "home" || phase === "closing"}
        panelRef={panelRef}
        coverRef={firstTarget}
        onCloseProject={() => closeImage()}
      />
    </>
  );
}
