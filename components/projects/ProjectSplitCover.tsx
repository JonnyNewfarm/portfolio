"use client";

import { useCallback, useLayoutEffect, useRef, type RefObject } from "react";
import type { Project } from "@/sanity/getProjects";
import type { ProgressRef } from "./projectShared";

type TargetRef = RefObject<HTMLDivElement | null>;

export default function ProjectSplitCover({
  project,
  target,
  handoff,
  onReady,
}: {
  project: Project;
  target: TargetRef;
  handoff: ProgressRef;
  onReady: () => void;
}) {
  const src = project.images[0];
  const liveUrl = project.liveUrl?.trim();
  const imageRef = useRef<HTMLImageElement>(null);
  const ready = useRef(false);

  // Keep exactly the same destination geometry as the old CoverPlane.
  // The hero has already loaded this URL through Three's ImageLoader.
  const prepare = useCallback(() => {
    const element = target.current;
    if (!element || ready.current) return;
    const image = imageRef.current;
    if (src && (!image || !image.complete || !image.naturalWidth)) return;

    const aspect =
      image?.naturalWidth && image.naturalHeight
        ? image.naturalWidth / image.naturalHeight
        : 1;
    element.style.aspectRatio = String(aspect);
    element.style.width = `min(25vw, ${aspect * 55}svh)`;
    ready.current = true;
    onReady();
  }, [src, target, onReady]);

  useLayoutEffect(() => {
    if (target.current) {
      target.current.style.opacity = String(handoff.current.value);
    }
    // Cached images can provide their dimensions before the first paint.
    prepare();
  }, [handoff, prepare, target]);

  return (
    <div className="pointer-events-none fixed inset-0 z-[10003]">
      <div className="absolute inset-y-0 left-0 w-[41%]">
        <div
          ref={target}
          className="absolute left-1/2 top-1/2 w-[25vw] -translate-x-1/2 -translate-y-1/2"
          style={{ aspectRatio: "1 / 1", opacity: handoff.current.value }}
        >
          {src && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              ref={imageRef}
              src={src}
              crossOrigin="anonymous"
              alt={`${project.title} — cover`}
              draggable={false}
              loading="eager"
              fetchPriority="high"
              onLoad={prepare}
              onError={() => {
                // A failed image should not trap the project in the opening phase.
                if (!ready.current) {
                  ready.current = true;
                  onReady();
                }
              }}
              className="block h-full w-full select-none object-contain"
            />
          )}
        </div>
        <div
          data-split-cover-meta
          style={{ color: "var(--foreground)" }}
          className="absolute inset-x-0 bottom-5 flex items-end justify-between gap-4 overflow-hidden pl-5 pr-0 text-[clamp(15px,1.25vw,22px)] font-semibold uppercase leading-tight tracking-[-0.015em]"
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
