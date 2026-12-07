"use client";

import { useEffect, useLayoutEffect, useRef, type RefObject } from "react";
import Lenis from "lenis";
import type { Project } from "@/sanity/getProjects";

export default function ProjectSidePanel({
  project,
  panelRef,
}: {
  project: Project;
  panelRef: RefObject<HTMLElement | null>;
}) {
  const scroll = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const sources = project.images.slice(1).filter(Boolean);
  const infinite = sources.length > 0;
  const titleId = `split-project-title-${project.slug}`;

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
                className="flow-root w-full px-5 pt-5"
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

                <div className="flex w-full flex-col gap-5">
                  {sources.map((src, index) => (
                    <div key={`${src}-${index}`} className="w-full shrink-0">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        data-split-gallery-image={index}
                        src={src}
                        alt={
                          cycle === 0
                            ? `${project.title} — project image ${index + 2}`
                            : ""
                        }
                        loading={index < 2 ? "eager" : "lazy"}
                        decoding="async"
                        draggable={false}
                        className="block h-auto w-full select-none"
                        style={{ aspectRatio: "auto 3 / 2" }}
                      />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </aside>
  );
}
