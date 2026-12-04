"use client";

import { Canvas } from "@react-three/fiber";
import { useTexture } from "@react-three/drei";
import { useRouter } from "next/navigation";
import gsap from "gsap";
import { SplitText } from "gsap/SplitText";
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

gsap.registerPlugin(SplitText);

const HISTORY_KEY = "__portfolioProjectOpened";
const OPEN_DURATION = 0.78;
const CLOSE_DURATION = 0.68;
const PANEL_DURATION = 0.32;
const PANEL_CLOSE_DURATION = 0.35;
const PANEL_DELAY = 0.12;
const HANDOFF_DURATION = 0.12;
const PANEL_EASE = "power2.inOut";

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
  const galleryReveal = useRef({ value: directProject ? 1 : 0 });
  const closing = useRef(false);
  const hits = useRef(new Map<string, Hit>());
  const cameras = useRef(new Map<number, THREE.Camera>());
  const pointers = useRef(new Map<string, THREE.Vector2>());
  const titleNodes = useRef(new Map<number, HTMLDivElement | null>());
  const firstTarget = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLElement>(null);
  const controlsRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const backdropRef = useRef<HTMLDivElement>(null);
  const timelineRef = useRef<gsap.core.Timeline | null>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const paragraphSplit = useRef<SplitText | null>(null);
  const revertSplits = useCallback(() => {
    paragraphSplit.current?.revert();
    paragraphSplit.current = null;
  }, []);

  const { ref: homeAnchor, rect: homeRect } = useHomeAnchor();

  // Warm the existing Drei texture cache after the home reveal.
  // No extra Canvas, GPU upload or changes to the opening timeline.
  useEffect(() => {
    if (selected !== null) return;

    const visibleProjects = projects.slice(0, 2);
    const maxImages = Math.max(
      0,
      ...visibleProjects.map((p) => p.images.length),
    );
    const sources = Array.from(
      new Set(
        Array.from({ length: Math.max(0, maxImages - 1) }, (_, i) =>
          visibleProjects.map((p) => p.images[i + 1]),
        )
          .flat()
          .filter(Boolean),
      ),
    );

    let index = 0;
    let timer: number | undefined;

    const preloadNext = () => {
      if (phaseRef.current !== "home" || index >= sources.length) return;

      useTexture.preload(sources[index++]);

      if (index < sources.length) {
        timer = window.setTimeout(preloadNext, 180);
      }
    };

    timer = window.setTimeout(preloadNext, 1600);

    return () => {
      if (timer !== undefined) window.clearTimeout(timer);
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
      revertSplits();
      previousFocus.current =
        document.activeElement instanceof HTMLElement
          ? document.activeElement
          : null;
      closing.current = false;
      progress.current.value = 0;
      handoff.current.value = 0;
      galleryReveal.current.value = 0;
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
    [onHover, projects, updatePhase, revertSplits],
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
          revertSplits();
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
        { value: 0, duration: swap, ease: "power1.inOut" },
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
    [onHover, openImage, projects, router, updatePhase, revertSplits],
  );

  const onCoverReady = useCallback(() => {
    if (phaseRef.current === "opening") {
      console.timeEnd("Opening delay");
    }

    setCoverReady(true);
  }, []);

  // Set up the reveal before paint; keep the hero visible while the cover warms up.
  useLayoutEffect(() => {
    if (selected === null) return;
    const alreadyOpen = phaseRef.current === "open";
    galleryReveal.current.value = alreadyOpen ? 1 : 0;
    const panel = panelRef.current;
    const dialog = dialogRef.current;
    const meta = dialog?.querySelector<HTMLElement>("[data-split-cover-meta]");
    if (panel)
      gsap.set(panel, {
        autoAlpha: alreadyOpen ? 1 : 0,
      });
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
    const summary = panel?.querySelector<HTMLElement>("[data-split-summary]");
    revertSplits();
    if (summary && !instant) {
      paragraphSplit.current = SplitText.create(summary, {
        type: "lines",
        mask: "lines",
      });
      gsap.set(paragraphSplit.current.lines, { yPercent: 110, opacity: 0 });
    }
    const meta = dialogRef.current?.querySelector<HTMLElement>(
      "[data-split-cover-meta]",
    );
    const tl = gsap.timeline({
      paused: true,
      onComplete: () => {
        revertSplits();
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
    // Reveal the paragraph line by line, without moving the panel.
    if (paragraphSplit.current)
      tl.to(
        paragraphSplit.current.lines,
        {
          yPercent: 0,
          opacity: 1,
          duration: t(0.48),
          stagger: t(0.065),
          ease: "power3.out",
        },
        t(0.22),
      );
    // Reveal the actual WebGL images in place, one after another.
    tl.to(
      galleryReveal.current,
      { value: 1, duration: t(0.72), ease: "none" },
      t(0.24),
    );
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
      { value: 1, duration: t(HANDOFF_DURATION), ease: "power1.inOut" },
      duration,
    );
    tl.play();
    return () => {
      if (timelineRef.current === tl) tl.kill();
    };
  }, [selected, coverReady, updatePhase, revertSplits]);

  useLayoutEffect(() => {
    return () => {
      timelineRef.current?.kill();
      revertSplits();
    };
  }, [revertSplits]);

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
    if (phase === "open")
      closeButtonRef.current?.focus({ preventScroll: true });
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
        className="pointer-events-none absolute bottom-[7%] left-[3.1%] z-20"
      >
        <div className="relative h-[15px] md:h-[18px]">
          <h2
            aria-hidden={phase !== "home"}
            className="absolute -left-2 top-[48px] md:top-[50px] whitespace-nowrap text-[clamp(15px,1.25vw,22px)] font-extrabold uppercase leading-none tracking-[-0.015em]"
          >
            Selected work
          </h2>
        </div>
        <div
          ref={homeAnchor}
          aria-hidden="true"
          className="-ml-4 mt-3 h-[190px] w-[min(90vw,520px)] md:h-[220px]"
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
              <div data-split-home-card={index} className="h-full w-full">
                <Canvas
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
            if (!first || !last) return;
            if (event.shiftKey && document.activeElement === first) {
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
            className="fixed left-0 top-0 z-[10005] flex w-[41%] items-center justify-between pl-[3.1vw] pr-[1.2vw] py-[3.2svh] text-[clamp(16px,1.35vw,23px)] font-semibold leading-none tracking-[-0.035em]"
            style={{
              color: "var(--foreground)",
              opacity: 0,
              visibility: "hidden",
            }}
          >
            <button
              ref={closeButtonRef}
              data-split-close
              data-project-native-close
              type="button"
              aria-label="Close project"
              onClick={() => closeImage()}
              className="cursor-pointer rounded-sm outline-none transition-opacity hover:opacity-55 focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-4"
            >
              {String((selected ?? 0) + 1).padStart(2, "0")}
            </button>
            <span className="shrink-0">{activeProject.year}</span>
          </div>
          <ProjectSplitCover
            key={`cover-${activeProject.slug}`}
            project={activeProject}
            target={firstTarget}
            handoff={handoff}
            moving={phase !== "open"}
            onReady={onCoverReady}
          />
          <ProjectSidePanel
            key={`panel-${activeProject.slug}`}
            project={activeProject}
            panelRef={panelRef}
            galleryReveal={galleryReveal}
            moving={phase !== "open"}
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
