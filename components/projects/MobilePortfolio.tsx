"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { motion, useReducedMotion } from "framer-motion";

import type { Project } from "@/sanity/getProjects";
import SmoothScroll from "../services/ServicesSmoothScroll";
import ServicesFooter from "../services/ServicesFooter";
import { div } from "three/src/nodes/math/OperatorNode.js";

const ease = [0.16, 1, 0.3, 1] as const;

function RevealWords({ text, delay = 0 }: { text: string; delay?: number }) {
  const reducedMotion = useReducedMotion();
  const words = text.split(/\s+/);

  return (
    <>
      <span className="sr-only">{text}</span>

      <span aria-hidden="true">
        {words.map((word, index) => (
          <span key={index}>
            <span className="inline-block overflow-hidden align-top pb-[0.13em] -mb-[0.13em]">
              <motion.span
                className="inline-block"
                initial={reducedMotion ? false : { y: "115%" }}
                animate={{ y: "0%" }}
                transition={{
                  duration: reducedMotion ? 0 : 0.65,
                  delay: reducedMotion ? 0 : delay + index * 0.018,
                  ease,
                }}
              >
                {word}
              </motion.span>
            </span>

            {index < words.length - 1 ? " " : null}
          </span>
        ))}
      </span>
    </>
  );
}

function MobilePortrait() {
  return (
    <figure className="w-full">
      <figcaption
        className="
          mb-1.5
          grid
          grid-cols-6
          gap-x-3
          font-sans
          text-[clamp(13px,4.2vw,18px)]
          font-semibold
          leading-none
          tracking-[-0.025em]
        "
      >
        <span className="col-span-3">Portfolio</span>

        <span className="col-start-4 col-span-3">2026</span>
      </figcaption>

      <img
        src="/portrait.jpg"
        alt="Portrait of Jonas Nygaard"
        width={800}
        height={1000}
        decoding="async"
        draggable={false}
        className="block aspect-[24/25] w-full object-cover"
      />
    </figure>
  );
}
function MobileHome({ projects }: { projects: Project[] }) {
  return (
    <main className="min-h-svh overflow-x-hidden">
      {/* HERO */}
      <section
        data-mobile-hero
        aria-label="Introduction"
        className="
    relative
    grid
    min-h-svh
    w-full
    place-items-center
    px-3
  "
      >
        <MobilePortrait />

        <h1
          className="
            absolute
            inset-x-3
            bottom-3
            flex
            items-start
            whitespace-nowrap
            font-black
            text-[16.5vw]
            leading-[0.85]
            tracking-[-0.035em]
          "
        >
          NEWFARM
          <span
            className="
              ml-[0.12em]
              mt-[0.05em]
              text-[0.42em]
              leading-none
              tracking-normal
            "
          >
            ™
          </span>
        </h1>
      </section>

      {/* PROJECTS */}
      <section
        id="selected-work"
        aria-label="Selected work"
        className="px-3 pb-20 pt-12"
      >
        <div className="flex flex-col gap-12">
          {projects.map((project) => (
            <Link
              key={project.slug}
              href={`/projects/${project.slug}`}
              className="block w-full cursor-pointer"
            >
              <div className="w-full overflow-hidden">
                <img
                  src={project.images[0]}
                  alt={project.title}
                  width={1200}
                  height={1500}
                  loading="lazy"
                  decoding="async"
                  draggable={false}
                  className="block aspect-[4/5] w-full object-cover"
                />
              </div>

              <div
                className="
                  mt-3
                  flex
                  items-start
                  justify-between
                  gap-4
                  font-sans
                  text-[clamp(12px,3.5vw,18px)]
                  font-bold
                  uppercase
                  leading-none
                "
              >
                <h3 className="min-w-0">{project.title}</h3>

                <span className="shrink-0">{project.year}</span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <ServicesFooter />
    </main>
  );
}

function MobileProjectDetail({ project }: { project: Project }) {
  const credits = [
    { label: "Year", value: project.year },

    { label: "Design", value: project.design },
    { label: "Dev", value: project.dev },
  ];

  return (
    <main
      data-mobile-project
      className="min-h-svh overflow-x-hidden text-inherit"
    >
      {/* PROJECT TITLE */}

      <section className="px-[4vw] pt-[clamp(88px,24vw,128px)] pb-[3vw]">
        <h1
          className="
            font-sans
            text-[clamp(24px,7.2vw,34px)]
            font-bold
            uppercase
            leading-[1.05]
            tracking-[-0.045em]
          "
        >
          {project.title}
        </h1>
      </section>

      {/* PROJECT IMAGES */}

      <section
        aria-label={`${project.title} gallery`}
        className="flex flex-col gap-[3.5vw] px-[4vw]"
      >
        {project.images.map((src, imageIndex) => (
          <figure key={`${src}-${imageIndex}`} className="w-full">
            <img
              src={src}
              alt={`${project.title}, image ${imageIndex + 1}`}
              loading={imageIndex === 0 ? "eager" : "lazy"}
              decoding="async"
              draggable={false}
              className={
                imageIndex === 0
                  ? "block aspect-[4/5] w-full object-cover"
                  : "block h-auto w-full"
              }
            />
          </figure>
        ))}
      </section>

      {/* CREDITS + WEBSITE */}

      <section
        className="
          px-[6vw]
          pt-[11vw]
          pb-[calc(40vw+env(safe-area-inset-bottom))]
          font-sans
        "
      >
        <dl
          className="
            flex
            flex-col
            gap-[5vw]
            text-[clamp(12px,6vw,16px)]
            font-medium
            leading-[1.3]
          "
        >
          {credits.map((item) => (
            <div
              key={item.label}
              className="flex items-start justify-between gap-4"
            >
              <dt>{item.label}</dt>

              <dd className="min-w-0 text-right font-bold">{item.value}</dd>
            </div>
          ))}

          {project.liveUrl?.trim() && (
            <div className="flex items-start justify-between gap-4">
              <dt>Website</dt>

              <dd>
                <a
                  href={project.liveUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="
                    group
                    inline-flex
                    items-center
                    justify-end
                    gap-1.5
                    font-bold
                    transition-opacity
                    duration-300
                    hover:opacity-65
                  "
                >
                  <span>Visit website</span>

                  <svg
                    aria-hidden="true"
                    width="15"
                    height="15"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="
                      shrink-0
                      transition-transform
                      duration-300
                      group-hover:-translate-y-0.5
                      group-hover:translate-x-0.5
                    "
                  >
                    <path d="M5 19 19 5M8 5h11v11" />
                  </svg>
                </a>
              </dd>
            </div>
          )}
        </dl>
      </section>

      <ServicesFooter />
    </main>
  );
}

export default function MobilePortfolio({ projects }: { projects: Project[] }) {
  const pathname = usePathname();

  const slug = pathname.startsWith("/projects/")
    ? pathname.split("/")[2]
    : null;

  const projectIndex = projects.findIndex((project) => project.slug === slug);

  useEffect(() => {
    if (projectIndex >= 0) {
      window.scrollTo(0, 0);
    }
  }, [projectIndex]);

  return (
    <SmoothScroll>
      {projectIndex >= 0 ? (
        <MobileProjectDetail key={pathname} project={projects[projectIndex]} />
      ) : (
        <MobileHome key={pathname} projects={projects} />
      )}
    </SmoothScroll>
  );
}
