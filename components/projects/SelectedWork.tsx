"use client";

import { Canvas } from "@react-three/fiber";
import { useRouter } from "next/navigation";
import gsap from "gsap";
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
import ProjectScene from "./ProjectScene";
import ProjectSplitCover from "./ProjectSplitCover";
import ProjectSidePanel from "./ProjectSidePanel";
import SplitProjectCursor from "./SplitProjectCursor";

const HISTORY_KEY = "__portfolioProjectOpened";
const OPEN_DURATION = 0.68;
const CLOSE_DURATION = 0.62;
const PANEL_DURATION = 0.32;
const PANEL_CLOSE_DURATION = 0.35;
const PANEL_DELAY = 0.12;
const HANDOFF_DURATION = 0.12;
const PANEL_EASE = "power2.inOut";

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
  const [coverReady, setCoverReady] = useState(false);
  const phaseRef = useRef<Phase>(directProject ? "open" : "home");
  const selectedRef = useRef<number | null>(initialSelected);
  const hoveredRef = useRef<string | null>(null);
  const pendingIndex = useRef<number | null>(null);
  const previousFocus = useRef<HTMLElement | null>(null);

  // The existing ImageCard still owns the movement out of the hero.
  const progress = useRef({ value: directProject ? 1 : 0 });
  const handoff = useRef({ value: directProject ? 1 : 0 });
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

  // Sync the DOM cover to the same progress the existing hero plane uses.
  const syncCoverOpacity = useCallback(() => {
    if (firstTarget.current) {
      firstTarget.current.style.opacity = String(handoff.current.value);
    }
  }, []);

  // Warm only the first two gallery images per visible project in the
  // browser cache, without creating any Three.js textures for the gallery.
  useEffect(() => {
    if (selected !== null) return;

    const visibleProjects = projects.slice(0, 2);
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
      console.time("Opening delay");
      timelineRef.current?.kill();
      previousFocus.current =
        document.activeElement instanceof HTMLElement
          ? document.activeElement
          : null;
      closing.current = false;
      progress.current.value = 0;
      handoff.current.value = 0;
      pendingIndex.current = null;
      setCoverReady(false);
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
      const swap = handoff.current.value > 0.001 ? t(HANDOFF_DURATION) : 0;
      const panel = panelRef.current;
      const backdrop = backdropRef.current;
      const dialog = dialogRef.current;
      const meta = dialog?.querySelector<HTMLElement>(
        "[data-split-cover-meta]",
      );
      const hadOpened =
        progress.current.value > 0.001 || handoff.current.value > 0.001;
      // Keep the original progress interpolation: ImageCard owns its shader bend.
      const moveDuration = t(
        hadOpened ? CLOSE_DURATION * Math.max(0.35, progress.current.value) : 0,
      );
      const tl = gsap.timeline({
        paused: true,
        onComplete: () => {
          const next = pendingIndex.current;
          pendingIndex.current = null;
          selectedRef.current = null;
          closing.current = false;
          progress.current.value = 0;
          handoff.current.value = 0;
          setSelected(null);
          setCoverReady(false);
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

      if (panel)
        tl.to(
          panel,
          {
            autoAlpha: 0,
            duration: t(PANEL_CLOSE_DURATION),
            ease: PANEL_EASE,
          },
          0,
        );
      if (controlsRef.current)
        tl.to(
          controlsRef.current,
          {
            autoAlpha: 0,
            y: -8,
            duration: t(0.22),
            ease: "power2.inOut",
          },
          0,
        );
      if (meta)
        tl.to(
          meta.children,
          {
            yPercent: 105,
            autoAlpha: 0,
            duration: t(0.24),
            stagger: t(0.025),
            ease: "power2.in",
          },
          0,
        );
      tl.to(
        handoff.current,
        {
          value: 0,
          duration: swap,
          ease: "power1.inOut",
          onUpdate: syncCoverOpacity,
        },
        0,
      );
      tl.to(
        progress.current,
        { value: 0, duration: moveDuration, ease: "none" },
        swap,
      );
      if (backdrop)
        tl.to(
          backdrop,
          {
            autoAlpha: 0,
            duration: t(0.42),
            ease: "power2.inOut",
          },
          t(hadOpened ? 0.13 : 0),
        );

      tl.play();
    },
    [onHover, openImage, projects, router, updatePhase, syncCoverOpacity],
  );

  const onCoverReady = useCallback(() => {
    if (phaseRef.current === "opening") {
      console.timeEnd("Opening delay");
    }

    setCoverReady(true);
  }, []);

  // Set up the reveal before paint; the DOM cover supplies its intrinsic aspect ratio.
  useLayoutEffect(() => {
    if (selected === null) return;
    const alreadyOpen = phaseRef.current === "open";
    const panel = panelRef.current;
    const dialog = dialogRef.current;
    const meta = dialog?.querySelector<HTMLElement>("[data-split-cover-meta]");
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
    if (controlsRef.current)
      gsap.set(controlsRef.current, {
        autoAlpha: alreadyOpen ? 1 : 0,
        y: alreadyOpen ? 0 : 10,
      });
    if (meta)
      gsap.set(meta.children, {
        yPercent: alreadyOpen ? 0 : 105,
        autoAlpha: alreadyOpen ? 1 : 0,
      });
  }, [selected]);

  useLayoutEffect(() => {
    if (selected === null || !coverReady || phaseRef.current !== "opening")
      return;
    const instant = reducedMotion();
    const t = (value: number) => (instant ? 0 : value);
    const hasHomeCover = selected < 2 && Boolean(homeRect);
    const duration = hasHomeCover ? t(OPEN_DURATION) : 0;
    const panel = panelRef.current;
    const meta = dialogRef.current?.querySelector<HTMLElement>(
      "[data-split-cover-meta]",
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
    // All movement starts together, with the existing linear shader progress.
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
    tl.to(progress.current, { value: 1, duration, ease: "none" }, 0);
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
    if (controlsRef.current)
      tl.to(
        controlsRef.current,
        {
          autoAlpha: 1,
          y: 0,
          duration: t(0.4),
          ease: "power3.out",
        },
        t(0.19),
      );
    if (meta)
      tl.to(
        meta.children,
        {
          yPercent: 0,
          autoAlpha: 1,
          duration: t(0.48),
          stagger: t(0.04),
          ease: "power3.out",
        },
        t(0.31),
      );
    // Handoff only after the original cover arrives at its destination.
    tl.to(
      handoff.current,
      {
        value: 1,
        duration: t(HANDOFF_DURATION),
        ease: "power1.inOut",
        onUpdate: syncCoverOpacity,
      },
      duration,
    );
    tl.play();
    return () => {
      if (timelineRef.current === tl) tl.kill();
    };
  }, [selected, coverReady, updatePhase, syncCoverOpacity]);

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
          aria-hidden="true"
          className="absolute left-[320px] top-[67%] -translate-y-1/2"
        >
          <svg
            width="28"
            height="28"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="square"
          >
            <path d="M21 12H4M12 4L4 12L12 20" />
          </svg>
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
        projects.slice(0, 2).map((project, index) => {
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
                zIndex:
                  selected === index
                    ? 10002
                    : hovered === `cover-${index}`
                      ? 40
                      : 30 + index,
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
                    selected={selected}
                    hovered={hovered}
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
          backgroundColor: "rgba(0, 0, 0, 0.95)",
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
            className="fixed left-0 top-0 z-[10005] flex w-[41%] items-center justify-between pl-5 pr-0 py-5 text-[clamp(16px,1.35vw,23px)] font-semibold leading-none tracking-[-0.015em]"
            style={{
              color: "var(--foreground)",
              opacity: 0,
              visibility: "hidden",
            }}
          >
            <span className="shrink-0">
              {String((selected ?? 0) + 1).padStart(2, "0")}
            </span>
            <span className="shrink-0">{activeProject.year}</span>
          </div>
          <ProjectSplitCover
            key={`cover-${activeProject.slug}`}
            project={activeProject}
            target={firstTarget}
            handoff={handoff}
            onReady={onCoverReady}
          />
          <ProjectSidePanel
            key={`panel-${activeProject.slug}`}
            project={activeProject}
            panelRef={panelRef}
          />
          <SplitProjectCursor
            disabled={phase !== "open"}
            panelRef={panelRef}
            coverRef={firstTarget}
            onCloseProject={() => closeImage()}
          />
        </div>
      )}
    </>
  );
}
