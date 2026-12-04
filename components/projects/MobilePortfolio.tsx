"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { motion, useReducedMotion } from "framer-motion";

import type { Project } from "@/sanity/getProjects";
import SmoothScroll from "../services/ServicesSmoothScroll";

import ServicesFooter from "../services/ServicesFooter";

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
  const reducedMotion = useReducedMotion();

  return (
    <figure className="mt-[17vw] flex justify-end">
      <div className="w-[40vw]">
        <motion.img
          initial={reducedMotion ? false : { clipPath: "inset(100% 0 0 0)" }}
          animate={{ clipPath: "inset(0% 0 0 0)" }}
          transition={{
            duration: reducedMotion ? 0 : 0.95,
            delay: reducedMotion ? 0 : 0.24,
            ease,
          }}
          src="/portrait.jpg"
          alt="Portrait of Jonas Nygaard"
          width={800}
          height={1000}
          decoding="async"
          draggable={false}
          className="block aspect-[4/5] w-full object-cover"
        />

        <figcaption className="mt-2 font-sans text-[10px] font-bold uppercase leading-none">
          PORTFOLIO 2026
        </figcaption>
      </div>
    </figure>
  );
}

function MobileHome({ projects }: { projects: Project[] }) {
  const reducedMotion = useReducedMotion();

  return (
    <main className="min-h-svh overflow-x-hidden">
      <section className="pt-[clamp(96px,26vw,150px)]">
        <h1 className="px-[3.5vw] font-sans text-[clamp(21px,7.2vw,38px)] font-bold uppercase leading-[1.18] tracking-[-0.045em]">
          {[
            "DESIGNER & DEVELOPER",
            "CRAFTING INTERACTIVE",
            "DIGITAL EXPERIENCES",
          ].map((line, index) => (
            <span
              key={line}
              className="block overflow-hidden pb-[0.13em] -mb-[0.13em]"
            >
              <motion.span
                className="block"
                initial={reducedMotion ? false : { y: "115%" }}
                animate={{ y: "0%" }}
                transition={{
                  duration: reducedMotion ? 0 : 0.75,
                  delay: reducedMotion ? 0 : 0.1 + index * 0.085,
                  ease,
                }}
              >
                {line}
              </motion.span>
            </span>
          ))}
        </h1>

        <MobilePortrait />
      </section>

      <section
        id="selected-work"
        aria-label="Selected work"
        className="px-[3%] pb-20 pt-[29vw]"
      >
        <h2 className="mb-4 font-sans text-[11px] font-bold uppercase leading-none">
          SELECTED WORK
        </h2>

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

              <div className="mt-3 flex items-start justify-between gap-4 font-sans text-[clamp(12px,3.5vw,18px)] font-bold uppercase leading-none">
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
  const intro =
    project.intro === project.intro.toUpperCase()
      ? project.intro
          .toLowerCase()
          .replace(
            /(^|[.!?]\s+)(\p{L})/gu,
            (_, prefix, letter) => prefix + letter.toUpperCase(),
          )
          .replace(/\bwebgl\b/g, "WebGL")
          .replace(/\bi\b/g, "I")
      : project.intro;

  const credits = [
    { label: "Design", value: project.design },
    { label: "Dev", value: project.dev },
    { label: "Year", value: project.year },
  ];

  return (
    <main className="min-h-svh overflow-x-hidden text-inherit">
      {/* PROJECT INTRO */}
      <section className="px-[4vw] pt-[clamp(88px,24vw,128px)] pb-[9vw]">
        <h1 className="font-sans text-[clamp(24px,7.2vw,34px)] font-bold uppercase leading-[1.05] tracking-[-0.045em]">
          <RevealWords text={project.title} delay={0.08} />
        </h1>

        <p
          className="mt-4 max-w-[85%] font-sans text-[clamp(16px,4.8vw,22px)] font-medium normal-case! leading-[1.18] tracking-[-0.035em]"
          style={{ textTransform: "none" }}
        >
          <RevealWords text={intro} delay={0.2} />
        </p>
      </section>

      {/* ALL PROJECT IMAGES */}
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

      {/* CREDITS + LIVE LINK */}
      <section className="px-[6vw] pt-[11vw] pb-[calc(40vw+env(safe-area-inset-bottom))] font-sans">
        <dl className="flex flex-col gap-[5vw] text-[clamp(12px,3.6vw,16px)] font-medium leading-[1.3]">
          {credits.map((item) => (
            <div
              key={item.label}
              className="flex items-start justify-between gap-4"
            >
              <dt>{item.label}</dt>
              <dd className="min-w-0 text-right">{item.value}</dd>
            </div>
          ))}
        </dl>

        {project.liveUrl.trim() && (
          <a
            href={project.liveUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="group mt-[10vw] inline-flex w-fit items-center gap-2 text-[clamp(23px,7vw,32px)] font-bold uppercase leading-none tracking-[-0.04em] transition-opacity hover:opacity-65"
          >
            LIVE LINK
            <svg
              aria-hidden="true"
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="shrink-0 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
            >
              <path d="M5 19 19 5M8 5h11v11" />
            </svg>
          </a>
        )}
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
