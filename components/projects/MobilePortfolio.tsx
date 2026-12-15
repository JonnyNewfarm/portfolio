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
  return (
    <figure className="mx-auto w-[56%] sm:w-[50%]">
      <img
        src="/portrait.jpg"
        alt="Portrait of Jonas Nygaard"
        width={800}
        height={1000}
        decoding="async"
        draggable={false}
        className="
          block
          aspect-[3.6/4]
          w-full
          object-cover
        "
      />
    </figure>
  );
}

function MobileHome({ projects }: { projects: Project[] }) {
  const reducedMotion = useReducedMotion();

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
          grid-rows-[1fr_auto_1fr]
          px-3
          pb-3

          sm:min-h-svh
          sm:grid-rows-[auto_auto]
          sm:gap-y-[16vw]
          sm:pt-[20vw]
          sm:pb-4
        "
      >
        <div
          className="
            row-start-2
            w-full
            self-center
            sm:row-start-1
          "
        >
          <MobilePortrait />
        </div>

        <h1
          className="
            row-start-3
            flex
            w-full
            items-start
            self-end
            whitespace-nowrap
            font-black
            text-[16.5vw]
            leading-[0.85]
            tracking-[-0.035em]
            sm:row-start-2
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
              <motion.div
                initial={reducedMotion ? false : { opacity: 0, y: 20 }}
                whileInView={{
                  opacity: 1,
                  y: 0,
                }}
                viewport={{
                  once: true,
                  amount: 0.15,
                }}
                transition={{
                  duration: reducedMotion ? 0 : 0.85,
                  ease,
                }}
                className="w-full overflow-hidden"
              >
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
              </motion.div>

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
  ].filter((item) => item.value?.trim());

  const liveUrl = project.liveUrl?.trim() ?? "";

  const hasLiveLink = liveUrl !== "" && liveUrl.toLowerCase() !== "no-link";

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
        {project.images.slice(1).map((src, imageIndex) => (
          <figure key={`${src}-${imageIndex}`} className="w-full">
            <img
              src={src}
              alt={`${project.title}, image ${imageIndex + 2}`}
              loading={imageIndex === 0 ? "eager" : "lazy"}
              decoding="async"
              draggable={false}
              className="block h-auto w-full"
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

          {/* WEBSITE */}

          <div className="flex items-start justify-between gap-4">
            <dt>Website</dt>

            <dd>
              {hasLiveLink ? (
                <a
                  href={liveUrl}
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
              ) : (
                <span className="font-bold">Not live</span>
              )}
            </dd>
          </div>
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
