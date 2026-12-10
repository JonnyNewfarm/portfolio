"use client";

import type { RefObject } from "react";
import type { Project } from "@/sanity/getProjects";

export default function ProjectSplitCover({
  project,
  target,
}: {
  project: Project;
  target: RefObject<HTMLDivElement | null>;
}) {
  const words = project.title.trim().split(/\s+/);

  return (
    <div className="pointer-events-none fixed inset-0 z-[10003]">
      <div className="absolute inset-y-0 left-0 w-[41%]">
        <div
          className="absolute inset-x-0 bottom-5 flex items-end justify-between gap-4 pl-5 pr-0"
          style={{ color: "var(--foreground)" }}
        >
          {/* PROJECT TITLE */}
          <div
            ref={target}
            id={`split-project-title-${project.slug}`}
            className="
              flex flex-wrap gap-x-[0.18em]
              font-black uppercase
              text-[clamp(20px,2.4vw,46px)]
              leading-[0.85] tracking-[-0.035em]
            "
          >
            {words.map((word, wordIndex) => (
              <span
                key={wordIndex}
                className="block shrink-0 overflow-hidden whitespace-nowrap -my-[0.08em] py-[0.08em] pr-[0.06em] -mr-[0.06em]"
              >
                {Array.from(word).map((letter, letterIndex) => (
                  <span
                    key={letterIndex}
                    data-split-title-letter
                    className="inline-block"
                  >
                    {letter}
                  </span>
                ))}
              </span>
            ))}
          </div>

          {/* LIVE LINK */}
          {project.liveUrl?.trim() && (
            <a
              data-project-live-link
              href={project.liveUrl.trim()}
              target="_blank"
              rel="noopener noreferrer"
              className="
                group pointer-events-auto
                shrink-0 overflow-hidden
                whitespace-nowrap
                text-[clamp(16px,1.35vw,23px)]
                font-semibold leading-none
                tracking-[-0.015em]
                transition-opacity hover:opacity-55
              "
            >
              <span
                data-split-title-letter
                className="inline-flex items-center gap-1 pb-1"
              >
                <span className="underline decoration-1 underline-offset-4">
                  View live
                </span>

                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  className="
                    size-[0.85em]
                    transition-transform
                    group-hover:translate-x-0.5
                    group-hover:-translate-y-0.5
                  "
                  aria-hidden="true"
                >
                  <path d="M5 19 19 5M9 5h10v10" />
                </svg>
              </span>
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
