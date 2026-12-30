"use client";

import { useEffect, useLayoutEffect, useRef, type RefObject } from "react";

import Lenis from "lenis";
import type { Project } from "@/sanity/getProjects";
import ProjectGalleryBend from "./ProjectGalleryBend";

export default function ProjectSidePanel({
  project,
  panelRef,
  opening = false,
}: {
  project: Project;
  panelRef: RefObject<HTMLElement | null>;
  opening?: boolean;
}) {
  const scroll = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);

  const animateCover = useRef(opening).current;

  const sources = project.images.slice(1).filter(Boolean);
  const infinite = sources.length > 0;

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

    const onWheel = (event: WheelEvent) => {
      if (
        event.target instanceof Element &&
        event.target.closest("[data-project-info-panel]")
      ) {
        return;
      }

      if (event.target instanceof Node && wrapper.contains(event.target)) {
        return;
      }

      if (
        event.ctrlKey ||
        event.shiftKey ||
        !event.deltaY ||
        !event.cancelable
      ) {
        return;
      }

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
      className="
        fixed inset-x-4 top-20 bottom-[5.5rem]
        overflow-hidden

        md:inset-x-0 md:mx-auto
        md:top-[8svh] md:bottom-[8svh]
        md:w-[min(70vw,126svh)]
      "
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
        className="
          absolute inset-0
          overflow-x-hidden overflow-y-auto
          overscroll-contain
          outline-none
          [scrollbar-width:none]
          [&::-webkit-scrollbar]:hidden
        "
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
                className="flow-root w-full"
                style={
                  infinite
                    ? {
                        minHeight: "var(--loop-viewport, 100svh)",
                      }
                    : undefined
                }
              >
                {sources.map((src, index) => {
                  const bend = animateCover && cycle === 0 && index === 0;

                  return (
                    <div
                      key={`${src}-${index}`}
                      className="
                        flex w-full shrink-0
                        items-center justify-center
                        overflow-hidden pb-5
                      "
                    >
                      <div
                        data-split-gallery-image={index}
                        data-bend-status={bend ? "pending" : undefined}
                        className="relative w-full"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          crossOrigin={index === 0 ? "anonymous" : undefined}
                          src={src}
                          alt={
                            cycle === 0
                              ? `${project.title} — project image ${index + 2}`
                              : ""
                          }
                          loading={
                            index < 2 || index >= sources.length - 2
                              ? "eager"
                              : "lazy"
                          }
                          fetchPriority={index === 0 ? "high" : undefined}
                          decoding="async"
                          draggable={false}
                          className="block h-auto w-full select-none"
                          style={{ aspectRatio: "auto 3 / 2" }}
                          onError={(event) => {
                            // If an image host refuses CORS, retry as an ordinary
                            // DOM image instead of leaving an empty first slide.
                            const node = event.currentTarget;
                            if (node.crossOrigin !== null) {
                              if (bend && node.parentElement) {
                                node.parentElement.dataset.bendStatus =
                                  "fallback";
                              }
                              node.removeAttribute("crossorigin");
                              node.src = src;
                            }
                          }}
                        />

                        {bend && <ProjectGalleryBend src={src} />}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
    </aside>
  );
}
