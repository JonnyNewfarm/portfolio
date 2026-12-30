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
const DETAIL_TITLE_DELAY = 0.25;
const DETAIL_META_DELAY = 0.3;
const GALLERY_DURATION = 0.72;
const IMAGE_FADE_STAGGER = 0.14;
const IMAGE_FADE_DURATION = 0.58;
const IMAGE_START_SCALE = 0.9;
const MAX_BEND_WAIT_MS = 650;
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
  const [infoOpen, setInfoOpen] = useState(false);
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
  const infoPanelRef = useRef<HTMLDivElement>(null);
  const infoPointerType = useRef("");
  const backdropRef = useRef<HTMLDivElement>(null);
  const timelineRef = useRef<gsap.core.Timeline | null>(null);
  const dialogRef = useRef<HTMLDivElement>(null);

  const { ref: homeAnchor, rect: homeRect } = useHomeAnchor();

  // Warm the opening images with the same CORS mode as the WebGL image.
  // Keep the other preload requests staggered to avoid competing with home.
  useEffect(() => {
    if (selected !== null) return;

    const galleries = projects.map((project) =>
      project.images.slice(1).filter(Boolean),
    );

    const firstSources = new Set(
      galleries.map((images) => images[0]).filter(Boolean),
    );

    const sources = Array.from(
      new Set(
        [
          ...galleries.map((images) => images[0]),
          ...galleries.map((images) => images[1]),
          ...galleries.map((images) => images.at(-1)),
        ].filter((src): src is string => Boolean(src)),
      ),
    );

    const images: HTMLImageElement[] = [];
    let index = 0;
    let timer: number | undefined;

    const preloadNext = () => {
      if (phaseRef.current !== "home" || index >= sources.length) return;

      const src = sources[index++];
      const image = new window.Image();

      if (firstSources.has(src)) {
        image.crossOrigin = "anonymous";
      }

      image.decoding = "async";
      image.fetchPriority = "low";
      image.src = src;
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
      setInfoOpen(false);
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
          setInfoOpen(false);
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
    // Schedule detail text relative to the actual gallery reveal.
    // While the first texture is pending, park the text timeline beyond
    // the bounded wait so the parent timeline remains active.
    const detailText = gsap.timeline();

    if (titleLetters?.length)
      detailText.to(
        titleLetters,
        {
          yPercent: 0,
          duration: t(1.1),
          ease: TITLE_EASE,
          stagger: (index: number) =>
            t(TITLE_DELAYS[index % TITLE_DELAYS.length] / 1000),
        },
        t(DETAIL_TITLE_DELAY),
      );
    const controls = controlsRef.current;

    if (controls) {
      const meta = Array.from(
        controls.querySelectorAll<HTMLElement>("[data-split-meta]"),
      );

      detailText.set(controls, { autoAlpha: 1 }, t(DETAIL_META_DELAY));

      // METADATA — MASKED TEXT REVEAL

      gsap.set(meta, {
        yPercent: 110,
      });

      detailText.to(
        meta,
        {
          yPercent: 0,
          duration: t(0.85),
          ease: "power3.out",
          stagger: (index: number) => t(Math.floor(index / 3) * 0.075),
        },
        t(DETAIL_META_DELAY),
      );
    }
    tl.add(detailText, t(GALLERY_START + MAX_BEND_WAIT_MS / 1000 + 0.1));

    // Keep the backdrop and panel independent of image loading.
    // The text follows the actual start of the gallery reveal.
    const bendImage = panel?.querySelector<HTMLElement>("[data-bend-status]");
    let galleryFrame = 0;
    let galleryStarted = false;

    const revealGallery = (baseStart: number) => {
      if (galleryStarted || timelineRef.current !== tl) return;
      galleryStarted = true;

      // Reposition the nested text timeline without touching gallery timing.
      tl.add(detailText, baseStart);

      panel
        ?.querySelectorAll<HTMLElement>("[data-split-gallery-image]")
        .forEach((image) => {
          const index = Number(image.dataset.splitGalleryImage);
          const start =
            baseStart +
            t(GALLERY_DURATION * Math.min(index, 3) * IMAGE_FADE_STAGGER);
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
    };

    if (instant || !bendImage || bendImage.dataset.bendStatus !== "pending") {
      revealGallery(t(GALLERY_START));
    } else {
      tl.call(
        () => {
          const deadline = performance.now() + MAX_BEND_WAIT_MS;

          const waitForBend = () => {
            galleryFrame = 0;

            if (
              timelineRef.current !== tl ||
              phaseRef.current !== "opening" ||
              closing.current
            ) {
              return;
            }

            if (
              bendImage.dataset.bendStatus === "pending" &&
              performance.now() < deadline
            ) {
              galleryFrame = requestAnimationFrame(waitForBend);
              return;
            }

            // A slow request or unsupported WebGL must not block the gallery.
            // The DOM image stays visible and will never be replaced mid-reveal.
            if (bendImage.dataset.bendStatus === "pending") {
              bendImage.dataset.bendStatus = "fallback";
            }

            revealGallery(Math.max(GALLERY_START, tl.time()));
          };

          waitForBend();
        },
        [],
        GALLERY_START,
      );
    }
    tl.play();

    return () => {
      if (galleryFrame) cancelAnimationFrame(galleryFrame);
      if (timelineRef.current === tl) tl.kill();
    };
  }, [selected, updatePhase]);

  // Project information is now revealed on demand.
  useLayoutEffect(() => {
    if (!infoOpen) return;

    const panel = infoPanelRef.current;
    if (!panel) return;
    const description = panel.querySelector<HTMLElement>(
      "[data-split-description]",
    );

    if (reducedMotion()) {
      gsap.set(panel, { autoAlpha: 1, y: 0 });
      return;
    }

    const tl = gsap.timeline();
    tl.fromTo(
      panel,
      { autoAlpha: 0, y: 8 },
      { autoAlpha: 1, y: 0, duration: 0.32, ease: "power2.out" },
      0,
    );

    const split = description
      ? SplitText.create(description, { type: "lines", mask: "lines" })
      : null;

    if (split) {
      gsap.set(split.lines, { yPercent: 110 });
      tl.to(
        split.lines,
        {
          yPercent: 0,
          duration: 0.9,
          stagger: 0.075,
          ease: "power3.out",
        },
        0.08,
      );
      tl.call(() => split.revert());
    }

    return () => {
      tl.kill();
      split?.revert();
    };
  }, [infoOpen, selected]);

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
  md:top-[calc(71%_-_133px)]
  -translate-y-full
  whitespace-nowrap
  text-[clamp(14px,1.3vw,22px)]
  font-semibold
  leading-none
  hidden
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
                className="relative h-full w-full transition-[filter] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none"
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

                <div
                  ref={(node) => {
                    if (node) {
                      titleNodes.current.set(index, node);
                    } else {
                      titleNodes.current.delete(index);
                    }
                  }}
                  className="
                    pointer-events-none
                    absolute
                    z-10
                    hidden
                    md:block
                    w-max
                    whitespace-nowrap
                    text-[clamp(14px,0.95vw,18px)]
                    font-[550]
                    leading-none
                    tracking-[-0.025em]
                  "
                  style={{
                    visibility: "hidden",
                    color: "var(--foreground)",
                  }}
                >
                  {/* PROJECT NUMBER */}
                  <span
                    className="block w-fit"
                    style={{
                      transform: "translateY(calc(-100% - 9px))",
                    }}
                  >
                    Proj. {index + 1}{" "}
                  </span>

                  {/* PROJECT TITLE */}
                  <div
                    className="absolute w-max overflow-hidden"
                    style={{
                      left: "var(--project-title-x, 0px)",
                      top: "var(--project-title-y, 0px)",
                      transform: "translateY(10px)",
                    }}
                  >
                    <span
                      className={`
                        block py-[0.08em]
                        transition-[transform,translate,opacity]
                        duration-[420ms]
                        ease-[cubic-bezier(0.22,1,0.36,1)]
                        motion-reduce:transition-none
                        [@media(hover:none)]:translate-y-0
                        [@media(hover:none)]:opacity-100
                        ${
                          hovered === `cover-${index}`
                            ? "translate-y-0 opacity-100 delay-0"
                            : `translate-y-full opacity-0 ${
                                phase === "opening" && selected === index
                                  ? "delay-[220ms]"
                                  : "delay-0"
                              }`
                        }
                      `}
                    >
                      {project.title}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          );
        })}

      <div
        ref={backdropRef}
        data-lenis-prevent
        aria-hidden="true"
        onClick={() => {
          if (
            selectedRef.current !== null &&
            !window.matchMedia("(hover: hover) and (pointer: fine)").matches
          ) {
            closeImage();
          }
        }}
        className={`fixed inset-0 invisible opacity-0 ${selected === null ? "pointer-events-none" : "pointer-events-auto"}`}
        style={{
          zIndex: 10000,
          backgroundColor: "rgba(0, 0, 0, 0.97)",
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
            className="pointer-events-none fixed inset-0 z-[10005]"
            style={{
              color: "var(--foreground)",
              opacity: 0,
              visibility: "hidden",
            }}
          >
            {/* FIXED PROJECT METADATA */}
            <div
              className="
                absolute bottom-5 left-5
                flex max-w-[calc(100%_-_160px)] flex-wrap items-baseline md:max-w-[68%]
                gap-x-5 gap-y-1.5
                text-[clamp(12px,0.9vw,18px)]
                font-medium leading-none tracking-[-0.015em]
                md:gap-x-7
              "
            >
              <span className="overflow-hidden">
                <span data-split-meta className="block">
                  {activeProject.year}
                </span>
              </span>
              <span className="overflow-hidden">
                <span data-split-meta className="block">
                  Design: Jonas Nygaard
                </span>
              </span>
              {activeProject.dev?.trim() && (
                <span className="overflow-hidden">
                  <span data-split-meta className="block">
                    Development: {activeProject.dev}
                  </span>
                </span>
              )}
            </div>

            {/* PROJECT INFORMATION — HOVER / TOUCH / KEYBOARD */}
            {activeProject.description && (
              <div
                className="pointer-events-auto absolute bottom-5 right-5"
                onPointerEnter={(event) => {
                  if (phase === "open" && event.pointerType !== "touch") {
                    setInfoOpen(true);
                  }
                }}
                onPointerLeave={(event) => {
                  if (event.pointerType !== "touch") {
                    setInfoOpen(false);
                  }
                }}
              >
                <button
                  type="button"
                  aria-expanded={infoOpen}
                  aria-controls={`project-info-${activeProject.slug}`}
                  disabled={phase !== "open"}
                  onPointerDown={(event) => {
                    infoPointerType.current = event.pointerType;
                  }}
                  onClick={(event) => {
                    if (
                      event.detail === 0 ||
                      infoPointerType.current === "touch"
                    ) {
                      setInfoOpen((open) => !open);
                    } else {
                      setInfoOpen(true);
                    }
                  }}
                  className="
                    group block overflow-hidden whitespace-nowrap
                    text-[clamp(13px,1.05vw,19px)] font-semibold leading-none
                    tracking-[-0.015em]
                    transition-opacity hover:opacity-60
                    focus-visible:outline focus-visible:outline-offset-4
                  "
                >
                  <span
                    data-split-meta
                    className="inline-flex items-center gap-2"
                  >
                    Project info
                    <span aria-hidden="true" className="font-normal">
                      {infoOpen ? "−" : "+"}
                    </span>
                  </span>
                </button>

                {infoOpen && (
                  <div
                    data-project-info-panel
                    data-lenis-prevent
                    className="
                      absolute bottom-full right-0
                      w-[min(420px,calc(100vw_-_2.5rem))]
                      pb-5
                    "
                  >
                    <div
                      ref={infoPanelRef}
                      id={`project-info-${activeProject.slug}`}
                      data-lenis-prevent
                      className="
                        max-h-[min(65svh,480px)]
                        overflow-y-auto overscroll-contain
                        bg-[#111111] border border-white/10 p-5
                        text-[#ece9e4]
                      "
                      style={{ opacity: 0, visibility: "hidden" }}
                    >
                      <p
                        data-split-description
                        className="
                          text-[clamp(14px,1.1vw,18px)]
                          font-normal leading-[1.4] tracking-[-0.015em]
                        "
                      >
                        {activeProject.description}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            )}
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
            opening={phase === "opening"}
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
